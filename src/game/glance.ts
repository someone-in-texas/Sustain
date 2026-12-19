import type { Age } from '../art/types'
import { resident, smooth, trailY, type Visit } from '../art/trail/route'

export const collarBeat=1.4

/** A pause on the path. Never a task, a saved event or a source of motion. */
export interface Look {
  kind:Visit
  x:number
  time:number
  down:number
  show:number
  swing:number
  paw:number
  hand:number
  high:number
}

export function nearby(seed:number,age:Age,x:number,face:number) {
  const other=resident(seed,age,x+face*91)
  if(!other||other.kind==='trout')return
  const d=face*(other.x-x)
  // Don't ask her to look through her own feet.
  if(d>=34&&d<146)return other
}

export function watch(kind:Visit, gap:number, ground:number, age:Age, t:number, reduced=false) {
  const rise=(a:number,b:number)=>smooth((t-a)/(b-a))
  const rabbit=kind==='cat'||kind==='rabbit'
  const angle=rabbit?.47:kind==='deer'||kind==='elk'?.108:.27
  const down=angle*rise(.18,.82)*(1-.81*rise(6.1,7.3))
  const hand=Math.max(17,Math.min(34,gap-27))
  const high=Math.max(-63,Math.min(-55,ground-50))
  let show=0,swing=0,paw=0
  if(age===0&&rabbit) {
    show=rise(1.23,2.18)*(1-rise(4.98,5.93))
    const foot=kind==='cat' && gap>=44 && gap<=58
    if(foot)paw=rise(reduced?2.55:2.86,3.24)*(1-rise(3.34,reduced?4.24:3.85))
    if(!reduced) {
      // The weight trails the hand on the way forward. One overshoot.
      const lag=(at:number)=>Math.sin(Math.max(0,t-at)*6.76)*Math.exp(-Math.max(0,t-at)*2.16)
      swing=.25*Math.sin(show*Math.PI)*(t<4.5?1:-1)-.4*lag(2.07)+.46*lag(5.72)
        +(foot?.34*lag(3.21):0)
    }
  }
  return {down,show,swing,paw,hand,high}
}

/** Keep the lift in progress for a fraction of a stride if the walker
 * changes her mind. Pure scene time, including across a hidden tab. */
export class Glance {
  private checked=NaN
  private direction=0
  private since=0
  private away=0
  private leaving?:Look
  private floor=0
  private rang=false
  private spot?:ReturnType<typeof nearby>
  current?:Look
  reset(){
    this.checked=NaN
    this.spot=this.current=this.leaving=undefined
  }
  frame(seed:number,age:Age,x:number,face:number,moving:boolean,t:number,reduced:boolean,seen=false) {
    if(moving){
      this.checked=NaN
      if(!this.current)return
      if(!this.leaving){this.away=t;this.leaving={...this.current}}
      const left=1-smooth((t-this.away)/.48)
      if(!this.spot||!left){this.reset();return}
      this.current.down=this.leaving.down*left
      this.current.show=this.leaving.show*left
      this.current.swing=this.leaving.swing*left
      this.current.paw=this.leaving.paw*left
      return
    }
    if(this.checked!==x||this.direction!==face){
      this.checked=x
      this.direction=face
      this.since=seen?t-9:t
      this.rang=seen
      this.away=0
      this.leaving=undefined
      this.spot=nearby(seed,age,x,face)
      this.current=undefined
      if(this.spot)this.floor=trailY(seed,age,x)
    }
    if(!this.spot)return
    const {kind,x:there,y}=this.spot
    const time=t-this.since
    this.current={kind,x:there,time,...watch(kind,Math.abs(x-there),y-this.floor,age,time,reduced)}
    if(!this.rang&&this.current.paw>.9&&time>=3.2){
      this.rang=true
      return true
    }
  }
}
