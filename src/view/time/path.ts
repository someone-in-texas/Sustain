import type { Ctx } from '../../art/types'
import { clamp, dice, mix, seedOf, smooth, TAU, terrain, windowAt, type Moment, type Point, type Stage } from './model'
import { dot, filament, halo, layer, light, line, wash } from './paint'
import { landmark, scene, stride, type Shore } from './shoreline'

/** A bearing, not another memory. The years occur once, at signed zero. */
function away(x: number) {
  return smooth(-40,188,Math.abs(x-320)-320)
}

export function pathY(s:Moment,p:Stage,x:number,wide:number) {
  const world=x+p.pan
  const local=p.plane(x,327)
  const remote=wide===1 ? 0 : mix(249,285,terrain(s.seed+391,world,324)) + (terrain(s.seed+33,world,121)-.5)*10
  const ocean=wide===0 ? 0 : mix(300,326,terrain(s.seed+583,world,516)) + (terrain(s.seed+947,world,139)-.5)*8
  return mix(local,mix(remote,ocean,wide),Math.max(wide,away(world)))
}

/** Irregular signed sweeps seen behind the walk. Unlike the foreground
 * rail, they do not depend on how long someone lingered in the valley. */
export function streamers(c:Ctx,s:Moment,p:Stage,wide:number) {
  const amt=Math.max(smooth(62,540,Math.abs(p.pan)),wide)
  if(amt<.001) return
  const time=s.reduced ? 0 : s.t
  const alpha=c.globalAlpha
  const span=380
  const d=s.reduced ? 0 : p.pan*.33
  const cell=windowAt(d,span)
  for(let i=-1;i<=3;i++) {
    const n=cell.first+i
    const random=dice(seedOf(s.seed+701,n))
    const x=i*span-cell.offset+random()*210
    if(x < -315 || x>945) continue
    if(random()>.88) continue
    const y=60+random()*117
    const hue=Math.floor(random()*3)
    const color=['#83d3e9','#df80af','#f5ac7b'][hue]
    const arc=.7+random()*1.7
    const h=42+random()*75
    const dx=(random()-.5)*113
    const phase=random()*TAU+time*.021
    const shine=(.21+random()*.34)*amt
    const length=135+random()*166
    halo(c,x,y,length,h,color,shine*.12*s.glow)
    for(let j=0;j<length;j+=2) {
      const u=j/length
      const dist=4*u*(1-u)
      const X=x-length*.5+j
      const Y=y+dx*(u-.5)+Math.sin(phase+arc*u)*35-Math.sin(Math.PI*u)*h*.37
      const high=dist*(h*(.35+.33*Math.cos(u*arc*8+phase)) + random()*9)
      c.globalAlpha=alpha*shine*.13*dist
      dot(c,X,Y-high,color,2,Math.round(high+1))
      c.globalAlpha=alpha*shine*(.32+.23*random())*dist
      dot(c,X,Y,color,2)
      if(random()<.33) dot(c,X+random()*5,Y-high*random(),color)
    }
    c.globalAlpha=alpha
  }
}

let pool: Ctx | undefined

/** Sample the actual sky across a distant waterline, in thin bands of
 * increasing width. The scale of ripples grows gently towards the viewer.
 * There is no second sky texture. A moving light leaves the same bearing
 * on both sides of the waterline. */
export function reflection(c:Ctx,s:Moment,p:Stage,wide:number) {
  const range=smooth(48,518,Math.abs(p.pan))
  const amount=Math.max(range,wide)
  if (!amount) return
  const b=pool??=layer(640,180)
  const t=s.reduced ? 0 : s.t
  const low=Math.round(mix(216,291,wide))
  const span=144
  b.clearRect(0,0,640,180)
  b.save()
  b.translate(0,-180)
  wash(b,0,low-13,640,373-low,['#11112c00','#100d29b8','#0a0d28e4','#11112cfa','#090b25'])
  b.save()
  b.scale(1,-1)
  for(let y=low; y<360;) {
    const k=(y-low)/(360-low)
    const height=k<.5 ? 1 : 2
    const root=(y-low)*(1.9+wide)
    const wave=Math.sin(.21*y+t*.41)+1.2*Math.cos(.131*y-.64*t)
    const shift=Math.round((wave+Math.sin(y*14.17)*.86)*(1+3*k))
    const source=Math.max(0,Math.round(low-root+wave*2))
    b.globalAlpha=smooth(0,.26,k)*(.37+.07*wave)*(.89-.45*k)
    b.drawImage(c.canvas,0,source,640,Math.ceil((1.6+wide)*height),shift,-y-height,640,height)
    y+=height
  }
  b.restore()
  const cell=windowAt(p.pan,span)
  for(let i=-1;i<=5;i++) {
    const n=cell.first+i
    const rand=dice(seedOf(s.seed+73,n))
    const x=i*span-cell.offset
    const f=terrain(s.seed+77,n,4.8)
    const color=f>.61 ? '#d9778a' : f>.33 ? '#7795df' : '#a981df'
    const base=pathY(s,p,x+72,wide)
    const width=37+rand()*87
    halo(b,x+72,base+5,width,22,color,.19*s.glow)
    for(let j=0;j<93;j++) {
      const u=rand(), v=rand()
      const X=x+u*span
      const wave=Math.sin(t*.78+u*31+v*15+n)
      const Y=mix(low+5,361,v) + 1.7*wave
      const bright=1-clamp(Math.abs(Y-base-9)/24)
      const ray=rand()
      b.globalAlpha=(.07+.33*ray**2+.16*bright)*(1+.34*wave)
      dot(b,X+2*wave,Y,j%5 ? color : '#ffa96d',1+Math.ceil(rand()*v*10))
      if(j%7===0) {
        dot(b,X+6,Y+3,'#b4bffc',2)
        dot(b,X-5,Y-2,'#c6817c',3)
      }
    }
    b.globalAlpha=1
  }
  b.restore()
  c.save()
  c.globalAlpha*=amount
  c.drawImage(b.canvas,0,180)
  c.restore()
}

