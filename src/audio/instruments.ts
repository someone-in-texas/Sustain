import { atlas } from './roots'
import { feltTail, pedalTail } from '../game/strings'
import { upright } from './bench'
import type { Note, Timbre } from './score'

type Bank = keyof typeof atlas
export type Instrument = { buffer: AudioBuffer; offset: number; length: number; rate: number }

/** Stable white noise for felt, breath and the room impulse. */
export function dice(seed: number) {
  let x = seed | 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) | 0
    return (x >>> 0) / 4294967296
  }
}

const banks = Object.keys(atlas) as Bank[]

/** Decoded once per context. Small, local and lazily requested. With missing
 * assets, keys still answer instantly and the four parts remain playable. */
export class Library {
  readonly buffers = new Map<string, AudioBuffer>()
  private readonly fallback = new Map<string, AudioBuffer>()
  private readonly ctx: BaseAudioContext
  constructor(ctx: BaseAudioContext) { this.ctx = ctx }

  async load(name: string, filename: string) {
    try {
      const r = await fetch(new URL('./audio/'+filename, document.baseURI))
      if (!r.ok) return
      const raw = await r.arrayBuffer()
      const sound = await this.ctx.decodeAudioData(raw)
      this.buffers.set(name, sound)
    } catch { /* Offline and private-mode playback fall back to synthesis. */ }
  }

  loadBanks() {
    return Promise.all(banks.map(name => this.load(name,name+'.flac')))
  }

  instrument(family: Timbre, pitch: number): Instrument {
    const bank = family === 'air' ? 'wood' : family
    const roots: readonly number[] = atlas[bank].roots
    const i = roots.reduce((a, p, b) => Math.abs(p-pitch) < Math.abs(roots[a]-pitch) ? b : a, 0)
    const root = roots[i]
    const rate = 2 ** ((pitch-root)/12)
    const sample = this.buffers.get(bank)
    if (sample) {
      const slot = atlas[bank].seconds
      return { buffer:sample, offset:i*slot, length:slot-.025, rate }
    }
    const id = bank+root
    if (!this.fallback.has(id)) this.fallback.set(id, this.model(bank,root))
    const buffer = this.fallback.get(id)!
    return { buffer, offset:0, length:buffer.duration, rate }
  }

  private model(bank: Bank, root:number) {
    if (bank==='keys') return upright(this.ctx,root,dice(root))
    const sr = 16000
    const buffer = this.ctx.createBuffer(1, sr*4, sr)
    const out = buffer.getChannelData(0)
    const omega = 2*Math.PI*440*2**((root-69)/12)/sr
    const bowed = bank === 'wood'
    const decay = bank === 'silver' ? 3 : bank === 'glass' ? 1.22 : .87
    const random = dice(root)
    for (let i=0; i<out.length; i++) {
      const t = i/sr
      const phase = omega*i + (bowed ? .15*Math.sin(32*t) : 0)
      const e = Math.min(1, t/(bowed ? .13 : .003), (4-t)*10)
      const d = bowed ? 1 : Math.exp(-t*decay)
      out[i] = e*.17*d*(Math.sin(phase)+d*.38*Math.sin(phase*2.002)+d*.19*Math.sin(phase*3.005)+
        (random()-.5)*(bowed ? .033 : .31*Math.exp(-74*t)))
    }
    return buffer
  }
}

function room(ctx: BaseAudioContext) {
  // Close floor and roof reflections, followed by diffuse, darker mountain
  // returns. No artificial pre-delay on the direct signal.
  const sr = ctx.sampleRate
  const ir = ctx.createBuffer(2,Math.round(sr*1.84),sr)
  const r = dice(1997)
  for (let ch=0; ch<2; ch++) {
    const out = ir.getChannelData(ch)
    let low = 0
    for (let i=0;i<out.length;i++) {
      const t = i/sr
      const n = r()*2-1
      low += (n-low)*.29
      out[i] = Math.min(1,Math.max(0,(t-.016)*51))*Math.sqrt(44100/sr)*
        (.0103*low*Math.exp(-3.54*t)+.0033*n*Math.exp(-7.5*t))
    }
    for (const [time,gain] of [[.009,.083],[.013,-.055],[.024,.064],[.052,-.042],[.084,.03],[.163,.021]]) {
      out[Math.round((time+.0028*r())*sr)] += gain
    }
  }
  return ir
}

type Timed = { source: AudioScheduledSourceNode; level: GainNode; at: number; end: number; cutoff: number; key?: number; contactAt?:number;
  target: AudioNode; stop: number; amount: number; attack: number; tail: number; live: boolean; priority: number }

export interface SampleOptions {
  at: number
  target: AudioNode
  level: number
  pan?: number
  rate?: number
  offset?: number
  duration?: number
  attack?: number
  hold?: number
  tail?: number
  lowpass?: number
  priority?: number
  live?: boolean
  key?: number
}

const maxVoices = 40

function gain(ctx: BaseAudioContext, destination: AudioNode, amount = 1) {
  const g = ctx.createGain()
  g.gain.value = amount
  g.connect(destination)
  return g
}

