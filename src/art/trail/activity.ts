import type { Ctx, Walk } from '../types'
import type { Motif } from './brush'
import { mix } from './brush'
import { clamp, smooth } from './route'

const halos = new Map<number,HTMLCanvasElement>()
export function glow(c: Ctx, x:number,y:number,r:number,amount:number, color=0xff8727) {
  if (amount < .006 || r <= 0) return
  const radius=Math.round(r), key=color*128+radius
  let source=halos.get(key)
  if(!source) {
    source=document.createElement('canvas')
    source.width=source.height=radius*2
    const g=source.getContext('2d')!
    const ramp=g.createRadialGradient(radius,radius,0,radius,radius,radius)
    const rgb=(a:number)=>'rgba('+(color>>16&255)+','+(color>>8&255)+','+(color&255)+','+a+')'
    ramp.addColorStop(0,rgb(.94))
    ramp.addColorStop(.18,rgb(.77))
    ramp.addColorStop(.48,rgb(.32))
    ramp.addColorStop(1,rgb(0))
    g.fillStyle=ramp;g.fillRect(0,0,radius*2,radius*2)
    halos.set(key,source)
  }
  const alpha=c.globalAlpha
  c.globalAlpha=alpha*clamp(amount)
  c.drawImage(source,x-radius,y-radius)
  c.globalAlpha=alpha
}
let lanternCast: HTMLCanvasElement | undefined
function pool(c: Ctx,x:number,y:number,strength:number) {
  if(!lanternCast) {
    lanternCast=document.createElement('canvas')
    lanternCast.width=128;lanternCast.height=42
    const brush=lanternCast.getContext('2d')!
    brush.scale(1,.328125)
    const ray=brush.createRadialGradient(64,64,0,64,64,64)
    ray.addColorStop(0,'#ffad42cc')
    ray.addColorStop(.28,'#ff8521a1')
    ray.addColorStop(.68,'#ff702448')
    ray.addColorStop(1,'#ff662100')
    brush.fillStyle=ray;brush.fillRect(0,0,128,128)
    brush.setTransform(1,0,0,1,0,0)
    for(let i=0;i<88;i++) {
      const u=64+Math.round(40*Math.sin(i*7.59)*Math.cos(i*.45))
      const v=18+Math.round(12*Math.sin(i*1.44)*Math.sin(i*3.22))
      brush.fillStyle=i%3?'#ffad4228':'#ffd67880'
      brush.fillRect(u,v,1+i%5,1)
    }
  }
  c.globalAlpha*=strength
  c.drawImage(lanternCast,x-64,y-19)
}

function css(rgb:number): string {
  return '#'+(rgb&0xffffff).toString(16).padStart(6,'0')
}

/** Gusts reach objects left to right. The amplitudes live in the art,
 * while the timing follows the same scene clock as the figure and sky. */
