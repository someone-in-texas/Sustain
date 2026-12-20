import type { Age } from '../art/types'
import type { Cue, SoundState } from '../game/sound'
import { dice, Stage } from './instruments'
import { Foley } from './foley'
import { calls, distance, passage, themes } from './score'
import type { Piece } from './score'
import { Paths } from './paths'

type Mode = 'theme' | 'wander' | 'together' | 'distance' | 'coda'
type Performance = { score: Piece; start: number; next: number; mode: Mode; pausedAt?: number }
const clamp = (v:number) => Math.max(0,Math.min(1,v))
const quiet = new Set(['empty','return','credits','piano','reprise'])
const ahead = .145
const earthRest = 11.8

export function boundary(score: Piece, elapsed: number) {
  return score.bars.find(t=>t>=elapsed) ?? Math.max(score.duration,elapsed)
}

export function distantVoice(s:Pick<SoundState,'observer'|'stone'>, preferred:number) {
  if (preferred===4 && s.observer) return 'observer'
  return s.stone ?? (s.observer ? 'observer' : undefined)
}

/** A musical clock with one moving playhead. Location changes never initialize
 * another copy of a phrase. Notes are scheduled a fraction of a bar ahead.
 * The autonomous line always yields instantly to an actual hand at the keys. */
export class Conductor {
  readonly stage: Stage
  readonly sounds: Foley
  private last?: SoundState
  private performance?: Performance
  private continuation?: {elapsed:number;next:number}
  private paths: Paths
  private readonly breath:()=>number
  private restUntil = 0
  private heard = false
  private firstNote = false
  private lifted = false
  private opened = false
  private startTime = 0
  private earliestDistance = 0
  private invited = false
  private lastAnswer = -Infinity
  private recallingUntil = -Infinity
  private recallingLevel = 1
  private televisionUntil = -Infinity
  private nextVoice = 0
  private nextLine = 0
  private pending = -1

  constructor(stage:Stage,state:SoundState,now:number) {
    this.stage = stage
    this.sounds = new Foley(stage,state.seed,now)
    this.paths = new Paths(state.seed)
    this.breath=dice(state.seed ^ 0x626f77)
  }

  private start(score:Piece, mode:Mode, start:number, seek=0) {
    const p = {score,mode,start:start-seek,next:0}
    while(p.next<score.notes.length && score.notes[p.next].at<seek-.025) p.next++
    this.performance = p
  }

  private stop(t:number, tail=.118) {
    for (const node of this.stage.parts) this.stage.cancel(node,t,tail)
    this.stage.cancel(this.stage.listening,t,tail)
    this.performance=undefined
    this.pending=-1
  }

  private downbeat(t:number) {
    const p=this.performance
    return p ? p.start + boundary(p.score,t-p.start) : t
  }

  private main(age:Age,t:number) {
    if (this.heard || this.pending>=0 || this.performance?.mode==='theme' || age===3) return
    // Wait for the current measure to breathe before introducing the theme.
    this.pending = Math.max(t+.34,this.downbeat(t+.32))
  }

