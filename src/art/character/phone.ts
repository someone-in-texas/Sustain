import type { Paint } from './paint'
import { cross, ramp, type Ink, type Point } from './raster'

/** Positions in the listener's local pixels when standing at x=-4.
 * The top cup meets the ear, which turns about the neck. */
export function phonePose(phase:number,neck:Point,tilt:number,t:number,reduced:boolean) {
  const hand=ramp(.005,.15,phase)*ramp(.985,.85,phase)
  const lift=ramp(.16,.36,phase)*ramp(.84,.66,phase)
  const angle=lift*(-.68+tilt*.52)
  const c=Math.cos(angle), s=Math.sin(angle)
  const x=Math.round(neck[0])+Math.round(-Math.cos(tilt)+10*Math.sin(tilt))
  const y=Math.round(neck[1])+Math.round(-Math.sin(tilt)-10*Math.cos(tilt))
  const grip=cross([27,-92],[x+6*c-9*s,y+6*s+9*c],lift)
  const out=Math.sin(lift*Math.PI)
  grip[0]+=out*3.5
  grip[1]-=out*5
  const drift=reduced ? 0 : Math.sin(t*5.2)*.85*lift+out*3
  return {hand,grip,angle,drift,lift,free:phase>=.15 && phase<.85}
}
export type Phone = ReturnType<typeof phonePose>

export function drawReceiver(b:Ink,p:Paint,phone:Phone) {
  if (!phone.free) return
  const m=p.phone
  const {grip,angle,drift,lift}=phone
  const c=Math.cos(angle), s=Math.sin(angle)
  // Coiled cord pays out from the U below the telephone. Let its free
  // side lag behind the handset, with the fixed end always at (10,203).
  const x=Math.round(grip[0])-5*c-12*s
  const y=Math.round(grip[1])-5*s+12*c
  const bottom=(y-75)*.5+23.5, loop=24+drift+4*lift
  const cord=(offset:number,color:number)=>b.line(color,
    14+offset,-75,14+offset,bottom-5,15+offset,bottom-3,17+offset,bottom-1,20+offset,bottom-1,
    loop-3+offset,bottom-2,loop-1+offset,bottom-4,loop+offset,bottom-7,
    x+offset+2*lift,y+4*lift,x+offset,y)
  cord(-1,m[0])
  cord(1,m[0])
  cord(0,m[6])
  for(let j=-74;j<bottom-3;j+=2)b.dot(m[8],14,j)
  const count=Math.round((bottom-8-y)/2)
  for(let j=1;j<=count;j++) {
    const v=j/count
    b.dot(m[8],x+2*lift+(loop-x-2*lift)*v,y+4*lift+(bottom-7-y-4*lift)*v)
  }
  // Separate cups and a slim bakelite grip, matched to the wall plate.
  b.at(...grip,angle)
  b.fill(m[0],-7,-12,-2,-12,1,-10,2,-6,2,7,-1,12,-7,12,
    -7,9,-3,9,-2,6,-2,-6,-4,-9,-7,-9)
  b.fill(m[1],-10,-11,-8,-13,-5,-13,-3,-11,-3,-7,-5,-5,-9,-5,-10,-7)
  b.fill(m[1],-9,8,-7,7,-4,7,-2,9,-2,13,-4,15,-8,15,-9,13)
  b.fill(m[3],-9,-11,-7,-12,-5,-11,-7,-10,-8,-7,-9,-8)
  b.line(m[4],-8,9,-5,8,-4,9)
  b.line(m[5],-8,10,-7,9,-5,9)
  b.line(m[2],-7,13,-4,13)
  b.dot(m[7],-8,-11,-5,-12,-8,10)
  b.line(m[3],-1,-6,-1,6)
  b.line(m[4],-4,-11,-4,-7)
  b.line(m[4],-4,9,-4,13)
  b.line(m[7],-7,-13,-3,-12,1,-10,2,6,-1,11)
  b.line(m[5],-9,-12,-9,-8)
  b.line(m[5],-3,-9,-3,-7,-1,-6)
  b.dot(m[9],0,-10,-6,-13)
  b.dot(m[7],1,8,-6,7)
  b.at()
}
