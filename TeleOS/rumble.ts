import type { Cue, SoundCue, SoundState } from '../src/game/sound'

export interface Motor {
  playEffect(type:'dual-rumble', params:GamepadEffectParameters):Promise<unknown>
  reset():Promise<unknown>
}

export interface Range {
  readonly magnitudeLevels?:readonly number[] | null
  readonly maxDuration?:number
}

// Wood gives a short low knock. The metal catches on the recorder and
// the ice machine have a higher, lighter response. Leave the air, score
// and footsteps alone, however long the player stays on the platform.
type Touch = readonly [ms:number, low:number, high:number]
const touches:Partial<Record<SoundCue,Touch>> = {
  tape:    [28, .09, .17],
  stop:    [36, .12, .15],
  knock:   [49, .32, .12],
  note:    [21, .09, .04],
  pedal:   [62, .18, .035],
  key:     [24, .08, .13],
  ice:     [43, .07, .17],
  tab:     [25, .06, .16],
  tray:    [56, .21, .08],
  bounce:  [71, .18, .04],
  cast:    [36, .12, .055],
  reply:   [31, .08, .04],
  clear:   [35, .07, .09],
  train:   [310,.19, .028],
  chord:   [185,.14, .023],
}

function band(value:number, levels:Range['magnitudeLevels']) {
  if(!levels?.length)return value
  return levels.reduce((a,b)=>Math.abs(b-value)<Math.abs(a-value)?b:a)
}

export function effect(cue:Cue, caps?:Range|null) {
  const touch=touches[cue.type]
  if(!touch)return
  const [ms,lo,hi]=touch
  const pitch=cue.type==='note'?(cue.key??3)/7:0
  const gain=Math.min(1,Math.max(0,cue.strength??1))
  if(!gain)return
  return {
    duration:Math.min(ms,caps?.maxDuration??ms),startDelay:0,
    strongMagnitude:band(lo*(1-.42*pitch)*gain,caps?.magnitudeLevels),
    weakMagnitude:band((hi+.038*pitch)*gain,caps?.magnitudeLevels),
  }
}

// Some sound cues are scheduled up to 100 ms ahead. A motor accepts
// only one request at a time, even with a start delay. Wait for contact
// on the walk's clock instead. No timers can fire on Home or after a retake.
type Scene=Pick<SoundState,'seed'|'age'|'phase'|'t'|'memory'|'previewUntil'|'preview'>
export class ContactTrack {
  private pending:Cue[]=[]
  private scene?:Scene
  private motor?:Motor
  private activeUntil=-Infinity

  clear() {
    this.pending=[]
    this.scene=undefined
    this.pause()
    this.motor=undefined
  }

  step(scene:Scene,cues:Cue[],motor:Motor,caps?:Range|null) {
    const now=scene.t
    const prev=this.scene
    if(this.motor!==motor || prev && (prev.seed!==scene.seed||now<prev.t))this.clear()
    if(prev && (prev.phase!==scene.phase||prev.age!==scene.age||prev.memory!==scene.memory||
        prev.previewUntil!==scene.previewUntil))this.pending=[]
    this.scene=scene
    this.motor=motor
    if(!this.pending.length&&!cues.length)return
    // Play just one contact if the display stalled. The audio engine
    // speaks a late, newly delivered cue now too. Previously scheduled
    // hits that are already well past their sound should stay silent.
    let next:ReturnType<typeof effect>, at=-Infinity
    const fresh=this.pending.length
    for(const c of cues)if(touches[c.type])this.pending.push(c)
    this.pending=this.pending.filter((c,i)=>{
      if(c.preview&&!scene.preview)return false
      if(c.t>now)return true
      if(i>=fresh||now-c.t<.12){
        const hit=effect(c,caps)
        if(hit&&(!next||c.t>at||c.t===at&&hit.strongMagnitude>=next.strongMagnitude)){
          next=hit
          at=c.t
        }
      }
      return false
    })
    if(!next)return
    try {
      this.activeUntil=now+next.duration/1000
      void motor.playEffect('dual-rumble',next).catch(()=>{})
    } catch { /* Losing the controller must never interrupt the score. */ }
  }

  pause(now=-Infinity) {
    if(now<this.activeUntil&&this.motor){
      try { void this.motor.reset().catch(()=>{}) } catch { /* already stopped */ }
    }
    this.activeUntil=-Infinity
  }
}