function fade(voice: Timed, t: number, newTail: number) {
  const v = voice
  const start = Math.max(t, v.at)
  if (start >= v.end) return
  const rising = v.attack>0 && start<=v.at+v.attack
  const amount = v.amount * (rising ? (start-v.at)/v.attack : Math.exp(-Math.max(0, start-v.stop)/v.tail))
  const param = v.level.gain
  param.cancelScheduledValues(start)
  if (rising) param.linearRampToValueAtTime(amount,start)
  else param.setValueAtTime(amount,start)
  v.stop = start
  v.tail = newTail
  v.attack = 0
  v.amount = amount
  param.setTargetAtTime(0,start,newTail)
  v.end = Math.min(v.cutoff,start+7*newTail)
}

/** A single Web Audio graph shared by live and fixed-step offline playback. */
export class Stage {
  readonly library: Library
  readonly ctx: BaseAudioContext
  readonly music: GainNode
  readonly effects: GainNode
  readonly master: GainNode
  readonly output: GainNode
  readonly parts: GainNode[]
  readonly players: GainNode
  readonly listening: GainNode
  readonly scenery: GainNode
  private readonly roomSend: GainNode
  private readonly strings: GainNode
  readonly live: Timed[] = []
  private readonly held = new Set<Timed>()
  private pedalled = false
  private contactAt?:number
  private readonly last = new Map<AudioParam,number>()
  private silence?: ConstantSourceNode
  constructor(ctx: BaseAudioContext, library: Library) {
    this.ctx = ctx
    this.library = library
    const peak = ctx.createWaveShaper()
    const curve = new Float32Array(4097)
    for (let i=0;i<curve.length;i++) {
      const v = i/2048-1
      curve[i] = Math.abs(v)<.61 ? v : Math.sign(v)*(.61+.273*Math.tanh((Math.abs(v)-.61)/.273))
    }
    peak.curve = curve
    this.output=gain(ctx,ctx.destination)
    peak.connect(this.output)
    this.master = gain(ctx,peak)
    this.music = gain(ctx,this.master)
    this.effects = gain(ctx,this.master)
    this.scenery = gain(ctx,this.effects)
    this.players = gain(ctx,this.music)
    this.listening = gain(ctx,this.music)
    this.parts = Array.from({length:6},()=>gain(ctx,this.music))
    const space = ctx.createConvolver()
    space.normalize = false
    space.buffer = room(ctx)
    space.connect(this.master)
    this.roomSend = gain(ctx,space,1.01)
    this.strings = gain(ctx,this.players,0)
    this.last.set(this.roomSend.gain,1.01)
    this.last.set(this.strings.gain,0)
    const dry = gain(ctx,space,.48)
    this.music.connect(this.roomSend)
    this.effects.connect(dry)
  }

  // After the last source is collected, Chromium can defer a fade until
  // the next note connects. Keep intermittent inputs on the audio clock
  // with a single zero signal. A locked device starts no sources.
  keepTime(...extra: GainNode[]) {
    if (!this.silence) {
      const silence = this.silence = this.ctx.createConstantSource()
      silence.offset.value = 0
      for (const part of this.parts) silence.connect(part)
      silence.connect(this.strings)
      silence.start()
    }
    for (const bus of extra) this.silence.connect(bus)
  }

  set(bus: GainNode, amount: number, at: number, fadeTime = .025) {
    if (!this.silence) this.keepTime()
    const old = this.last.get(bus.gain)
    if (old === amount || (amount!==0 && old!==undefined && Math.abs(old-amount)<.003)) return
    if (old === undefined || fadeTime === 0) bus.gain.setValueAtTime(amount,at)
    else bus.gain.setTargetAtTime(amount,at,fadeTime)
    this.last.set(bus.gain,amount)
  }

  dispose() {
    if (!this.silence) return
    if (this.ctx.state!=='closed') this.silence.stop()
    this.silence.disconnect()
    this.silence=undefined
  }

  prune(t: number) {
    for (let i=this.live.length-1;i>=0;i--) {
      if (this.live[i].end<=t) {
        // Interactive notes reserve their damped tail for an arriving pedal.
        // Once inaudible, free the source even on a dense trill.
        if (this.live[i].live && this.live[i].end<this.live[i].cutoff)
          this.live[i].source.stop(this.live[i].end)
        this.held.delete(this.live[i])
        this.live.splice(i,1)
      }
    }
  }

  cancel(target: AudioNode, t: number, tail: number) {
    for (const v of this.live) if (v.target===target) {
      if (v.at>=t) {
        v.source.stop(v.at)
        v.end = v.at
      } else if (v.end>t+tail*7) {
        fade(v,t,tail)
        v.source.stop(v.end)
      }
    }
  }

  // One queued key can include a hammer, two strings and a sympathetic
  // octave on different buses. Remember the contact they all belong to.
  contact(at:number, play:()=>void) {
    this.contactAt=at
    try { play() } finally { this.contactAt=undefined }
  }

  cancelPending(t:number) {
    for (let i=this.live.length-1;i>=0;i--) {
      const v=this.live[i]
      // Let a contact which already sounded finish ringing naturally.
      if (v.contactAt===undefined || v.contactAt<t) continue
      v.source.stop(t)
      this.held.delete(v)
      this.live.splice(i,1)
    }
  }