  private changeScene(s:SoundState,t:number) {
    const last=this.last
    const across = (last?.phase==='turn' && s.phase==='wide') ||
      (last?.phase==='wide' && s.phase==='turn')
    if (!last || s.part!==last.part) {
      this.paths = new Paths(s.seed ^ Math.imul(773,s.part+1))
      this.restUntil = t+10+s.age*1.14
      this.heard = false
      this.continuation=undefined
      this.firstNote = false
      if (!across) {
        this.stop(t,.214)
        this.lifted = false
        this.opened = false
        this.invited = false
        this.earliestDistance = t
        this.recallingUntil = -Infinity
      }
    }
    if (last?.phase===s.phase) return
    if (quiet.has(s.phase)) {
      // A visit to the playable piano can interrupt a complete piece or
      // even its pickup. Save exactly the part the listener has yet to hear.
      const p=this.performance
      if (s.phase==='piano' && s.age!==3) {
        if (p?.mode==='theme') {
          const elapsed=Math.max(0,t-p.start)
          const next=p.score.notes.findIndex(n=>n.at>=elapsed)
          if (next>=0) this.continuation={elapsed,next}
        } else if (this.pending>=0) this.continuation={elapsed:0,next:0}
      }
      this.stop(t,s.phase==='return' ? .29 : .11)
      this.restUntil=t+18
      this.firstNote=false
    } else if (s.phase==='coda') {
      this.stop(t,.062)
      this.start(themes[3],'coda',t,s.codaT ?? 0)
      this.heard=true
    } else if (last?.phase==='coda') {
      this.stop(t,.09)
      this.restUntil=t+26
    } else if (last?.phase==='piano' && this.continuation) {
      this.performance={score:themes[s.age],mode:'theme',start:t+.63-this.continuation.elapsed,
        next:this.continuation.next}
      this.continuation=undefined
    } else if (last?.phase==='piano' && s.age===0 && this.firstNote) {
      this.main(0,t+.33)
    }
    if (s.phase==='wide') {
      this.nextVoice=t+4.5
      this.nextLine=4
    }
  }

  private dial(s:SoundState,t:number) {
    const st = this.stage
    const outside = s.phase==='turn' || s.phase==='wide'
    const wide = s.phase==='wide'
    const depth = wide ? 1 : clamp(Math.abs(s.angle))
    if (s.waitingForStar && this.lifted) {
      this.stop(t,.44)
      this.lifted=this.opened=this.invited=false
      this.earliestDistance=t
    }
    if (outside && depth>.014 && !this.lifted) {
      this.lifted=true
      // A bookmark inside a memory must not play the opening bars again.
      const elapsed=s.sequenceT===undefined?0:passage.bars[4]+s.sequenceT
      this.startTime=t-elapsed
      if (wide && s.sequenceT!==undefined) {
        if(s.sequenceT>=earthRest){
          this.invited=true
          this.start(distance,'distance',t,s.sequenceT-earthRest)
        }
      } else if(elapsed<passage.duration)this.start(passage,'together',t,elapsed)
    }
    if(s.sequenceT!==undefined&&(this.last?.sequenceT===undefined||s.phase!==this.last.phase))this.restUntil=t+.72
    if (outside && depth>.34) this.opened=true
    const far=s.sequenceT===undefined?s.scale>.20:s.sequenceT>=earthRest
    if (wide && far && !this.invited && t>=this.earliestDistance) {
      // Never cut off the common cadence if the camera opened quickly.
      // A late listener gets a second, more spacious orchestration.
      const p=this.performance
      const start=this.downbeat(t)
      if (!p || (p.mode==='wander' && t+ahead>=start)) {
        this.stop(start,.21)
        this.invited=true
        this.start(distance,'distance',start)
        this.sounds.swells(start)
      }
    }
    if (wide) {
      // An explicit voice switch sends its own cue. Keep the spontaneous
      // distant reply clear of the closer one the listener just chose.
      if (s.voice!==this.last?.voice) {
        this.nextVoice=t+10.9
        if (s.voice>=4) this.nextLine=s.voice===4?5:4
      } else if (t>=this.nextVoice) {
        const call=distantVoice(s,this.nextLine)
        if (call) {
          const who=call==='observer'?4:5
          this.sounds.person(call,t+.008,s.voice===who ? .96 : .64)
          this.nextLine=who===4?5:4
        }
        this.nextVoice=t+12.4+this.breath()*8+(s.observer && s.stone ? 0 : 6.3)
      }
    }
    for (let i=0;i<6;i++) {
      let v=1
      if (outside) {
        const elapsed=t-this.startTime
        const onset=[0,3.57,5.02,1.22,0,0][i]
        const first=clamp((elapsed-onset+.22)/1.04)
        const exposed=i===0 ? clamp(depth*6+.19) : i===3 ? clamp((depth-.056)*3.6) :
          i===1 ? clamp((depth-.21)*3.8) : clamp((depth-.38)*3.2)
        const focus=s.voice===i
        const closer=t-this.lastAnswer<2.83 && !focus
        v=(wide ? 1 : first*exposed) * (focus ? 1.08 : closer ? .285 : wide ? .61 : .78)
        if (wide && i>=4) v=focus ? 1.15 : .81
        if (!this.lifted || depth===0) v=0
      } else {
        if (s.phase==='focus' && i===1) v=.61+clamp(s.focus)*.45
        if (this.performance?.mode==='wander' && (s.phase==='focus' || s.phase==='duet')) v*=.52
        if (t<this.televisionUntil && s.place==='motel' && s.roomT!==undefined) v*=.51
      }
      const recalling=s.phase==='turn' && t<this.recallingUntil
      // Give the high piano a little more room when the two right
      // hands coincide. Leave the attack and the low parts alone.
      const cover=i===0&&this.recallingLevel<.5?.84:1
      st.set(st.parts[i],recalling ? v*this.recallingLevel*cover : v,t,recalling ? .047 : outside ? .18 : .06)
    }
  }

