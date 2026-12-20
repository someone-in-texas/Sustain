import type { Cue, SoundEngine, SoundFrame, SoundState } from '../game/sound'
import { Stage, Library } from './instruments'
import { Conductor } from './conductor'
import { loadSounds } from './foley'
import { RecallClock } from './recall'

export { codaKeys, codaDuration, keyPitches, melodyKeys } from './score'

/** Only unlock opens an AudioContext. An interrupted context is
 * resumed, never replaced. This preserves note tails and exact future hits. */
export function createAudio():SoundEngine {
  let ctx: AudioContext | undefined
  let library: Library | undefined
  let stage: Stage | undefined
  let music: Conductor | undefined
  let loading=false
  let valley:Promise<void>|undefined
  let frame: SoundState | undefined
  let offset: number | undefined
  let stalledAt:number|undefined
  let paused=false
  let disposed=false
  let pauseTimer:number|undefined
  let fading=false
  let lastHit=-Infinity
  let gateOpenAt=-Infinity
  const recall=new RecallClock()
  let attempted=-Infinity
  let activated=false
  let touch:{at:number;phase:SoundState['phase'];cues:Cue[]}|undefined

  function blocked() {
    return !!ctx && !paused && !disposed && ctx.state!=='running' && ctx.state!=='closed'
  }

  function clearPauseTimer() {
    if (pauseTimer===undefined) return
    window.clearTimeout(pauseTimer)
    pauseTimer=undefined
    document.removeEventListener('visibilitychange',hide)
  }

  function suspend() {
    clearPauseTimer()
    if (paused && ctx && ctx.state!=='closed') void ctx.suspend().catch(()=>{})
  }

  function hide() { if (document.hidden) suspend() }

  function update(s:SoundState) {
    frame=s
    if (!ctx || !library || paused || disposed) return
    // The controller can move the story while a browser keeps the device
    // clock at zero. Never accumulate notes or advance a score on that clock.
    if (ctx.state!=='running') {
      offset=undefined
      // The menu sends an update synchronously after resume(), while the
      // device can still report suspended. Preserve the original spacing
      // unless game time actually ran ahead of a blocked device.
      stalledAt??=s.t
      if (s.t-stalledAt>.12) recall.reset()
      return
    }
    stalledAt=undefined
    const clock=ctx.currentTime
    recall.update(s,clock)
    if (offset===undefined || Math.abs(s.t+offset-clock)>.12) offset=clock-s.t
    if (!stage)stage=new Stage(ctx,library)
    if (!music) {
      if(s.title)valley=library.load('valley','field/valley.mp3')
      music=new Conductor(stage,s,clock)
    }
    music.update(s,clock)
    const first=touch
    touch=undefined
    if (first && first.phase===s.phase && s.t-first.at<(activated ? 1.25 : .15))
      for (const c of first.cues) cue(c)
  }

  function cue(c:Cue) {
    if (!ctx || !frame || paused || disposed) return
    if (ctx.state!=='running') {
      // A slow device may still be opening during the activating key, tap
      // or pedal. Keep just that input frame. The cassette's button lands
      // after the hand has travelled, roughly half a second later.
      const elapsed=performance.now()-attempted
      if (elapsed<150 || (activated && c.type==='tape' && elapsed<680)) {
        if (touch?.at!==frame.t) touch={at:frame.t,phase:frame.phase,cues:[]}
        if (touch.cues.length<8) touch.cues.push(c)
      }
      return
    }
    if (!music) return
    // Automatically answered knocks arrive in advance. Immediate manual
    // actions go straight to the next device block, without quantization.
    const now=ctx.currentTime
    const when=recall.time(c,frame,now,c.t>frame.t+.006 ? c.t+(offset ?? now-frame.t) : now)
    if (c.type==='knock') {
      lastHit=when
    }
    if (c.type==='knock' || c.type==='note') {
      if (when<gateOpenAt) {
        // Selecting a remembered rhythm can also close the menu. Keep the
        // very first transient at full strength in that same device block.
        music.stage.output.gain.setValueAtTime(1,when)
      }
    }
    music.cue(c,frame,Math.max(ctx.currentTime,when))
  }

  async function wake(afterPause=false) {
    // Closing a menu can race the still-pending suspend() in Firefox.
    // Queue the matching resume() even if the device still says running.
    if (!ctx || paused || disposed || (!afterPause && !blocked())) return
    const active=typeof navigator==='undefined' || navigator.userActivation?.isActive!==false
    const now=performance.now()
    // Touch activation can arrive on pointerup. Preserve an immediately
    // preceding pointerdown across that change of permission. A gamepad
    // dismissing a menu on a still-locked device is not an opening gesture.
    if (!active || now-attempted>1250) touch=undefined
    attempted=afterPause && !active && !music ? -Infinity : now
    activated=active
    await ctx.resume()
    if (frame && (touch || !music)) update(frame)
  }

  async function unlock() {
    if (disposed || typeof AudioContext==='undefined') return
    try {
      if (!ctx) {
        ctx=new AudioContext({latencyHint:'interactive'})
        library=new Library(ctx)
        if(!frame?.title)stage=new Stage(ctx,library)
        if (frame) update(frame)
      }
      // A returning visitor only hears air until they choose a walk.
      // A locked title never needs to fetch the performance banks.
      if(!frame?.title&&!loading&&library){
        loading=true
        void loadSounds(library,frame?.phase==='piano' && frame.age===0,valley)
      }
      if(frame?.title&&navigator.userActivation?.isActive===false)return
      await wake()
    } catch { /* A browser may decline audio. Interaction still works muted. */ }
  }

  return {
    unlock,blocked,update,cue,
    pause() {
      // Opening settings before the first gesture creates no paused device.
      if (!ctx || paused || disposed) return
      paused=true
      touch=undefined
      const now=ctx.currentTime
      // Hold the device clock immediately between knocks. Once the last
      // contact has sounded, give the notes the same soft exit as a walk.
      if (!music || ctx.state!=='running' || document.hidden || recall.knocking || lastHit+.1>=now ||
          frame?.phase==='reprise' || frame?.takingKnocks) {
        suspend()
        return
      }
      // A brief soft landing avoids cutting a sustained note mid-wave.
      // A hidden tab bypasses this timer, even if hidden during the ramp.
      const out=music.stage.output.gain
      out.cancelScheduledValues(now)
      out.setTargetAtTime(0,now,.0024)
      fading=true
      document.addEventListener('visibilitychange',hide)
      pauseTimer=window.setTimeout(suspend,14)
    },
    resume() {
      if (disposed) return
      paused=false
      offset=undefined
      clearPauseTimer()
      if (ctx && music && fading) {
        const now=ctx.currentTime
        const out=music.stage.output.gain
        out.cancelScheduledValues(now)
        out.setTargetAtTime(1,now,.0032)
        gateOpenAt=now+.018
        fading=false
      }
      void wake(true).catch(()=>{})
    },
    dispose() {
      if (disposed) return
      disposed=true
      clearPauseTimer()
      music?.dispose()
      stage?.dispose()
      if (ctx) void ctx.close().catch(()=>{})
      music=undefined
      stage=undefined
      touch=undefined
      library=undefined
      ctx=undefined
    },
    stats() {
      return {voices:music ? music.stage.live.length+music.sounds.persistent : 0,loaded:library?.buffers.size ?? 0}
    },
  }
}