  pedal(value: boolean, at: number) {
    if (value === this.pedalled) return
    this.pedalled = value
    this.set(this.roomSend,value ? 1.84 : 1.01,at,.16)
    this.set(this.strings,value ? 1 : 0,at,value ? .052 : .147)
    for (const v of this.held) {
      if (v.end<=at || v.at>at) continue
      if (value) {
        // Catch even a note whose damper has just begun to land.
        const amount = v.amount*Math.exp(-Math.max(0,at-v.stop)/v.tail)
        const p = v.level.gain
        p.cancelScheduledValues(at)
        p.setValueAtTime(amount,at)
        v.amount = amount
        v.stop = v.cutoff
        v.end = v.cutoff
      } else {
        fade(v,at,pedalTail)
      }
    }
  }

  sample(buffer: AudioBuffer, opts: SampleOptions) {
    const { at, target, level:amount, pan=0, rate=1, offset=0, duration=buffer.duration-offset,
      attack=0, hold=duration/rate, tail=.08, lowpass, priority=1, live=false } = opts
    if (amount<=0 || duration<=0 || rate<=0) return
    if (this.live.length>=maxVoices) {
      let i = 0
      for (let j=1;j<this.live.length;j++) {
        if (this.live[j].priority < this.live[i].priority ||
          (this.live[j].priority === this.live[i].priority && this.live[j].at<this.live[i].at)) i = j
      }
      if (priority < this.live[i].priority) return
      const v = this.live.splice(i,1)[0]
      this.held.delete(v)
      fade(v,at,.009)
      v.source.stop(Math.max(v.at,Math.min(v.end,at+.055)))
    }
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = rate
    let previous: AudioNode = src
    if (lowpass) {
      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = Math.min(lowpass,this.ctx.sampleRate*.48)
      filter.Q.value = -.8
      previous.connect(filter)
      previous = filter
    }
    const level = this.ctx.createGain()
    previous.connect(level)
    const p = level.gain
    if (attack>0) {
      p.setValueAtTime(0,at)
      p.linearRampToValueAtTime(amount,at+attack)
    } else p.setValueAtTime(amount,at)
    if (Math.abs(pan)>.015) {
      const stereo = this.ctx.createStereoPanner()
      stereo.pan.value = Math.max(-1,Math.min(1,pan))
      level.connect(stereo)
      stereo.connect(target)
    } else level.connect(target)
    const cutoff = at + duration/rate
    const stop = live && this.pedalled ? cutoff : Math.min(cutoff,at+hold)
    const end = Math.min(cutoff,stop+tail*7)
    if (stop < cutoff) p.setTargetAtTime(0,stop,tail)
    src.start(at,offset)
    src.stop(live ? cutoff : end)
    const voice = {source:src, level, at, end, cutoff, target, stop, amount, attack, tail, live, priority,key:opts.key,contactAt:this.contactAt}
    this.live.push(voice)
    if (live) this.held.add(voice)
    return voice
  }

  note(note: Note, at: number, live=false, out?: AudioNode, gain=1) {
    const { family, pitch, velocity, hold, voice } = note
    const v = velocity/64
    const sample = this.library.instrument(family,pitch)
    const { buffer, rate, offset, length } = sample
    const piano = family === 'keys'
    if (live && piano) {
      // The hammer re-excites the same group of strings. Let its previous
      // motion give way briefly while all other held pitches keep ringing.
      for(const v of this.held) if(v.key===pitch && v.end>at) {
        fade(v,at,this.pedalled ? .064 : .034)
        v.source.stop(v.end)
        this.held.delete(v)
      }
    }
    const tail = piano ? (live ? feltTail : .14) : family === 'air' ? .28 : family === 'wood' ? .113 : .184
    const amplitude = { keys:.97, silver:.88, wood:.72, glass:.57, air:.69 }[family]
    const lowpass = piano ? 1050+v*v*3650 : family === 'air' ? 520 : family === 'silver' ? 3680 : undefined
    const pan = piano ? Math.max(-.26,Math.min(.27,(pitch-60)*.009)) :
      family === 'wood' ? -.16 : family === 'air' ? .11 : family === 'silver' ? .28 : -.30
    this.sample(buffer,{at, target:out ?? (live ? this.players : this.parts[voice]),
      rate, offset, duration:length, hold, tail, pan, lowpass, live,key:live ? pitch : undefined,
      level:amplitude*gain*Math.pow(v,1.42), attack:family==='air' ? .49 : 0,
      priority:live ? 4 : 2})
    if (live && piano && this.pedalled) {
      // With the dampers up the unstruck strings below answer the upper
      // octave. Skip the hammer onset so only the resonance blooms.
      const body = this.library.instrument('keys',pitch-12)
      this.sample(body.buffer,{at:at+.017,target:this.strings,rate:body.rate,
        offset:body.offset+.145,duration:body.length-.175,attack:.121,hold:.98,
        tail:.64,pan:-.36,lowpass:1800,level:.264*v,priority:1})
    }
  }
}
