import type { Cue, SoundState } from '../game/sound'

type Reading = Pick<SoundState,'phase'|'t'|'preview'|'previewUntil'|'memory'>

/** A replay has its own origin on the audio device. Once the first hit
 * has landed, every later one uses the recorded spacing, even over pauses,
 * slow frames or a long rest. Live hands always go straight to the device. */
export class RecallClock {
  private phase?: Reading['phase']
  private preview?: boolean
  private until?: number
  private memory?: number
  private taps?: { offset:number; total:number; next:number; expires:number }
  private notes?: number

  get knocking() { return !!this.taps }

  reset() {
    this.taps=undefined
    this.notes=undefined
  }

  update(s:Reading,now:number) {
    if (this.phase!==s.phase || this.preview!==s.preview || this.until!==s.previewUntil || this.memory!==s.memory) this.reset()
    this.phase=s.phase
    this.preview=s.preview
    this.until=s.previewUntil
    this.memory=s.memory
    if (this.taps && now>this.taps.expires) this.taps=undefined
  }

  time(c:Cue,s:Reading,now:number,ordinary:number) {
    const lead=Math.max(0,c.t-s.t)
    if (c.type==='note' && (s.phase==='turn' || c.preview)) {
      if (c.firstNote || this.notes===undefined) {
        this.taps=undefined
        this.notes=now+lead-c.t
      }
      return Math.max(now,c.t+this.notes)
    }
    if (c.type!=='knock') return ordinary
    // A suggested rhythm also arrives in advance on the bench. A child
    // tapping the wood by hand must never inherit its origin.
    if (s.phase!=='turn' && s.phase!=='reprise' && !c.preview && !lead) {
      this.taps=undefined
      return now
    }
    const total=c.knockTotal ?? 3
    const legacyStart=c.knockIndex===undefined && s.phase==='turn' && Math.abs(c.t-s.t)<1e-5
    if (!this.taps || c.knockIndex===0 || legacyStart || total!==this.taps.total) {
      this.notes=undefined
      // A selected memory can be replaced without sending the rest of
      // its cues. Only those short selections have a fixed maximum span.
      this.taps={offset:now+lead-c.t,total,next:0,
        expires:s.phase==='turn' ? now+lead+total+.12 : Infinity}
    }
    const at=c.t+this.taps.offset
    this.taps.next=(c.knockIndex ?? this.taps.next)+1
    if (this.taps.next>=total) this.taps=undefined
    return Math.max(now,at)
  }
}
