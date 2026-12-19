import type { Age } from '../art/types'
import { ease } from './state'

/** One hammer, two slightly different strings at the station's A. */
export const upperString=[7.7,6.2,3.4,0]
const beats=upperString.map(cents=>440*(2**(cents/1200)-1))
export const fingerHold=.295
export const feltTail=.11
export const pedalTail=.12

/** Light left on the eight key lips follows the live piano's dampers.
 * A fresh strike excites its course again. The other seven keep ringing.
 * Like the sound, this short decay belongs to a visit, never to a save. */
export class Strings {
  private readonly hammers=new Float64Array(8).fill(-100)
  private readonly felt=new Float64Array(8).fill(-100)
  private readonly tails=new Float64Array(8).fill(feltTail)
  private readonly caught=new Float64Array(8)
  private readonly amber=new Float32Array(8)
  private last=-Infinity
  private still=false
  strike(key:number,at:number,pedal:boolean){
    this.hammers[key]=at
    this.felt[key]=pedal?Infinity:at+fingerHold
    this.tails[key]=feltTail
    this.caught[key]=1
    this.last=-Infinity
  }
  dampers(down:boolean,t:number){
    for(let i=0;i<8;i++){
      if(t-this.hammers[i]>4.25)continue
      if(down){
        this.caught[i]*=Math.exp(-Math.max(0,t-this.felt[i])/this.tails[i])
        this.felt[i]=Infinity
      }else if(this.felt[i]===Infinity){
        this.felt[i]=t
        this.tails[i]=pedalTail
      }
    }
    this.last=-Infinity
  }
  reset(){
    this.hammers.fill(-100)
    this.amber.fill(0)
    this.last=-Infinity
  }
  light(t:number,age:Age,reduced:boolean) {
    if(t!==this.last||reduced!==this.still){
      this.last=t
      this.still=reduced
      for(let i=0;i<8;i++){
        const elapsed=t-this.hammers[i]
        if(elapsed<0||elapsed>=4.25||!this.caught[i]){this.amber[i]=0;continue}
        const mute=Math.max(0,t-this.felt[i])
        const shimmer=i===2&&!reduced?.89+.11*Math.cos(2*Math.PI*beats[age]*elapsed):1
        this.amber[i]=shimmer*this.caught[i]*Math.exp(-mute/this.tails[i])*(1-ease(elapsed/4.25))
      }
    }
    return this.amber
  }
}