  private advance(s:SoundState,t:number) {
    if (quiet.has(s.phase)) return
    const outside = s.phase==='turn' || s.phase==='wide'
    if (outside && !this.lifted) return
    if (this.pending>=0 && t+ahead>=this.pending) {
      const start=this.pending
      this.stop(start,.124)
      this.start(themes[s.age],'theme',start)
    }
    if (s.phase==='coda' && s.codaT!==undefined && this.performance &&
        Math.abs(t-this.performance.start-s.codaT)>.25) {
      this.stop(t,.064)
      this.start(themes[3],'coda',t,s.codaT)
    }
    const p=this.performance
    if (p) {
      if (p.mode==='theme' && t>=p.start+p.score.notes[0].at) this.heard=true
      if (p.mode==='together') {
        // A hand resting at a shallow angle can hear the first two bars,
        // then linger for minutes without losing the other fourteen. Going
        // all the way back to the edge also holds the current playhead.
        const gate=p.start+p.score.bars[2]-.04
        if (s.phase==='turn' && Math.abs(s.angle)<.014) {
          p.pausedAt ??= t
          return
        }
        if (!this.opened && t+ahead>=gate) {
          p.pausedAt ??= gate
          return
        }
        if (p.pausedAt!==undefined) {
          p.start+=Math.max(0,t-p.pausedAt)
          p.pausedAt=undefined
        }
      }
      while (p.next<p.score.notes.length) {
        const n=p.score.notes[p.next]
        const at=p.start+n.at
        if (at>t+ahead) break
        p.next++
        if (at<t-.115) continue
        const time=Math.max(t,at)
        this.stage.note(n,time,false,undefined,p.mode==='wander' ? .79 : 1)
        if (p.mode==='coda') this.sounds.codaContact(time,n.velocity)
      }
      if (t>=p.start+p.score.duration) {
        this.performance=undefined
        if (p.mode==='together') this.earliestDistance=t+1.9
        // Keep the familiar two-bar phrases close together while the
        // camera is travelling. The long walking rests return with control.
        this.restUntil = t+(s.sequenceT!==undefined?1.24:this.paths.wait(s.walking,outside))
      }
    } else if (this.pending<0 && t>=this.restUntil && s.phase!=='coda') {
      const part = outside ? Math.max(0,Math.min(3,s.voice)) as Age : s.age
      this.start(this.paths.phrase(part,s.walking,s.sustain),'wander',t)
    }
  }

