import type { Room } from '../types'
import {Brush, pitch, round, ink, clamp} from './pixels'

/** Spruce, late-leaf aspen, lichen and small scraps of summer shared across the footpath. */
export function* spruce(p:Brush,x:number,y:number,h:number,w:number,bright=1) {
  const r=pitch(round(491+x*21+y))
  const sun=x<377?1:-1
  const crown=y-h
  const lean=(r()-.5)*w*.56
  const bark=Math.max(1,round(h/51))
  const dark=['#170f26','#1d162e','#221b35','#2d2038']
  const mid=['#342543','#282646','#472a48','#502c40']
  const tip=['#b25145','#e2793d','#ffb24f','#ffc663']
  const branch=(t:number)=>x+(1-t)*lean+Math.sin(t*12)*w*.03
  p.poly([x-bark,y,branch(0),crown,x+bark,y],dark[1])
  p.line(branch(0),crown,x,y,dark[0])
  p.line(x+sun*bark*.56,y,x+sun*bark*.55,y-h*.32,'#583248')
  let depth=h*.84, needles=0
  while(depth>2) {
    const t=depth/h
    const base=branch(t)
    const b=crown+t*h
    const size=w*(t+.01)**.78
    const h1=clamp(h*.033,2,7)
    for (const s of [-1,1]) {
      const shade=dark[round(r()*2.5)]
      const front=mid[round(r()*2.5)]
      const spread=size*(r()*.84+.52)
      const droop=spread*(.13+.43*r())
      const y0=b+(r()-.5)*h1*1.6
      const count=Math.ceil(spread/2)
      needles+=count
      for(let i=0;i<count;i++) {
        const u=i/count, a=base+u*spread*s,d=y0+Math.sin(u*2.12)*droop
        const depth=(.91+r())*h1*(1-u*.64)*(.44+.56*clamp(t*8))
        const lit=s===sun && r()<u*.34*bright
        p.line(a,d+1,a+s*3,d+r()*2,shade,2)
        p.line(a-s,d,a+depth*.75*s,d-depth,shade)
        p.line(a+s,d,a+depth*.72*s,d-depth+2,front)
        p.line(a+s*2,d-2,a+depth*.62*s,d-depth-1,front)
        p.dot(a+s*2,d-depth-1,lit?tip[round(r()*3)]:front)
        if(lit) p.h(a+s,d-depth,1+r()*2,'#905054')
        if(r()<.47) p.dot(a+s*2,d+3,shade)
      }
    }
    // A tall spruce can take more strokes than the entire motel doorway.
    if(needles>=100) { needles=0; yield }
    depth-=(.65+r()*1.1)*h1
  }
  p.line(branch(0),crown-6,branch(.04),crown+h*.055,dark[0])
  p.line(branch(0)+sun*2,crown+1,branch(0),crown+5,mid[1])
  p.dot(branch(0)+sun,crown-6,tip[0])
}

export function stones(p:Brush,x:number,y:number,rx:number,ry:number,warm=1) {
  const r=pitch(round(x*33+y*117))
  const a=x-rx, b=x+rx
  const left=x>395
  const dark=left?'#422442':'#39243e'
  const roof=warm>.5?'#965054':'#64405c'
  p.oval(x+2,y,rx*1.2,ry*.25,'#100c20a8')
  p.poly([a,y-ry*.3,a+rx*.6,y-ry,x+rx*.24,y-ry*.98,b,y-ry*.42,b-1,y+2,x,y+ry*.21,a-2,y],ink)
  p.poly([a+1,y-ry*.3,a+rx*.68,y-ry+1,x+rx*.24,y-ry*.98+1,b-1,y-ry*.42,b-2,y,x,y+ry*.14,a,y-1],dark)
  p.poly([a+1,y-.32*ry,x-rx*.4,y-ry,x+rx*.24,y-ry,b-1,y-ry*.42,x+rx*.54,y-ry*.49,x,y-ry*.69,a+rx*.63,y-ry*.46],roof)
  p.poly([x,y-ry*.69,x+rx*.69,y-ry*.52,x+rx*.51,y-.12*ry,x+rx*.41,y-.39*ry],'#613d53')
  p.poly([a+1,y-ry*.24,x-rx*.38,y-ry*.51,x-rx*.44,y-ry*.29,x-rx*.79,y-.12*ry],'#54364b')
  p.line(x-rx*.39,y-ry,x+rx*.25,y-ry,warm>.5?'#fe9e5f':'#b86a62')
  p.line(left?x-rx*.37:x+rx*.25,y-ry,left?a:b,y-.38*ry,warm>.5?'#e8834a':'#b0564e')
  for(let i=0;i<rx*.76;i++) {
    const u=r()-.5
    p.h(x+rx*u*1.3,y-ry*(.17+r()*.47),1+r()*2.4,r()>.81?'#915553':'#281b3459')
  }
}

