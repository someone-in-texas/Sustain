import type { Ctx } from '../../art/types'
import type { Trace } from '../../game/memory'
import { drawRabbit } from '../../art/station'
import { toyAtHand } from '../../art/character'
import { porchCat } from '../../art/trail/neighbours'
import { trailY } from '../../art/trail/route'
import { collarBeat, nearby, watch } from '../../game/glance'
import { springFlight, walkingLight } from '../../game/timeline'
import { drawSpiral } from '../../art/valley'
import { kitchen } from './kitchen'
import { ages, attention, bounceTimes, clamp, dice, itinerary, keyX, keyTimes, mix, score, smooth, TAU, travelLength, waterLength, type Moment, type Point, type Stage } from './model'
import { echoTimes } from './figures'
import { dot, filament, halo, light } from './paint'

/** Compact paths, seen through the boards below each dated section. Every
 * mark starts afresh. In particular no line joins the two sides of a cut. */
export function inscriptions(c: Ctx,s: Moment,p: Stage) {
  const opacity = smooth(.23,.72,p.open)
  if (opacity===0 || p.anchorX < -120 || p.keys(0).x>760) return
  const alpha=c.globalAlpha
  for(const age of ages) {
    const ref = p.keys(age)
    if(ref.x < -108 || ref.x > 748) continue
    const level = opacity * mix(s.voice===age ? .91 : .68,.22,attention(s))
    const route=score(s.history,age)
    const X=(x:number) => 11*Math.asinh((x-152)/410)
    for (const {trace:m,start,end} of route) {
      c.globalAlpha = alpha*level
      const left=p.project(keyX+X(m.x),293,start)
      const right=p.project(keyX+X(m.endX),293,end)
      const length=Math.abs(right.x-left.x)
      if (m.kind==='rest') {
        const water=m.place==='lake'
        const shade=water?'#81e6f8':'#eeaa64'
        if(m.duration<.1) continue
        const n=Math.min(68,Math.ceil(length)+1)
        for(let i=0;i<=n;i++) {
          const u=i/n
          const yy=mix(left.y,right.y,u)
          const xx=mix(left.x,right.x,u)
          const amp=Math.min(water ? 5 : 2,Math.log1p(m.duration)) * Math.sin(Math.PI*u)
          dot(c,xx,yy+Math.sin(u*8)*amp,shade)
          if(water) dot(c,xx,yy+amp*.66,'#fab17f')
        }
      } else if (m.kind==='walk') {
        const n=clamp(Math.ceil(length*1.3),4,91)
        const dist=travelLength(Math.abs(m.endX-m.x))
        for(let i=0;i<=n;i++) {
          const u=i/n
          const back=m.face<0
          const xx=mix(left.x,right.x,u)
          const yy=mix(left.y,right.y,u)+Math.sin(Math.PI*u)*(back ? 1 : -1)*(3+.94*dist)
          dot(c,xx,yy,back?'#fe9663':'#ffd079')
          if(i%4===1) dot(c,xx,yy+(i%8===1?2:3),'#ffc978')
        }
      } else {
        const lightness=m.kind==='knock'||m.kind==='play'
        if(lightness) {
          dot(c,left.x,left.y-(m.key??3)*.8-1,'#fee39e',1,2)
          dot(c,left.x+1,left.y,'#f5a456')
        } else {
          dot(c,left.x,left.y,m.place==='lake'?'#bdfcff':'#ffbe7b')
        }
      }
    }
    // The count remains exact in the save. This is the folded length of the
    // entire walk, including sections too old for the short record window.
    const walked=travelLength(s.history.distances[age] || 0)
    if (walked>0) {
      const w=Math.min(63,17+walked*8)*p.open
      const count=Math.min(116,Math.max(16,Math.round(2*w)))
      const folds=1.2+.47*walked
      c.globalAlpha=alpha*level*.89
      for (let j=0;j<=count;j++) {
        const u=j/count
        const x=ref.x+(2*u-1)*w
        const wave = Math.sin(u*Math.PI)*(3+walked*.24)
        const y=p.plane(x,305)+wave*Math.sin(u*folds*TAU)
        dot(c,x,y,j%5===0?'#ed7f4a':'#e9a95a')
      }
    }
  }
  c.globalAlpha=alpha
}

