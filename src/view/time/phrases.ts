import type { Ctx } from '../../art/types'
import { calls } from '../../audio/score'
import { witnessedStone } from '../../game/state'
import { clamp, mix, smooth, type Moment, type Point } from './model'
import { dot, filament, halo, light, line } from './paint'

// Read the actual opening contours from the score. This is the shape of
// the familiar phrase, even when the selected musician is between notes.
const themes=calls.map(notes=>notes.map(({pitch,at})=>({pitch:pitch-notes[0].pitch,at})))
const whistle=[{pitch:0,at:0},{pitch:-2,at:.505}]
const skips=[{pitch:0,at:0},{pitch:0,at:.32},{pitch:0,at:.535},{pitch:0,at:.69}]
const stone=[skips[0]]

export function contour(s:Moment,voice:number) {
  if(voice<4)return themes[voice]
  if(voice===4)return s.history.whistle ? whistle : []
  const mark=witnessedStone(s)
  return mark==='offer' ? stone : mark==='reply' ? skips : []
}

/** Turn a short, quiet part of the selected thread broadside. Its pattern
 * stays recognizable in monochrome and at rest. The larger curve is not
 * a sequencer. In a shared passage the music has already gone on ahead. */
export function phraseShape(s:Moment,path:Point[],voice:number) {
  const call=contour(s,voice)
  if(!call.length)return
  const last=path.length-1
  const run=Math.hypot(path[last].x-path[0].x,path[last].y-path[0].y)
  const amount=smooth(39,108,run)
  if(!amount)return
  const span=Math.min(.57,92/run)
  const shift=s.reduced ? 0 : .033*Math.sin(s.t*.17)
  const drift=voice===5 ? .11*smooth(.46,.67,s.scale)*smooth(.98,.85,s.scale) : 0
  const lens=.42+shift+drift-span*.5
  const at=(t:number,height=0)=>{
    const position=(lens+span*clamp(t))*last
    const j=Math.floor(position),f=position-j
    const a=path[j],b=path[j+1]
    return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)-height*amount}
  }
  const length=call.at(-1)?.at||1
  const points=call.map(({at:time,pitch})=>{
    const t=call.length===1 ? .5 : time/length
    const h=voice===3 ? -19+.79*pitch : voice===2 ? -9+pitch : voice===5 ? 0 :
      voice===1 ? 22+1.57*pitch : 11+1.08*pitch
    const base=at(t),point=at(t,h)
    // At the earliest pullback the low keyboard still lies close to the
    // touch controls. Curve its notes into the clear area above the hands.
    if(voice===2 || voice===3)point.y-=19*smooth(184,234,base.y)
    return {t,base,point}
  })
  return {amount,points}
}

export function phrase(c:Ctx,s:Moment,path:Point[],voice:number,col:string,aura:string) {
  const shape=phraseShape(s,path,voice)
  if(!shape)return
  const {amount,points}=shape
  const root=c.globalAlpha
  c.globalAlpha*=amount
  const bow=voice===2
  const lower=voice===3
  const water=voice===5
  const strand:Point[]=[]
  for(let i=1;i<points.length;i++) {
    const A=points[i-1],B=points[i]
    const n=Math.max(4,Math.round((B.t-A.t)*88))
    for(let j=0;j<=n;j++) {
      const u=j/n
      const rise=4*u*(1-u)*(water ? 17-i*3.4 : bow ? -7 : voice===4 ? 4.5 : 1.7)
      const x=mix(A.point.x,B.point.x,u)
      const y=mix(A.point.y,B.point.y,u)-rise
      strand.push({x,y})
      if(bow && j%4!==0)dot(c,x,y+2,aura)
    }
  }
  const shine=bow || voice===4 || water
  if(strand.length)filament(c,strand,col,aura,shine?.79:.45,s.glow*.39)
  for(const [i,{point,base}] of points.entries()) {
    const {x,y}=point
    halo(c,x,y,9,8,'#151031',.53,'source-over')
    if(voice===1) {
      // A plucked string, still deflected at the fingertip.
      line(c,base.x-1,base.y,x-2,y+4,aura)
      line(c,x-2,y+4,x,y,col)
      line(c,base.x+2,base.y,x+2,y+1,col)
      dot(c,x+1,y+1,col,1,3)
    } else if(voice===0 || lower) {
      const w=lower ? 4 : 2
      dot(c,x-w,y+1,aura,w*2+1,lower?3:1)
      dot(c,x-w,y,col,w*2+1)
      dot(c,x-w+1,y-1,col,w*2-1)
    } else if(water) {
      if(points.length===1) {
        // The still, smooth stone is one lenticular shape held in place.
        // It has no skip or reply sequence attached to it.
        for(let j=-5;j<=5;j++) {
          const r=Math.round(Math.sqrt(1-j*j/27)*9)
          dot(c,x-r,y+j,'#31223a',2*r+1)
          if(j<4)dot(c,x-r+1,y+j,j< -1?'#d7a490':j<2?'#996d78':'#674664',2*r-1)
        }
        dot(c,x-5,y-4,'#ffe3bc',8)
        dot(c,x-6,y-3,col,4)
        dot(c,x-2,y+4,'#f6a285',6)
        continue
      } else {
        const r=7-i
        dot(c,x-r,y+1,col,3)
        dot(c,x+r-2,y+1,col,3)
        dot(c,x-r+2,y+2,aura,2*r-3)
      }
    } else if(voice===4) {
      dot(c,x-3,y,col,7)
      dot(c,x,y-3,col,1,7)
      dot(c,x-1,y-1,col,3,3)
    }
    light(c,x,y,bow || voice===4 ? .95 : .69,s.glow,aura,'#fffbe7')
  }
  c.globalAlpha=root
  return shape
}
