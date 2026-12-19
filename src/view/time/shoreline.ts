import type { Ctx } from '../../art/types'
import { clamp, dice, mix, seedOf, TAU, type Moment } from './model'
import { dot, halo, light, line } from './paint'

export const stride=397
export type Shore={x:number,y:number,r:number,slope:number,kind:number,seed:number}

/**
 * One larger turn in every six spans, separated by at least two quiet
 * spans. The smaller shapes respond to the patch of water they belong to.
 * No generated place is a part of the player's finite recording.
 */
export function scene(seed:number,n:number,cosmic:boolean) {
  const group=Math.floor(n/6), slot=n-group*6
  const key=seed+(cosmic?8743:301)
  const bend=dice(seedOf(key+713,group))
  const center=1+Math.floor(4*bend())
  const id=seedOf(key,n)
  const rng=dice(id)
  let kind:number
  if(slot===center) {
    // Choose the intervening landmark from what neither neighbor is.
    // The result is local, so a long jump or a westbound visit needs no
    // history of which way the player entered the bend.
    const before=Math.floor(group/2)
    const a=seedOf(key+177,before)%3, b=seedOf(key+177,before+1)%3
    const middle=[0,1,2].filter(i=>i!==a&&i!==b)
    kind=3+(group%2===0 ? a : middle[Math.floor(bend()*middle.length)])
  } else kind=Math.floor(rng()*(cosmic?2:3))
  const small=kind<3
  if(small && rng()>.19+.58*bend())return
  return {
    kind,seed:id,
    offset:65+rng()*(stride-130),
    r:small ? 24+57*rng() : 61+42*rng(),
    slope:rng()*2-1,
    opacity:small ? .53+.36*rng() : .81+.16*rng(),
  }
}

function glints(c:Ctx,o:Shore,shade:string) {
  const a=c.globalAlpha
  const rng=dice(o.seed+61)
  for(let i=0;i<148;i++) {
    const u=rng()+rng()-1
    const y=rng()**1.5
    const x=o.x+u*o.r
    c.globalAlpha=a*(1-y)*(.12+.64*rng())
    dot(c,x,o.y+3+32*y,i%6 ? shade : '#ffe497',2+Math.floor(rng()*6))
  }
  c.globalAlpha=a
}

/** Lily pads are only a few pixels thick at the waterline. A familiar
 * cream flower is folded into one of the dark, notched leaves. */
function lilies(c:Ctx,s:Moment,o:Shore) {
  const rng=dice(o.seed)
  const phase=s.reduced ? 0 : s.t
  const a=c.globalAlpha
  glints(c,o,'#558ea0')
  halo(c,o.x,o.y-2,o.r,19,'#3e989c',.31*s.glow)
  for(let i=0;i<32;i++) {
    const u=rng()*2-1
    const x=o.x+u*o.r
    const w=3+Math.floor((.41+i/33)*(5+6*rng()))
    const float=s.reduced ? 0 : .64*Math.sin(phase*.6+u*5)
    const y=o.y+(i-18)*.69+float+o.slope*(1-u*u)*11
    const tone=i%5===0 ? '#416773' : i%2 ? '#283355' : '#27445a'
    const leaf=i%2 ? '#74918d' : '#83a489'
    const top=1+Math.floor(w*.19)
    dot(c,x-w,y+1,'#0b0e22',w*2,top+1)
    dot(c,x-w,y-top+1,tone,w*2,top+1)
    dot(c,x-w*.7,y-top,leaf,Math.floor(w*1.47))
    dot(c,x-w+1,y,'#847285',Math.floor(w*.54))
    dot(c,x+w*.48,y,'#181633',Math.ceil(w*.52))
    if(i%8===2) {
      dot(c,x-4,y-3,'#7b4463',9,2)
      for(const j of [-1,1]) {
        line(c,x+j,y-3,x+j*4,y-6,'#d37084',2,2)
        line(c,x,y-2,x+j*2,y-8,'#ffb189',2)
      }
      dot(c,x-1,y-6,'#ffe9bd',3,4)
      light(c,x,y-7,.56+.33*s.sustain,s.glow,'#ff924e')
    }
  }
  for(let i=0;i<23;i++) {
    const angle=phase*(.13+rng()*.29)+rng()*TAU
    const x=o.x+(rng()+rng()-1)*o.r+8*Math.cos(angle)
    const y=o.y-7-41*rng()+5*Math.sin(angle*1.43)
    c.globalAlpha=a*(.22+.73*Math.sin(angle)**2)
    light(c,x,y,.42+.34*rng(),s.glow,'#eeb33c','#fff296')
  }
  c.globalAlpha=a
}