function ripple(c:Ctx,x:number,y:number,r:number,color:string,k=1) {
  if(r<=.3) return
  const n=Math.ceil(TAU*r)
  for(let i=0;i<=n;i++) {
    const a=i*TAU/n
    if(Math.sin(a*3+k) < -.73) continue
    dot(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.18,color)
  }
}

/** Show the intervals, even after the last contact has faded. */
function knock(c: Ctx,s: Moment,x:number,y:number) {
  const beats=echoTimes(s)
  if(!beats.length) return
  const sum=beats.at(-1) || .001
  const w=121+39*Math.log1p(s.history.knocks.reduce((a,b)=>a+b,0))
  const span=Math.min(234,w)
  const points:Point[]=[]
  const rng=dice(190)
  c.save()
  const root=c.globalAlpha
  for(let j=0;j<=80;j++) {
    const u=j/80
    const pt={x:x+(u-.5)*span,y:y+4*Math.sin(u*TAU)}
    points.push(pt)
    // The grain of the little upright stretches with the remembered gap.
    const f=Math.sin(Math.PI*u)
    for(let k=0;k<4;k++) {
      c.globalAlpha=root*f*(.14+.47*rng())
      dot(c,pt.x,pt.y+f*(k*3+Math.sin(22*u+k*.8)+3),k===1?'#ffb44b':'#bb6136',1+Math.round(5*rng()))
    }
  }
  c.restore()
  filament(c,points,'#ffb566','#ff7127',.93,s.glow)
  beats.forEach((at,i)=>{
    const u=at/sum
    const X=x+(u-.5)*span
    const Y=y+Math.sin(u*TAU)*4
    const pulse=clamp(1-(s.inspect-at)/.79)
    const hit=s.inspect>=at
    const strength=hit ? .9+.6*pulse : .54
    const col=hit?'#fff1ad':'#ee9e5f'
    if (!s.reduced && hit && pulse>0) {
      c.save()
      c.globalAlpha*=pulse
      ripple(c,X,Y,(1-pulse)*29,'#ffeaa4',i)
      c.restore()
    }
    for(let p=0;p<5;p++) {
      const a=p*TAU/5
      dot(c,X+Math.sin(a)*3,Y-Math.cos(a)*3,col,1,2)
    }
    light(c,X,Y,strength,s.glow)
  })
  return points[0]
}

function music(c:Ctx,s:Moment,m:Trace,x:number,y:number) {
  const phrase=keyTimes(s.history,m)
  if(!phrase.length)return
  const span=Math.min(phrase.length>15?235:207,13+27*phrase.length)
  const end=phrase.at(-1)?.at||1
  const notes=phrase.map((q,i)=>{
    const even=phrase.length>15?.8:.55
    const u=phrase.length===1?.5:even*i/(phrase.length-1)+(1-even)*q.at/end
    return {x:x+(u-.5)*span,y:y+7-(q.key??3)*2.6,at:q.at}
  })
  filament(c,notes,'#f3b35e','#ea6535',.79,s.glow)
  for(const n of notes) {
    const dt=s.inspect-n.at
    const pulse=dt<0 ? 0 : 1-smooth(0,.49,dt)
    const key=dt<0?'#eb9758':'#ffe8a2'
    dot(c,n.x-3,n.y+1,'#743327',7,4)
    dot(c,n.x-2,n.y+2,'#bb6137',5,3)
    dot(c,n.x-3,n.y+1,key,7)
    dot(c,n.x-2,n.y,key,5)
    light(c,n.x,n.y,(dt<0?.49:.68)+pulse*.78,s.glow)
    if(!s.reduced&&pulse>0) {
      c.save()
      c.globalAlpha*=pulse
      ripple(c,n.x,n.y+3,4+(1-pulse)*17,'#f3b45c')
      c.restore()
    }
  }
  return notes[0]
}

/** Like the springs, the toy settles between bounces and travels to the
 * left, closer to the pillow. Each crest is one of the audible contacts. */