/** Same voices, envelopes, gain moves and lookahead as the game. Only time
 * is supplied explicitly. An input list can begin at a nonzero game time. */
export async function renderOffline(frames:SoundFrame[],duration:number,sampleRate=48000):Promise<AudioBuffer> {
  if (!Number.isFinite(duration) || duration<=0) throw new RangeError('Invalid print length')
  const ctx = new OfflineAudioContext(2,Math.round(duration*sampleRate),sampleRate)
  if (!frames.length) return ctx.startRendering()
  const library = new Library(ctx)
  await loadSounds(library)
  const music = new Conductor(new Stage(ctx,library),frames[0].state,0)
  const origin = frames[0].state.t
  let last = 0
  let index = 0
  function schedule(until:number) {
    while (index<frames.length) {
      const {state,cues} = frames[index]
      const now = state.t-origin
      if (now<last-.00001) throw new Error('Sound frames must be monotonic')
      if (now>=until) break
      music.update(state,now)
      for (const cue of cues) music.cue(cue,state,Math.max(now,cue.t-origin))
      last=now
      index++
    }
  }
  // Long captures need not process hundreds of silent, future sources at
  // every audio block. Stage a small window, suspend the *same* context
  // at a quantum boundary, then extend it. Tails, dampers and clock persist.
  const quantum = Math.floor(6*sampleRate/128)*128
  const window = quantum/sampleRate
  const canSuspend = typeof ctx.suspend==='function' && typeof ctx.resume==='function'
  let chunk = 1
  function putWindow() {
    const next = chunk++ * window
    if (!canSuspend || next+.5>=duration) {
      schedule(duration)
      return
    }
    schedule(next+.15)
    return ctx.suspend(next)
  }
  try {
    let paused=putWindow()
    const print=ctx.startRendering()
    while (paused) {
      await paused
      paused=putWindow()
      await ctx.resume()
    }
    return await print
  } finally {
    music.dispose()
    music.stage.dispose()
  }
}