export function rushes(p:Brush,x:number,y:number,h:number,w:number,seed:number, lit=1) {
  const r=pitch(seed)
  const shade=['#371b34','#29162f','#46283c','#191427','#3c283c']
  const near=['#644044','#803c42','#764543','#363040','#533038']
  const gold=['#e4893c','#faaf48','#cc7730','#ae5640']
  for(let i=0;i<3;i++) p.oval(x+(r()-.5)*w,y,w*r()*.45,2+r()*4,'#191125')
  for(let i=0;i<w*.7;i++) {
    const u=r()-.5
    const a=x+u*w,b=y-r()*4
    const height=clamp((.6-Math.abs(u))*1.8+.24)*h*(.25+r()*.8)
    const bend=(r()-.48+u*.5)*height*.7
    const end=a+bend, top=b-height
    const col=i<w*.44?shade[round(r()*4)]:near[round(r()*4)]
    const rim=gold[round(r()*3)]
    p.path([a,b,a+bend*.28,b-height*.56,end,top],col)
    p.line(a-1,b,a+bend*.4,b-height*.34,shade[round(r()*4)])
    if(r()<lit*.6) p.line(end,top,end-bend*.19,top+height*.14,rim)
    if(r()<.12 && height>8) {
      p.line(end,top,end+bend*.14,top-4,shade[1],2)
      p.line(end+1,top-1,end+1+bend*.14,top-5,rim)
      p.dot(end+1+bend*.14,top-6,'#ffce68')
    }
  }
}

/** Only the long stems stand above shelter. Each gust reaches the west
 * side of a clump first, then the stems spring back at different rates. */
export function seedheads(p:Brush,s:Room,x:number,y:number,height:number) {
  const r=pitch(x*8719+y)
  const t=s.reduced?0:s.t
  const breeze=s.reduced?.18:s.wind
  p.c.globalAlpha=1-s.night*.32
  for(let i=0;i<5;i++) {
    const root=x+(r()-.5)*14
    const h=height*(.68+.32*r())
    const phase=t*1.7-root*.016
    const gust=breeze*(.13+.12*Math.sin(phase)+.06*Math.sin(phase*1.8+r()))
    const bow=h*((r()-.5)*.36+gust)
    const a=root+bow,b=y-h+Math.abs(bow)*.32
    p.path([root,y,root+bow*.26,y-h*.48,a,b],'#915449')
    p.line(a,b,a+bow*.36,b-5,'#2a1632',2)
    p.line(a,b-1,a+bow*.36,b-6,'#e59945')
    p.dot(a+bow*.36,b-7,'#ffdc7a')
  }
  p.c.globalAlpha=1
}

export function lupine(p:Brush,x:number,y:number,h:number,w:number,seed:number) {
  const r=pitch(seed)
  const color=['#ffd469','#ffae48','#ffa66d','#bd7bd6','#ed9cd0','#f7bc65']
  rushes(p,x,y,h*.6,w,seed+1)
  for(let i=0;i<w*.33;i++) {
    const u=r()-.5
    const foot=x+u*w
    const a=foot+u*w*.33+r()*4
    const top=y-h*(.2+r()*.87)
    const col=color[Math.floor(r()*color.length)]
    p.line(foot,y-2,a,top+1,'#927047')
    p.h(foot,y-h*.15,4,'#80613f')
    if(r()>.59 && h>12) {
      for(let k=0;k<4;k++) {
        p.h(a-1+k%2,top+k*2,2+k*.5,col)
        p.dot(a+1+k%2,top+k*2+1,'#7a3450')
      }
    } else {
      p.oval(a,top,2,1,col)
      p.dot(a,top-1,'#fff0bd')
      p.dot(a,top,'#af3e46')
    }
  }
}