function quilt(c:Ctx,s:Moment,m:Trace,x:number,y:number) {
  const times=bounceTimes(s.history,m)
  const count=times.length
  if(!count)return
  const width=Math.min(190,37+34*count)
  const distance=width/count
  const start=x+width/2
  const base=y+8
  const ridge=(j:number,u:number)=>{
    const top=(m.age===0?14:12)+Math.min(3,count-j)
    return {x:start-distance*(j+u),y:base-4*u*(1-u)*top}
  }
  let spot=ridge(0,0), lift=0
  const path:Point[]=[]
  for(let j=0;j<count;j++) {
    const since=s.inspect-times[j]
    const length=j<count-1? Math.min(springFlight,times[j+1]-times[j]) : springFlight
    const progress=s.reduced ? 1 : clamp((since-.036)/Math.max(.12,length-.04))
    if(s.reduced || since>=0) {
      spot=ridge(j,progress)
      lift=4*progress*(1-progress)
    }
    const n=Math.ceil(distance)
    for(let i=0;i<=n;i++) {
      const pt=ridge(j,i/n)
      path.push(pt)
      if(i%5===0) {
        const k=Math.abs((i/5)%4-2)
        dot(c,pt.x,base+3+k,'#ef7764',3)
        dot(c,pt.x+2,base+5-k,'#8fc4c7',2)
      }
    }
    const hit=ridge(j,0)
    if(since>=0)light(c,hit.x,hit.y,.5+.62*(1-smooth(0,.48,since)),s.glow)
  }
  filament(c,path,'#ffce74','#f85a6b',.83,s.glow)
  halo(c,spot.x,spot.y-9,18,17,'#ff9439',s.glow*.33)
  c.save()
  c.translate(Math.round(spot.x),Math.round(spot.y))
  if(!s.reduced)c.rotate(-.15*lift)
  c.scale(.84,.84)
  drawRabbit(c,0,0)
  if(m.age>1) {
    dot(c,-5,-13,'#f0bbb0',4,3)
    dot(c,-4,-12,'#367583',2)
  }
  c.restore()
  return path.at(-1)
}

/** Only the recorded paw and toy. Rebuild their separation and the
 * slope of that particular porch from the walker's feet and bearing. */
function porch(c:Ctx,s:Moment,m:Trace,x:number,y:number) {
  const cat=nearby(s.seed,0,m.x,m.face)
  if(!cat||cat.kind!=='cat')return
  const gap=Math.abs(cat.x-m.x)
  const ground=cat.y-trailY(s.seed,0,m.x)
  const at=s.reduced?3.24:1.21+1.99*clamp(s.inspect/collarBeat)
  const look=watch('cat',gap,ground,0,at,s.reduced)
  const floor=y+20
  const side=x+m.face*9
  const glint=clamp(1-Math.abs(s.inspect-collarBeat)/.42)
  halo(c,x,y-1,50,34,'#e58547',(.33+.16*glint)*s.glow)
  const sill:Point[]=[]
  for(let j=-58;j<=58;j++)sill.push({x:side+j,y:floor+.0016*j*j})
  filament(c,sill,'#ffce81','#ff933b',.76,s.glow)
  const base=side-gap*m.face
  const foot=toyAtHand(c,{...s,age:0,night:0,t:m.t+at-3.2,
    x:base,y:floor-ground,phase:0,pose:'stand',face:m.face,rabbit:true,
    glance:{kind:'cat',x:side,time:at,...look}})
  porchCat(c,side,floor,m.face>0,look.paw,at<1.3)
  light(c,side-9*m.face,floor-22,.55+.38*glint,s.glow)
  return foot
}

function echoStone(c:Ctx,s:Moment,m:Trace,x:number,y:number) {
  if(m.kind==='offer') {
    const col='#b5a6be'
    const lift=s.reduced?0:4*smooth(0,.7,s.inspect)
    const Y=y-3-lift
    halo(c,x,Y,29,12,'#ffd79c',s.glow*.34)
    dot(c,x-8,Y-2,'#40364d',18,5)
    dot(c,x-6,Y-4,'#7d6f81',14,6)
    dot(c,x-6,Y-3,col,13,2)
    dot(c,x-5,Y-4,'#ffe5a5',7)
    dot(c,x-3,Y-5,'#fff6cb',3)
    return
  }
  const earlier=s.history.traces.filter(q=>q.age===m.age && q.kind==='cast' && q.t<=m.t).at(-1)
  if(earlier) {
    // Her already moving ripple gives the real lead over the reply.
    const lag=Math.min(3,m.t-earlier.t)
    for(let i=0;i<2;i++) {
      const ready=s.reduced ? 1 : smooth(0,1.35,lag+s.inspect)
      ripple(c,x-31,y+2,4+(i+1)*13*ready,'#f5b265',i)
    }
  }
  const at=[0,.32,.535,.69]
  const contact=(i:number)=>({x:x-17+[0,38,63,80][i],y:y+3-[0,7,12,15][i]})
  for(let i=0;i<4;i++) {
    const born=s.inspect-at[i]
    const pt=contact(i)
    if(born<0) {
      if(!s.reduced && i>0) {
        const a=contact(i-1)
        const u=clamp((s.inspect-at[i-1])/(at[i]-at[i-1]))
        const X=mix(a.x,pt.x,u),Y=mix(a.y,pt.y,u)-4*u*(1-u)*(14-3*i)
        dot(c,X-1,Y,'#ffe3a4',3)
      }
      break
    }
    const q=s.reduced ? 1 : smooth(0,1.2,born)
    const r=(6+16*q)*(1-.15*i)
    light(c,pt.x,pt.y,.45+.64*(1-smooth(0,.49,born)),s.glow,'#8ddcff')
    ripple(c,pt.x,pt.y,r,'#b3eaff',i*.64)
    if(i===0)ripple(c,pt.x,pt.y,r*.63,'#fff9c9',i)
  }
}