function willow(c:Ctx,s:Moment,o:Shore) {
  const a=c.globalAlpha
  const rng=dice(o.seed)
  const r=o.r
  const dir=o.slope>0 ? 1 : -1
  const base=o.y+3
  const x=o.x-dir*r*.21
  const clock=s.reduced?0:s.t*.56
  halo(c,x,base-r*.62,r,r*.67,'#be675a',s.glow*.24)
  glints(c,o,'#c9896d')
  for(let i=0;i<47;i++) {
    const u=(i-23)/23
    const hh=Math.round((1-u*u)*(6+5*rng()))+1
    const px=x+u*r*.71
    dot(c,px,base-hh,'#0e1027',4,hh)
    if(rng()>.36)dot(c,px,base-hh,'#78465b',4)
  }
  const trunk=(u:number)=>({
    x:x+dir*r*(u*.31-.17*Math.sin(Math.PI*u)),
    y:base-r*.82*u,
  })
  for(let k=0;k<55;k++) {
    const u=k/55
    const A=trunk(u),B=trunk((k+1)/55)
    const w=1+Math.round(7*(1-u))
    line(c,A.x,A.y,B.x,B.y,'#140f25',w+2,2)
    line(c,A.x+1,A.y,B.x+1,B.y,'#442239',w,2)
    if(k%11<8)dot(c,A.x,A.y,'#b65d42',1,2)
  }
  for(let j=0;j<8;j++) {
    const sign=j%2 ? 1 : -1
    const root=trunk(.34+.076*j)
    const reach=(.82-j*.066)*r*(.84+.28*rng())
    const tip={x:x+dir*r*.21+reach*sign,y:base-r*(.43+.053*j+rng()*.11)}
    const branch=(u:number)=>({
      x:mix(root.x+3,tip.x,u**1.37),
      y:mix(root.y,tip.y,u)-r*.147*Math.sin(Math.PI*u),
    })
    for(let k=0;k<37;k++) {
      const u=k/37
      const A=branch(u),B=branch((k+1)/37)
      line(c,A.x,A.y,B.x,B.y,'#171328',1+Math.floor(3*(1-u)),3)
      if(k%7<5)line(c,A.x,A.y,B.x,B.y,'#8c4950')
      if(u<.39 || k%4!==1)continue
      const h=(.11+rng()*.41)*Math.max(13,base-A.y)
      const sway=s.reduced ? 0 : Math.sin(clock+A.x*.041)
      for(let p=0;p<19;p++) {
        const dx=(rng()+rng()-1)*12
        const dy=(rng()+rng()-1)*7
        const bright=dy< -1 && rng()>.46
        dot(c,A.x+dx,A.y+dy,'#20142b',3,4)
        dot(c,A.x+dx,A.y+dy,bright?'#995040':'#562631',2,2)
        if(bright)dot(c,A.x+dx+1,A.y+dy-1,'#f79c51')
      }
      for(let p=0;p<h;p+=2) {
        const v=p/h
        const X=A.x+v*(4*sway+dir*3)
        const Y=A.y+p
        if(rng()>.9)continue
        const hot=rng()>.67
        dot(c,X,Y,'#261838',2,3)
        dot(c,X+1,Y,hot?'#9c5141':'#5b2b39',2)
        if(hot)dot(c,X+2,Y-1,'#f69c4c')
        if(p>h-3 && rng()>.8)light(c,X,Y,.54,s.glow,'#ff8d53')
      }
    }
  }
  c.globalAlpha=a
}

/** A shingle bar. The dark spaces between copper facets are as important
 * as their one-pixel highlights. No one is casting another stone here. */
function shingle(c:Ctx,s:Moment,o:Shore) {
  const rng=dice(o.seed)
  const t=s.reduced ? 0 : s.t*.41
  glints(c,o,'#907890')
  for(let i=0;i<39;i++) {
    const u=rng()*2-1
    const x=o.x+u*o.r
    const y=o.y+7*Math.sin(u*6)-9+15*i/39
    const size=Math.floor(2+(1-u*u)*21*rng()**1.57)
    const h=Math.round(size*(.27+.38*rng()))
    const split=.3+rng()*.4
    const shade=i%3 ? '#773947' : '#57436b'
    const shine=i%3 ? '#ea8046' : '#b57268'
    for(let j=0;j<=size;j++) {
      const v=j/size
      const f=v<split ? v/split : (1-v)/(1-split)
      const lift=Math.round(h*(.19+.81*Math.sqrt(f*(2-f))))
      dot(c,x+j,y-lift,'#170e2a',1,lift)
      if(v<split)dot(c,x+j,y-lift,shade,1,Math.ceil(lift*.74))
      if(f>.4)dot(c,x+j,y-lift,shine)
    }
    if(i%4===0) {
      const pulse=.5+.5*Math.cos(t+u*8)
      light(c,x+size*split,y-h,.38+.41*pulse,s.glow,'#ffc065')
      dot(c,x,y+2,'#ffb765',Math.round(.72*size))
    }
  }
}

/** Two unequal, warm and cold suns. The fainter body moves on the
 * larger orbit. Fine dust, rather than a drawn circle, marks the plane. */