export function details(c: Ctx, s: Walk, list: Motif[], offset:number) {
  const a=c.globalAlpha
  const t=s.t
  const activity=(s.reduced?.12:1)*(.22+s.wind*.78)
  const feet=s.walker===undefined?320:s.walker-s.camera
  for(let i=0;i<list.length;i++) {
    const {kind, x, y, color, size, phase}=list[i]
    const px=offset+x
    if(px < -84 || px > 724) continue
    const cycle=t*2.11-(x+offset+s.camera)%11309*.015 + phase
    const swell=activity*(.4+.5*Math.sin(cycle)+.17*Math.cos(1.61*cycle))
    // Let each window catch the pedal as she draws level with it. Use
    // the projected distance so the nearer branches respond at her feet too.
    const held=s.sustain>.001?s.sustain*smooth((325-Math.abs(px-feet))/245):0
    c.globalAlpha=a
    if(kind==='pool') {
      pool(c,px,y,(.4+.42*s.night+.32*held)*(.24+.76*s.glow))
      continue
    }
    if(kind==='light') {
      const breath=s.reduced ? 1 : .965+.025*Math.sin(t*4+phase)+.012*Math.cos(t*7.59+phase)
      const amount=(.41+.35*s.night)*(.16+.84*s.glow)
      const blue=color===0x80ccff
      glow(c,px,y,size*1.52,amount*breath,blue?0x488bfc:0xff7517)
      glow(c,px,y,size*.6,.52*amount,blue?0xb3eeff:0xffcd63)
      if(held){
        glow(c,px,y,Math.min(64,size*2.25),held*.42*s.glow,blue?0x779bff:0xff802f)
        glow(c,px,y,size*.78,held*(.23+.31*s.glow),blue?0xc2f3ff:0xffdf8f)
      }
      continue
    }
    if(kind==='insect') {
      const h=s.reduced ? 2 : size
      const u=px+Math.round(h*(Math.sin(t*.65+phase)+.51*Math.sin(t*1.81+phase*2)))
      const v=y+Math.round(h*.68*Math.cos(t*.8+phase*3)+h*.19*Math.sin(t*2.35+phase))
      const pulse = .5+.5*Math.sin(t*(s.reduced?.66:1.2)+phase*4)
      const intensity=clamp(.9*s.sustain+pulse*pulse-.21)
      if(intensity<.03) continue
      glow(c,u,v,5+s.sustain*4,s.glow*intensity*.64,0xffac2f)
      c.globalAlpha=a*intensity
      c.fillStyle='#fff5a2';c.fillRect(u,v,1+(s.sustain>.45?1:0),1)
      if(s.sustain>.25&&!s.reduced) {
        c.globalAlpha=a*intensity*.5
        c.fillStyle='#ffb840'
        for(let j=1;j<8;j++) {
          const at=t-j*.075
          c.fillRect(px+Math.round(h*(Math.sin(at*.65+phase)+.51*Math.sin(at*1.81+phase*2))),
            y+Math.round(h*.68*Math.cos(at*.8+phase*3)+h*.19*Math.sin(at*2.35+phase)),1,1)
          c.globalAlpha*=.74
        }
      }
      continue
    }
    if(kind==='rill'||kind==='eddy') {
      const u=px+Math.round((s.reduced?0:2)*Math.sin(t*.85+phase*3))
      const pulse=.5+.5*Math.sin(t*.97+phase*5)
      c.globalAlpha=a*(.19+pulse*.44+s.sustain*.29)
      c.fillStyle=css(color||0xefb799)
      const w=Math.ceil(size*(.5+pulse*.35+s.sustain*.3))
      c.fillRect(u,y,w,1)
      c.globalAlpha*=.6;c.fillRect(u-2,y+2,Math.max(1,w-3),1)
      if(kind==='eddy' && !s.reduced) {
        const d=(t*.55+phase)%1
        c.globalAlpha=a*.52*Math.sin(d*Math.PI)
        c.fillStyle='#e9b5aa'
        c.fillRect(u-3+Math.round(d*6),y+Math.round(d*11),4,1)
        c.fillRect(u+1+Math.round(d*6),y+Math.round(d*11)+2,3,1)
      }
      continue
    }
    if(kind==='needle'||kind==='leaf') {
      const u=px+Math.round(swell*size)
      const v=y+Math.round(.6*swell)
      c.globalAlpha=a*(.47+.33*swell)*(1-.35*s.night)
      c.fillStyle=css(color)
      c.fillRect(u,v,2,1); c.fillRect(u+1,v+1,1,2)
      if(held){
        // Pick out the sunward edge already painted on this twig.
        const shine=s.reduced?.68:.56+.36*Math.sin(cycle*.38)
        c.globalAlpha=a*held*shine
        glow(c,u,v,6,.48*s.glow,0xff9a37)
        c.fillStyle=kind==='leaf'?'#ffcf6d':'#ffc289'
        c.fillRect(u,v,kind==='leaf'?3:2,1)
        c.fillRect(u+1,v+1,1,1)
      }
      continue
    }
    if(kind==='wisp') {
      if(s.reduced) continue
      const phaseTime=(t/14.7+phase)%1
      if(phaseTime>.62) continue
      const d=phaseTime/.62, h=1-d
      const u=px+Math.round(66*d+11*Math.sin(d*22))
      const v=y+Math.round((268-y)*d+6*Math.cos(d*19))
      c.globalAlpha=a*Math.min(1,10*d,21*h)
      c.fillStyle='#f59942'
      c.fillRect(u,v,Math.floor(2+Math.cos(d*66)),1)
      c.fillStyle='#ffda73';c.fillRect(u+1,v-1,1,1)
      continue
    }
    if(kind==='weed'||kind==='flower') {
      const extent=Math.round(size*(.12+.31*swell))
      const base=kind==='flower'? '#73533e' : '#663847'
      c.globalAlpha=a*(1-.34*s.night)
      c.fillStyle=base
      for(let j=0;j<size;j+=2) c.fillRect(px+Math.round(extent*(j/size)**2),y-j,1,2)
      c.fillStyle=css(color)
      c.fillRect(px+extent,y-size,2,2)
      if(kind==='flower') {
        c.fillStyle='#ffdc99';c.fillRect(px+extent+1,y-size-1,1,1)
      }
      continue
    }
    if(kind==='smoke') {
      for(let j=0;j<18;j++) {
        const q=(j/18+(s.reduced?0:t/11)+phase)%1
        const u=px+Math.round(size*(1.2*q+.4*Math.sin(q*8+phase+t*.47)*q+1.7*swell*q*q))
        const v=y-Math.round(q*size*3.8)
        const w=Math.round(2+q*size)
        c.globalAlpha=a*(.3-.3*q)
        c.fillStyle=s.night>.5?'#a57590':'#d48981'
        c.fillRect(u-Math.round(w*.5),v,w,5)
        c.fillRect(u+2,v-2,Math.round(w*.68),3)
        if(held){
          c.globalAlpha=a*held*.28*(1-q)
          c.fillStyle='#ffbc83'
          c.fillRect(u-Math.floor(w*.4),v,Math.ceil(w*.6),2)
        }
      }
      continue
    }
    if(kind==='laundry') {
      // A tea towel tied over the line.
      for(let j=0;j<size;j++) {
        const dx=Math.round((j/size)*4*swell)
        c.fillStyle=css(j===size-3 ? 0xffd9a5:color)
        c.fillRect(px+dx,y+j,10,1)
        c.fillStyle=css(mix(color,0x2f1935,.55))
        c.fillRect(px+dx,y+j,2,1)
        c.fillRect(px+dx+7,y+j,1,1)
      }
      c.fillStyle='#ffbd71';c.fillRect(px+3,y-1,2,3)
      continue
    }
    if(kind==='ribbon') {
      const fall=7-6*swell
      c.globalAlpha=a*(1-.37*s.night)
      for(let j=0;j<size;j++) {
        const d=j/size, v=y+Math.round(fall*d+1.8*Math.sin(cycle*2-d*5)*d)
        c.fillStyle=css(color); c.fillRect(px+j,v,1,3)
        c.fillStyle='#ff8a48'; c.fillRect(px+j,v,1,1)
      }
      continue
    }
    if(kind==='sock') {
      const droop=(1-.57*s.wind)*.5
      for(let j=0;j<size;j++) {
        const d=j/size
        const v=y+Math.round(j*droop+d*4*swell+activity*Math.sin(cycle*2-d*7)*d*4)
        const h=6-Math.round(d*3)
        c.fillStyle='#352036';c.fillRect(px+j,v-h-1,1,2*h+2)
        c.fillStyle=Math.floor(d*5)%2 ? '#ffd391' : '#d24129'
        c.fillRect(px+j,v-h,1,2*h-1)
        c.fillStyle='#ffe5ab'; c.fillRect(px+j,v-h,1,1)
      }
      continue
    }
    if(kind==='bell') {
      const u=px+Math.round(swell*3)
      c.fillStyle='#e3a34b'; c.fillRect(u-2,y+2,5,5); c.fillRect(u-3,y+6,7,1)
      c.fillStyle='#fff396'; c.fillRect(u+2,y+3,1,2)
      c.fillStyle='#c57b5a'; c.fillRect(u,y+7,2,1)
    }
  }
  c.globalAlpha=a
}