function lake(c:Ctx,s:Moment,m:Trace,x:number,y:number) {
  const age=m.age
  const seconds=s.history.lake
  const w=Math.min(147,15+17*waterLength(seconds))
  const t=s.reduced?0:s.t
  const rng=dice(415+age)
  const path:Point[]=[]
  for(let j=0;j<=w*2;j++) {
    const u=j/(w*2)
    const xx=x-w+j
    const edge=Math.sin(u*Math.PI)
    const height=(Math.sin(j*.071+t*.4)*2 + Math.cos(j*.18+t*.62))*edge
    path.push({x:xx,y:y+height})
    const dy=(rng()*2-1)*edge
    const shade=rng()>.27?'#62c1db':'#ffbf78'
    if(j%2===0) dot(c,xx,y+dy*7,shade,1+Math.floor(4*rng()))
    if(j%7===0) dot(c,xx,y+(rng()-.5)*18*edge,'#95adce',2)
  }
  halo(c,x,y,w,14,'#558bcb',s.glow*.37)
  filament(c,path,'#acf2ff','#4aa1ec',.82,s.glow)
  if(m.kind==='reply'||m.kind==='offer')echoStone(c,s,m,x,y)
  return path[0]
}

function walking(c:Ctx,s:Moment,m:Trace,x:number,y:number) {
  const route=itinerary(s.history,m)
  const root=c.globalAlpha
  for(const segment of route) {
    const step=segment.trace
    const water=step.place==='lake'
    const isWalk=step.kind==='walk'
    const length=Math.abs(step.endX-step.x)
    const extent=travelLength(length)
    const n=Math.max(2,Math.ceil(segment.u-segment.x))
    const direction=step.endX<step.x ? -1 : 1
    const path:Point[]=[]
    const main=step===m
    const stride=Math.max(6,Math.round(n/Math.max(1,2*extent)))
    c.globalAlpha=root*(main?1:.69)
    for(let j=0;j<=n;j++) {
      const u=j/n
      const X=x+mix(segment.x,segment.u,u)
      const h=Math.sin(Math.PI*u)
      const wave=isWalk ? direction*(Math.sin(u*TAU*(.61+extent*.54))*6-4) : Math.sin(u*TAU)*1.58
      const Y=y+mix(segment.y,segment.v,u)+wave*h*clamp(n/16)
      path.push({x:X,y:Y})
      if(isWalk && j%stride===1 && n>12){
        const near=(j-1)%(stride*2)===0
        dot(c,X,Y+(near ? -4 : 4),near?'#ffd27a':'#f59365',4)
        dot(c,X+(direction>0?3:-1),Y+(near ? -5 : 3),'#ffeeb0',2)
      }
    }
    filament(c,path,water?'#88e6f0':isWalk?'#ffdda2':'#e8ad7c','#fc7b35',.9,s.glow)
    if(main) {
      const i=Math.round(n*(s.reduced ? 1 : clamp(s.inspect/walkingLight(m))))
      const tip=path[i]
      light(c,tip.x,tip.y,1,s.glow)
    } else if(!isWalk && step.duration>.8)light(c,path[0].x,path[0].y,.48,s.glow)
  }
  c.globalAlpha=root
  const first=route[0]
  if(first)return {x:x+first.x,y:y+first.y}
}

/** A thread lifted from the hand into the same patch of sky as the star.
 * The wake thins between the timbers. The two ends remain brighter, so
 * the physical source and the remembered rhythm read in either direction. */