function encounter(c:Ctx,s:Moment,o:Shore,alpha:number) {
  const t=s.reduced ? 0 : s.t
  const rng=dice(o.seed)
  const col=(s.mode==='wide'?['#ca91f7','#96cbff']:['#e6a568','#e7a0a3','#78c6c9'])[o.kind]
  const g=s.glow*(.64+.36*s.sustain)
  c.save()
  c.globalAlpha*=alpha
  const root=c.globalAlpha
  if (o.kind>=3)landmark(c,s,o)
  else if (o.kind===0) {
    // An incoming tide of starlight. A few white seeds bend in the breeze.
    const a=.15*o.slope
    halo(c,o.x,o.y-12,o.r,27,col,g*.27)
    for(let i=0;i<197;i++) {
      const u=(i+1)/198
      const x=o.x+(2*u-1)*o.r
      const y=o.y-o.r*.31+Math.sin(u*TAU*1.43+a+t*.13)*7+Math.sin(u*Math.PI)*6
      const intensity=Math.sin(Math.PI*u)
      c.globalAlpha=root*(.3+.47*rng())*intensity
      dot(c,x,y-o.r*(rng()**4),col)
      dot(c,x,y,col,2)
      dot(c,x,o.y+(o.y-y)*.71+rng()*4,'#f4ba79',1+Math.floor(4*rng()))
      if(i%21===3) light(c,x,y,.52+.35*rng(),g,col)
    }
  } else if(o.kind===1) {
    // Tiny elliptical dust eddy with a long, cold reflection.
    const phase=t*.03+rng()*TAU
    const y=o.y-o.r*.48
    halo(c,o.x,y,o.r,o.r*.38,col,g*.32)
    halo(c,o.x,y,o.r*.45,o.r*.16,'#ff9565',g*.63)
    halo(c,o.x,o.y+4,o.r*.26,23,col,.31*g)
    for(let i=0;i<587;i++) {
      const radius=rng()**1.8
      const a=phase+Math.log(.095+radius)*3.71+Math.PI*(i%2)+rng()*.39
      const u=radius*o.r*Math.cos(a)
      const v=radius*o.r*Math.sin(a)*.37 + u*o.slope*.24 + (rng()-.5)*o.r*.084
      c.globalAlpha=root*(.26+.64*rng())*(1-.41*radius)
      dot(c,o.x+u,y+v,i%7 ? col:'#ffe3ac')
      if(i%41===0) light(c,o.x+u,y+v,.4+.48*rng(),g,col)
      if(i%11===0) dot(c,o.x+u+rng()*6,o.y+(o.y-y-v)*.47,col,1+Math.floor(rng()*6))
    }
  } else {
    // Little dark shoals with copper-white reeds against the last light.
    const h=34+o.r*.56
    const y=o.y-4
    halo(c,o.x,y-14,o.r,h*.83,col,g*.21)
    for(let j=0;j<79;j++) {
      const f=j/39-1
      const x=o.x+f*o.r
      const k=1-f*f
      const v=Math.max(1,Math.floor(k*(3+5*rng())))
      c.globalAlpha=root*.9
      dot(c,x,y-v,'#0a0a21',4,v+2)
      if(j%3===1) dot(c,x,y-v,j%2 ? '#cc7068':'#975c8b',2)
      c.globalAlpha*=.4
      dot(c,x+4,y+5+k*rng()*7,col,1+Math.floor(rng()*5))
    }
    const count=36+Math.floor(rng()*27)
    for(let j=0;j<count;j++) {
      const f=rng()*2-1
      const X=o.x+f*o.r
      const Y=y+2*Math.sin(8*f)-4
      const height=h*Math.pow(1-Math.abs(f),1.65)*(.28+rng()*.74)
      const dx=height*(.23*o.slope + .065*Math.sin(t*.59+f*5))
      c.globalAlpha=root*(.41+rng()*.54)
      line(c,X,Y,X+dx,Y-height,'#12102c',2,1)
      line(c,X,Y,X+dx,Y-height,j%4===0 ? col:'#835a81')
      line(c,X+dx*.61,Y-height*.61,X+dx-3,Y-height*.84,'#663e68',2)
      dot(c,X+dx,Y-height,col,1,3)
      if (j%5===0) light(c,X+dx,Y-height,.45+.45*rng(),g,col)
      c.globalAlpha*=.38
      line(c,X,Y+7,X+dx*.56,Y+height*.61,col)
    }
  }
  c.restore()
}

