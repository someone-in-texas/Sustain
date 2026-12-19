import type { Age } from '../types'
import type { Paint } from './paint'
import { cross, ramp, type Ink, type Point } from './raster'

/** The lock is 21 pixels to the right and 77 above her soles. The
 * key bit is fixed in the lock, while the bow turns in her fingers. */
export function testingLock(phase:number,age:Age,reduced:boolean) {
  const t=phase*.98
  const ready=ramp(.012,.263,t)*ramp(.956,.703,t)
  const look=ramp(0,.232,t)*ramp(.98,.72,t)
  const first=ramp(.30,.365,t)*ramp(.432,.365,t)
  const stuck=ramp(.365,.432,t)*ramp(.503,.432,t)
  const again=ramp(.432,.503,t)*ramp(.608,.51,t)
  const push=first+.75*again-.55*stuck
  const angle=(.43*first-.345*stuck+.29*again)*(reduced?.68:1)
  const sway=reduced ? 0 : -.37*ramp(.03,.14,t)*ramp(.31,.14,t) +
    .23*ramp(.18,.305,t)*ramp(.44,.305,t) -
    .18*ramp(.33,.434,t)*ramp(.535,.434,t)+
    .16*ramp(.434,.535,t)*ramp(.68,.535,t) -
    .18*ramp(.61,.79,t)*ramp(.92,.79,t)
  const shift=[-6,-2.5,-3.25,-5][age]*look+push*(reduced?.35:1.15)
  const lower=[-.6,2.7,2.3,1.55][age]*look-push*.6
  const gaze=[.17,.53,.48,.41][age]+push*.05
  return {t,ready,look,angle,sway,shift,lower,gaze}
}
type Motion=ReturnType<typeof testingLock>

export function keyHand(m:Motion,start:Point,span:number,kid:boolean) {
  const {t,ready,angle}=m
  const rest:Point=[start[0]+Math.sin(.06)*span,start[1]+Math.cos(.06)*span]
  const idle:Point=[rest[0]+1+Math.sin(.05)*6,rest[1]+Math.cos(.05)*6]
  // The hand rises first, then the key slips horizontally into the lock.
  const inset=ramp(.225,.30,t)*ramp(.727,.64,t)
  const x=15-4.5*(1-inset)
  const grip:Point=[x+6*(1-Math.cos(angle)),-77-6*Math.sin(angle)]
  const dy=kid?4.45:1.25
  const wrist=cross(rest,[grip[0]-6,grip[1]+dy-2.5*angle],ready)
  const tip=cross(idle,grip,ready)
  const curl=Math.sin(ready*Math.PI)
  wrist[0]+=curl*(kid?5:3.5)
  tip[0]+=curl*5
  tip[1]-=curl*2
  const level=angle+.83*(1-ready)
  const bit:Point=[tip[0]+6*Math.cos(level),tip[1]+6*Math.sin(level)]
  // Keep one dark keyhole pixel until the actual click, including on
  // a display frame that falls a fraction of a millisecond early.
  if(t<.30-1e-8||t>.64+1e-8)bit[0]=Math.min(bit[0],20)
  const show=ramp(.025,.18,t)*ramp(.91,.737,t)
  return {wrist,tip,bit,show,level,sway:m.sway,ready}
}
export type KeyHand=ReturnType<typeof keyHand>

/** The red pressed-plastic diamond from the hook inside room 27.
 * The split ring carries its weight even as the brass twists. */
export function keyAndTag(b:Ink,p:Paint,h:KeyHand) {
  const {ink:k,brass:g,face:s,plush:r}=p
  const {wrist,tip:[x,y],bit:[u,v],sway,show}=h
  const ring:Point=[x+1,y+3]
  if(show>.12) {
    b.at(...ring,sway)
    const length=16*show
    const w=Math.min(5.3,length*.39), shoulder=1+length*.47
    b.fill(k[0],0,-1,w+1,shoulder,1,length+2,-w-1,shoulder)
    b.fill(r[8],0,0,w,shoulder,0,length+1,-w,shoulder)
    b.fill(r[9],0,1,w-1,shoulder,0,length-1,1,shoulder,-w+1,shoulder)
    if(show>.55) {
      b.line(g[3],-w+1,shoulder,0,2,w-1,shoulder,0,length-1,-w+1,shoulder)
      b.dot(r[6],-w+1,shoulder,0,3,2,shoulder-2)
      b.dot(k[1],0,2)
    }
    b.line(k[0],-2,-2,-1,0,0,2,2,0,2,-2)
    b.line(g[4],-1,-2,0,1,1,0,1,-2)
    b.dot(g[6],0,0)
    b.at()
    b.line(k[0],x,y-2,u,v-1,u,v+1,x,y+2)
    b.line(g[3],x,y+1,u,v+1)
    b.line(g[5],x,y,u,v)
    b.dot(g[6],u,v)
    if(h.ready<1)b.dot(g[4],u-1,v+2,u-3,v+2)
  }
  b.band(k[0],wrist,[x-1,y+1],3.15,3.6)
  b.band(s[3],wrist,[x-1,y+1],2.15,2.6)
  b.at(x,y,h.level)
  b.fill(k[0],-4,-2,-1,-3,2,-2,2,2,0,4,-4,3)
  b.fill(s[3],-3,-2,0,-2,1,-1,1,2,-1,3,-3,2)
  b.line(s[5],-3,-2,0,-2,1,-1)
  b.line(s[1],-2,0,1,0)
  b.dot(s[3],-4,1,-3,1)
  b.dot(s[6],0,-2,0,1)
  b.dot(s[2],-1,2)
  b.at()
  if(show>.4) {
    // The near side of the ring catches light past her curled finger.
    b.line(g[2],x+2,y+1,x+3,y+2,x+3,y+4,x+1,y+5)
    b.dot(g[6],x+3,y+3,x+2,y+4)
  }
}