function lifted(c:Ctx,s:Moment,m:Trace,from:Point,to:Point) {
  const a=c.globalAlpha
  const clock=s.reduced ? 0 : s.inspect
  const color=m.place==='lake'?'#aff7ff':m.kind==='focus'?'#b6d6ff':m.kind==='bounce'?'#ffb49c':'#ffe095'
  const aura=m.place==='lake'?'#60b4eb':m.kind==='focus'?'#8b80d8':'#ff813d'
  const path:Point[]=[]
  const rabbit=m.age===0 && (m.kind==='bounce'||m.kind==='collar')
  const dx=to.x-from.x
  const right=from.x+(rabbit ? -98 : Math.min(70,Math.max(44,dx*.21)))
  const turn=rabbit ? from.x-54 : Math.max(from.x+61,mix(from.x,to.x,.64))
  const rng=dice(452)
  for(let j=0;j<=121;j++) {
    const u=j/121, v=1-u
    const wave=Math.sin(u*Math.PI)
    const x=from.x*v**3+3*right*u*v*v+3*turn*u*u*v+to.x*u**3
    const y=from.y*v**3+3*(from.y-7)*u*v*v+3*(to.y+6)*u*u*v+to.y*u**3
    const X=x+wave*(4*Math.sin(u*8+.39*clock)+2*Math.sin(u*13+.58*clock))
    path.push({x:X,y})
    c.globalAlpha=a*(.13+.54*rng())*wave
    if(rng()>.67)dot(c,X+(rng()+rng()-1)*11,y+(rng()-.5)*7,color)
  }
  c.globalAlpha=a
  filament(c,path,color,aura,.36,.55*s.glow)
  const travel=s.reduced ? .75 : clock*.78
  const phase=travel%3.75
  if(phase<=1.2) {
    for(let i=0;i<20;i++) {
      const u=phase-i*.01
      if(u<0 || u>1)continue
      const at=path[Math.round(u*121)]
      c.globalAlpha=a*(1-i/20)
      if(i===0)light(c,at.x,at.y,.95,s.glow,aura,color)
      else dot(c,at.x,at.y,color)
    }
  }
  c.globalAlpha=a
  light(c,from.x,from.y,.88,s.glow,aura,color)
  light(c,to.x,to.y,.63,s.glow,aura,color)
}

export function inspect(c: Ctx, s: Moment, p:Stage, source:Point) {
  const m=s.selected
  if(!m || s.mode!=='turn' || p.open<.16) return
  const anchor=p.keys(m.age)
  if (anchor.x < -120 || anchor.x>760) return
  // The same patch of sky that first moved. Leave the lower boards free
  // for touch movement and the upper-left corner for the cassette controls.
  const x=m.kind==='bounce'?372:m.kind==='focus'?383:m.kind==='walk'?404:422+15*m.age
  const y=m.kind==='bounce'?39:m.kind==='focus'?43:m.place==='lake'?53:47
  const amount=attention(s)
  if(!amount)return
  c.save()
  c.globalAlpha *= amount
  halo(c,x,y,166,35,'#0d0c28',.63,'source-over')
  halo(c,x,y,142,21,'#110e26',.46,'source-over')
  let foot:Point|undefined
  if(m.kind==='knock') foot=knock(c,s,x,y)
  else if(m.kind==='play') foot=music(c,s,m,x,y)
  else if(m.kind==='bounce') foot=quilt(c,s,m,x,y)
  else if(m.kind==='collar') foot=porch(c,s,m,x,y)
  else if(m.house) foot=kitchen(c,s,m,x,y)
  else if(m.kind==='walk') foot=walking(c,s,m,x,y)
  else if(m.kind==='focus') {
    const v=s.reduced ? 1 : smooth(0,1,s.inspect)
    drawSpiral(c,x,y,43,v,s.reduced?0:s.t,s.glow)
    const arc:Point[]=[]
    for(let j=0;j<110;j++) {
      const a=j/110*2*Math.PI
      arc.push({x:x+66*Math.cos(a),y:y+9*Math.sin(a)-.106*66*Math.cos(a)})
    }
    filament(c,arc,'#acdbff','#7a62c7',.8,s.glow)
    foot=arc[55]
  }
  else if(m.place==='lake') foot=lake(c,s,m,x,y)
  if(foot) lifted(c,s,m,source,foot)
  c.restore()
}