/** The rail gradually scatters into a chain of warm reflections. The
 * pressure wave left by a step runs along the same curved path and falls
 * quiet immediately at rest. */
export function causeway(c:Ctx,s:Moment,p:Stage,wide:number) {
  const open=Math.max(wide,smooth(.39,.94,p.open),smooth(0,81,Math.abs(p.pan)))
  if (open<=0) return
  const t=s.reduced?0:s.t
  const cell=windowAt(p.pan,stride)
  const alpha=c.globalAlpha
  c.save()
  for(let i=-1;i<=2;i++) {
    const n=cell.first+i
    const place=scene(s.seed,n,s.mode==='wide')
    if(!place)continue
    const x=i*stride-cell.offset+place.offset
    if (x< -153 || x>793) continue
    const clear=away(x+p.pan)
    if(clear<=.05)continue
    encounter(c,s,{...place,x,y:pathY(s,p,x,wide)},clear*place.opacity*(1-.19*wide))
  }
  const rail:Point[]=[], shadow:Point[]=[]
  for(let x=-2; x<=642; x+=2) {
    const y=pathY(s,p,x,wide)
    const d=x+p.pan
    const amount=Math.max(wide,away(d))
    const phase=d*.022+t*.25
    rail.push({x,y:y+Math.sin(phase)*2.6*amount})
    shadow.push({x,y:y+6+amount*(Math.cos(phase*.5)*6+Math.sin(phase*1.14)*3)})
  }
  const fade=Math.max(wide,smooth(22,460,Math.abs(p.pan)))
  filament(c,rail,'#ffd692','#e66f45',open*(.32+.31*fade),s.glow*.53)
  filament(c,shadow,'#ffc187','#c73f4f',open*(.16+.11*fade),s.glow*.39)
  const align=windowAt(p.pan,63)
  for(let i=-1;i<=11;i++) {
    const n=align.first+i
    const x=i*63-align.offset
    const seed=seedOf(s.seed+31,n)
    const rand=dice(seed)
    const pace=.26+.52*rand()
    const count=1+Math.floor(rand()*5)
    for(let j=0;j<count;j++) {
      const X=x+63*(j+.18+.64*rand())/count
      const out=Math.max(wide,away(X+p.pan))
      const y=pathY(s,p,X,wide)+out*2.6*Math.sin((X+p.pan)*.022+t*.25)
      const pulse=.5+.5*Math.sin(t*pace+rand()*TAU)
      const power=clamp((.36+.64*rand())*(.23+.72*out+.26*s.sustain)*open)
      const glimmer=rand()
      c.globalAlpha=alpha*power
      dot(c,X,y,glimmer>.48?'#ffefab':'#ffad56',1+Math.floor(rand()*3))
      if(glimmer>.48)light(c,X,y,.49+.46*pulse,s.glow)
      for(let k=0;k<11;k++) {
        const u=rand()
        const dx=(rand()+rand()-1)*23
        const wave=Math.sin(pace*t+dx+u*6)
        const hue=(k%3!==2 ? '#ffa057':'#ffdd8d')
        c.globalAlpha=alpha*power*out*(.21+rand()*.57)*(1-.53*u)*(.74+.26*wave)
        dot(c,X+dx,y+3+26*u*u+wave,hue,1+Math.floor(rand()*(6*u+3)))
        if(k%6===1)dot(c,X+dx,y-4-u*12+2*wave,'#ffe0ad')
      }
    }
  }
  c.globalAlpha=alpha
  if (Math.abs(p.pan)>3 || wide>.02) {
    const cursor=320
    const y=pathY(s,p,cursor,wide)
    const sign = Math.sign(s.travel)
    const pressure = s.reduced ? 0 : Math.min(1,Math.abs(s.travel)/40)
    const color=['#ff9631','#ffb859','#d8644e','#ffc16d','#55d6fd','#f083a4'][s.voice] || '#ffba60'
    const appear=Math.max(wide,smooth(3,63,Math.abs(p.pan)))
    c.globalAlpha=alpha*appear
    halo(c,cursor,y,42,21,color,.39*s.glow)
    light(c,cursor,y-3,1.13,s.glow,color)
    const wake=dice(6512)
    for(let j=0;j<31;j++) {
      const u=j/30
      const x=cursor-sign*pressure*37*u
      c.globalAlpha=alpha*appear*(1-u*.87)
      dot(c,x,y-3+Math.sin(p.pan*.084-6*u)*3*pressure,'#fff3bc',2)
      c.globalAlpha*=.59
      dot(c,x+(wake()-.5)*16,y+4+u*23+Math.sin(.74*t+u*31)*2,color,1+Math.floor(wake()*4))
    }
  }
  c.restore()
}