function pair(c:Ctx,s:Moment,o:Shore) {
  const rng=dice(o.seed)
  const t=s.reduced ? 0 : s.t*.091
  const a=c.globalAlpha
  const r=o.r
  const x=o.x,y=o.y-r*.42
  const phase=t+rng()*TAU
  const at=(angle:number,d:number)=>{
    const dx=r*Math.sin(angle)*d
    return {x:x+dx,y:y+Math.cos(angle)*r*.29*d+dx*o.slope*.18}
  }
  for(let j=0;j<2;j++) {
    const d=j===0 ? -.29 : .61
    const tint=j===0 ? '#ffb968' : '#74b9fa'
    const p=at(phase,d)
    const size=j===0 ? 1 : .74
    for(let i=0;i<148;i++) {
      const u=i/148
      const v=at(phase-u*5.6,d+(.5-rng())*.16)
      c.globalAlpha=a*(1-u)*(.09+.61*rng())
      dot(c,v.x,v.y+(rng()-.5)*5,tint)
    }
    c.globalAlpha=a
    halo(c,p.x,p.y,r*.54,r*.33,tint,.21*s.glow)
    halo(c,p.x,p.y,14*size,11*size,tint,.72*s.glow)
    light(c,p.x,p.y,1.2*size,s.glow,tint,'#fffbde')
    c.globalAlpha=a*.51
    for(let i=0;i<27;i++) {
      dot(c,p.x+(rng()+rng()-1)*14,o.y+rng()*22,tint,Math.ceil(6*rng()))
    }
    c.globalAlpha=a
  }
}

function lens(c:Ctx,s:Moment,o:Shore) {
  const rng=dice(o.seed)
  const r=o.r
  const a=c.globalAlpha
  const t=s.reduced ? 0 : s.t*.072
  const y=o.y-r*.36
  glints(c,o,'#7f93bb')
  halo(c,o.x,y,r*.61,r*.46,'#535ab3',.45*s.glow)
  halo(c,o.x,y,r*.26,r*.23,'#eea16e',.44*s.glow)
  halo(c,o.x,y,r*.14,r*.16,'#ffc16a',.51*s.glow)
  for(let k=-1;k<=1;k+=2) {
    for(let j=0;j<r;j++) {
      const u=j/r
      const f=1-u
      const x=o.x+k*j
      const Y=y+k*j*o.slope*.33+Math.sin(u*5)*2
      for(let i=0;i<6;i++) {
        const v=rng()+rng()-1
        const dy=v*(4+f*f*r*.25)
        const col=dy<0 ? '#ffd1a3' : '#c5c4f3'
        const lift=Math.sin(t+u*5+v*3)
        c.globalAlpha=a*f*(.14+.51*rng()+.12*lift)
        dot(c,x,Y+dy,col)
      }
      c.globalAlpha=a*(.11+.38*f)
      dot(c,x,Y+1,'#231629',2,1+Math.floor(4*f))
      dot(c,x,Y-1,'#ffd6a5')
    }
  }
  c.globalAlpha=a
  light(c,o.x,y-4,.7,s.glow,'#ffe3bf')
}

function group(c:Ctx,s:Moment,o:Shore) {
  const rng=dice(o.seed)
  const t=s.reduced ? 0 : s.t*.043
  const a=c.globalAlpha
  const n=4+Math.floor(4*rng())
  for(let i=0;i<n;i++) {
    const u=(i+.44*rng())/n
    const x=o.x+o.r*(2*u-1)
    const y=o.y-o.r*(.21+.45*Math.sin(u*Math.PI))+(rng()-.5)*18
    const radius=3+rng()**1.52*18
    const phase=rng()*TAU+t
    const shade=i%3===0 ? '#f6b27a' : '#aec5ff'
    const tilt=rng()-.5
    const thick=.18+.72*rng()
    halo(c,x,y,radius*1.7,radius,shade,.22*s.glow)
    for(let j=0;j<radius*11;j++) {
      const orbit=rng()
      const r=radius*orbit
      const angle=phase+Math.log(.12+orbit)*2.7+Math.PI*(j%2)+rng()*.56
      const dx=Math.cos(angle)*r
      const dy=Math.sin(angle)*r*thick+dx*tilt
      c.globalAlpha=a*(.17+.51*rng())*(1-.38*orbit)
      dot(c,x+dx,y+dy,shade)
    }
    c.globalAlpha=a
    light(c,x,y,clamp(.28+.03*radius),s.glow,shade)
    for(let j=0;j<7;j++) {
      c.globalAlpha=a*.41
      dot(c,x+mix(-9,9,rng()),o.y+rng()*20,shade,Math.ceil(5*rng()))
    }
    c.globalAlpha=a
  }
}

export function landmark(c:Ctx,s:Moment,o:Shore) {
  const variants=s.mode==='wide' ? [pair,lens,group] : [lilies,willow,shingle]
  variants[o.kind-3](c,s,o)
}
