import { headHeight, viewerPhase } from '../../game/eyepiece'
import type { Actor } from '../types'
import type { Paint } from './paint'
import { cross, mix, ramp, type Ink, type Point } from './raster'

/** The extended cup starts 14 pixels from her centre. The black rim
 * meets the eyebrow, one pixel beyond the pupil. Keep her eye still
 * while the shoulders and coat continue to move with each breath. */
export function atViewer(a:Actor) {
  if(!a.viewer || a.role==='companion' || a.role==='observer')return
  const {look,elapsed}=a.viewer
  const t=viewerPhase(look)
  if(!t || elapsed>=.17)return
  const child=a.age===0, elder=a.age===3
  const eye=179+headHeight[a.age]-a.y
  const tilt=(elder?2:1)/14
  const nx=13-Math.round(8*Math.cos(tilt)+13*Math.sin(tilt))
  const ny=eye-Math.round(8*Math.sin(tilt)-13*Math.cos(tilt))
  const lean=a.face===1 ? ramp(.025,.25,t)*ramp(.125,0,elapsed) : 0
  const reach=ramp(0,.265,t)*ramp(.17,0,elapsed)
  const turn=child || a.reduced ? 0 : ramp(.262,.456,t)*ramp(.13,0,elapsed)
  const rim=!elapsed&&t>=.215&&a.face===1
  return {child,elder,eye,nx,ny,tilt,lean,reach,turn,face:a.face,rim}
}

// The near half of the rubber cup passes in front of the eyebrow.
export function eyeRim(b:Ink,p:Paint,y:number) {
  b.fill(p.ink[0],16,y-5,15,y-3,15,y,16,y+1,17,y,17,y-4)
  b.line(p.salt[1],16,y-4,15,y-2,15,y)
  b.line(p.salt[3],15,y-5,16,y-5)
}
type View=NonNullable<ReturnType<typeof atViewer>>

export function leanIn(v:View,hip:Point,shoulder:Point,neck:Point,breath:number,facing:number) {
  const {lean,nx,ny,child,elder}=v
  hip[0]-=lean*(child?2.8:elder?4.75:4)
  hip[1]+=lean*(elder?3:child?.45:1)
  shoulder[0]=mix(shoulder[0],child?4:elder?5:4.25,lean)
  shoulder[1]=mix(shoulder[1],ny+(child?4:5)+breath*.55,lean)
  neck[0]=mix(neck[0],nx,lean)
  neck[1]=mix(neck[1],ny,lean)
  return mix(facing,v.tilt,lean)
}

/** The child can reach only the lower rim. In later years a small
 * turn of the wrist follows contact with the brass focus knob. */
export function steady(v:View,start:Point,wrist:Point,tip:Point,span:number) {
  const {reach,eye,child,turn,face}=v
  const x=child?28:43,y=eye+(child?5:16)
  const arc=Math.sin(Math.PI*reach)
  const palm=cross(wrist,[face*(x-(child?5:8)),y+(child?5:4-3*turn)],reach)
  const grip=cross(tip,[face*x,y],reach)
  if(face===1) {
    palm[0]+=arc*(child?3:4)
    grip[0]+=arc*5
    grip[1]+=arc*2
  } else {
    // With an immediate turn, the hand trails behind her far shoulder.
    // Let it drop into the first stride without lifting the elbow.
    palm[0]+=reach*5-arc*2
    grip[0]+=reach*4-arc*2
    palm[1]+=arc*(child?9:12)
    grip[1]+=arc*(child?12:14)
    // A fast reversal can start on either half of the stride.
    const dx=palm[0]-start[0],dy=palm[1]-start[1]
    const d=Math.hypot(dx,dy)
    if(d>span){
      const pull=1-span/d
      palm[0]-=dx*pull
      palm[1]-=dy*pull
      grip[0]-=dx*pull
      grip[1]-=dy*pull
    }
  }
  return {wrist:palm,tip:grip}
}

export function onGlass(b:Ink,p:Paint,v:View,wrist:Point,tip:Point) {
  const {ink:k,face:s}=p
  const [x,y]=tip
  const base:Point=[x-4,y+2]
  b.band(k[0],wrist,base,3,3)
  b.band(s[3],wrist,base,2,2)
  b.at(x,y,v.child?0:-.32+.42*v.turn)
  if(v.child) {
    b.fill(k[0],-7,2,-4,-2,-3,-4,-1,-4,-1,-2,2,-3,3,-2,4,1,2,4,-2,6,-5,6)
    b.fill(s[3],-6,2,-4,-1,-2,-3,-2,0,2,-2,3,1,1,3,-3,5,-5,5)
    b.line(s[5],-5,1,-2,-3)
    b.line(s[4],-3,1,1,-2,2,-2)
    b.line(s[1],-1,3,2,1)
    b.line(s[5],-1,1,2,-1)
    b.dot(s[5],0,3,2,2)
    b.dot(s[6],-2,-3,2,-2)
  } else {
    b.fill(k[0],-10,-1,-6,-4,-2,-5,2,-5,4,-3,3,-1,1,-2,-2,-1,-2,1,2,1,4,3,1,5,-4,5,-9,4)
    b.fill(s[3],-9,0,-5,-3,-2,-4,2,-4,3,-2,1,-3,-3,-1,-3,1,-1,2,2,2,3,3,0,4,-5,4,-9,3)
    b.line(s[5],-8,-1,-4,-3,-2,-4,2,-4)
    b.line(s[2],-6,0,-4,-1,-1,-2)
    b.line(s[4],-5,0,-2,-1)
    b.line(s[2],-5,2,-3,3,0,4)
    b.line(s[5],-4,1,-1,2,2,2)
    b.dot(s[6],1,-4,3,-3,2,2)
  }
  b.at()
}