  private listen(age:Age,t:number) {
    const p=this.performance
    const notes=calls[age]
    if (p && p.mode!=='wander' && p.pausedAt===undefined) {
      const elapsed=t-p.start
      const nearby=p.score.notes.filter(n=>n.voice===age && n.family===notes[0].family)
      // While the requested line is playing, open its own fader. Avoid
      // doubling a held bow or competing with a hammer that is about to land.
      if (nearby.some(n=>n.at+n.hold>elapsed && n.at<elapsed+.47)) return
      const next=nearby.find(n=>n.at>elapsed)
      if (next && next.at-elapsed<2.2) {
        this.stage.note({...next,hold:.42,velocity:42},t+.014,false,this.stage.listening)
        return
      }
    }
    for (const n of notes) this.stage.note(n,t+.014+n.at,false,this.stage.listening,.87)
  }

  /** t is the device's monotonic Web Audio clock, not elapsed wall time. */
  update(s:SoundState,t:number) {
    const st=this.stage
    // The score and the selected moment share the same room. Withdraw
    // only scheduled contacts from a performance the visitor left.
    const leftTape=this.last?.preview && (!s.preview || s.previewUntil!==this.last.previewUntil || s.phase!=='piano')
    const leftMoment=this.last?.memory!==undefined && this.last.memory!==s.memory
    if (leftTape || leftMoment) st.cancelPending(t)
    st.prune(t)
    const menu=s.underMenu||this.last?.underMenu
    st.set(st.master,s.mute ? 0 : s.underMenu ? .61 : 1,t,!s.mute&&menu ? .19 : .011)
    st.set(st.music,clamp(s.music),t,.027)
    st.set(st.effects,clamp(s.effects),t,.027)
    if(s.title){
      // Let the same breeze continue across Continue. The first bar and
      // every scheduled contact still belong to the actual saved scene.
      this.sounds.update(s,undefined,t)
      return
    }
    st.pedal(s.sustain,t)
    this.changeScene(s,t)
    this.sounds.update(s,this.last,t)
    this.dial(s,t)
    this.advance(s,t)
    this.last={...s}
  }

  cue(c:Cue,s:SoundState,t:number) {
    const outside=s.phase==='turn' || s.phase==='wide'
    if (outside && ((c.type==='whistle' && !s.observer) ||
        (c.type==='reply' && s.stone!=='reply') || (c.type==='offer' && !s.stone))) return
    const gesture=s.phase==='turn' && (c.type==='knock' || c.type==='note' || c.type==='bounce' || c.type==='step')
    if (c.preview || (s.memory!==undefined && (gesture || c.type==='collar')))
      this.stage.contact(t,()=>this.sounds.cue(c,s,t))
    else this.sounds.cue(c,s,t)
    if (c.type==='radio' && c.key!==undefined) {
      this.televisionUntil=t+2.32
      this.restUntil=Math.max(this.restUntil,t+5.8)
    }
    if (gesture) {
      // The actual hand, foot or remembered spring has the foreground.
      // Let a recalled run of notes keep it until its last release.
      this.recallingLevel=c.type==='note' ? .33 : .63
      this.recallingUntil=t+(c.type==='note' ? 1.26 : .93)
    }
    if (outside && ((c.type==='trace' && c.key!==undefined) || c.type==='whistle' ||
        c.type==='reply' || c.type==='offer')) {
      this.stage.cancel(this.stage.listening,t,.089)
      this.lastAnswer=t
      this.nextVoice=t+10.9
      if (c.type==='trace' && s.voice<4) this.listen(s.voice as Age,t)
    }
    if (s.phase==='piano' && c.type==='note') this.firstNote=true
    if (s.part<4 && c.type==='clear' && s.age===1) this.main(s.age,t+.91)
    if (s.part<4 && (c.type==='cast' || c.type==='offer') && s.age===2) this.main(s.age,t+.51)
    if (c.type==='coda' && this.performance?.mode!=='coda') {
      this.stop(t,.067)
      this.start(themes[3],'coda',t)
    }
  }

  dispose() { this.sounds.dispose() }
}
