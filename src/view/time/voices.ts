import type { Actor, Ctx } from '../../art/types'
import { drawActor } from '../../art/character'
import { poseFor } from '../../art/character/rig'
import { witnessedStone } from '../../game/state'
import type { Outlook } from './basin'
import { world } from './earth'
import { bearing, cluster } from './space'
import { clamp, dice, knocks, mix, smooth, TAU, terrain, type Moment, type Point, type Stage } from './model'
import { dot, filament, halo, light } from './paint'
import { contour, phrase } from './phrases'
import type { ListeningMap } from './touch'

export type Origins = [Point,Point,Point]
const hues=[
  ['#fff098','#ff862b'],['#ffe9b2','#ffa23c'],['#ffcd77','#f56530'],['#ffde91','#ff9034'],
  ['#a6f3ff','#52b5d7'],['#ffbbba','#ed7289'],
]

/** The observer and stone skipper exist on their own paths. Register their
 * threads to their lips and palm at the intersection with the player's life. */
export function bystanders(c:Ctx,s:Moment,p:Stage,primary:Point,contacts?:ListeningMap):Origins {
  const whistle=s.voice===4 && s.inspect<1.27
  const stone=witnessedStone(s)
  const offer=stone==='offer'
  const actors:Actor[]=[
    {...s,projected:true,x:246,y:278,age:1,face:-1,role:'observer',pose:whistle?'whistle':'stand',phase:clamp(s.inspect/1.18),night:.4},
    {...s,projected:true,x:offer ? 218 : 254,y:278,age:2,face:-1,role:'companion',pose:offer?'offer':'throw',
      phase:offer ? .39 : s.voice===5&&!s.reduced ? .38+clamp(s.inspect)*.36 : .42,night:.46},
  ]
  const sites:Origins=[primary,p.local(1,246,164),p.local(2,246,195)]
  for(const actor of actors) {
    const i=actor.age===1 ? 1 : 2
    if((i===1 && !s.history.whistle) || (i===2 && !stone))continue
    const focus=s.voice===i+3
    const k=p.local(i,actor.x,actor.y)
    const f=poseFor(actor)
    const x=i===1?f.neck[0]+11:f.nearArm.tip[0]
    const y=i===1?f.neck[1]-6:f.nearArm.tip[1]
    sites[i]=p.local(i,actor.x+x*actor.face,actor.y+y)
    if(contacts) {
      const at=(joint:number[])=>p.local(i,actor.x+joint[0]*actor.face,actor.y+joint[1])
      contacts.body(i+3,at(f.shoulder),at(f.hip),at(f.nearArm.tip))
    }
    c.save()
    const glow=hues[i+3][1]
    halo(c,k.x,k.y,35,6,glow,s.glow*(focus?.68:.41))
    halo(c,k.x,k.y-50,38,60,glow,s.glow*(focus?.34:.15))
    c.translate(Math.round(k.x),Math.round(k.y))
    c.transform(p.width,p.skew,0,p.height,0,0)
    drawActor(c,{...actor,x:0,y:0})
    c.restore()
  }
  return sites
}

export function origins(s:Moment,p:Stage):Origins {
  return [p.keys(s.voice<4?s.voice:1),p.local(1,246,159),p.local(2,219,196)]
}

/** Start in the local direction of the gesture. The longer arcs unfold
 * around the limb of Earth, without drawing a triangle between endpoints.
 * A slight turn in the middle follows the two-note lift in the whistle.
 * The skip has smaller and smaller rises as it approaches the far light. */
function ray(p:Point,q:Point,u:number,rank:number,phase:number,age:number,spread:number,swell:number) {
  const v=1-u
  const weight=4*u*v
  const dx=q.x-p.x, dy=q.y-p.y
  const reach=clamp(Math.hypot(dx,dy)/210)
  const air=smooth(54,135,p.y)
  const middle=rank===0
  const x1=p.x+dx*(rank===1?.03+.29*spread:rank===2?.29:.18)
  const x2=q.x-dx*(rank===1?.42:rank===2?.19:.26)
  const y1=p.y+dy*.44 - (rank===1?75-96*spread:rank===2?-59+72*spread:18)*reach*mix(.48,1,air)
  const y2=q.y-dy*.16 - (rank===1?44+37*spread:rank===2?-45-72*spread:5)*reach
  const whistle=5*Math.sin(9.2*u+phase)+3*Math.sin(14*u+.5*phase)
  const fall=clamp((u-.12)/.96)
  const water=7*Math.cos(TAU*(2*fall+1.5*fall**2)+.2)*(1-.88*fall)
  const pulse=(4+age)*Math.sin(7.3*u+phase+age*.4)
  const fluctuation=middle?pulse:rank===1?whistle:water+swell
  const x=p.x*v*v*v+3*x1*v*v*u+3*x2*v*u*u+q.x*u*u*u
  let y=p.y*v*v*v+3*y1*v*v*u+3*y2*v*u*u+q.y*u*u*u+weight*fluctuation*reach
  // Reserve a little sky for the cassette in a small landscape viewport.
  // Ease rather than clip, so the crest stays a continuous moving curve.
  if(rank===1 && x<411 && spread>0) {
    const d=85-y
    y+=.42*(d+Math.sqrt(d*d+196))*smooth(411,273,x)*smooth(.02,.174,spread)
  }
  if(rank===1 && y<104) {
    // The closing pair of notes sits just below the short sound caption.
    const d=51-y
    y+=.46*(d+Math.sqrt(d*d+81))*smooth(104,62,y)*smooth(1,.92,u)
  }
  if(rank===2 && spread>0) {
    const d=y-229
    y-=.5*(d+Math.sqrt(d*d+196))*smooth(43,130,x)*smooth(.035,.32,spread)*smooth(1,.91,u)
  }
  return {x,y}
}

/** Other traces arrive from outside the recorded years. The sky carries
 * their occasional glints, well behind the selected phrase. */
function gathering(c:Ctx,s:Moment,source:Point) {
  const d=smooth(.7,.99,s.scale)
  if(!d) return
  const random=dice(9437)
  const t=s.reduced ? 0 : s.t*.13
  const motion=s.reduced ? 0 : terrain(s.seed+776,s.distance,458)-.5
  const root=c.globalAlpha
  for(let i=0;i<8;i++) {
    const left=i<4
    const start={ x:left ? -68 : 695, y:71+random()*169 }
    const lift=(14+random()*91)*(i%3===0?-1:1)
    const turn=motion*117*(random()-.5)
    const col=i%3===0?'#ffb662':i%2 ? '#9dceff':'#ffa2b2'
    const x1=mix(start.x,source.x,.54)+turn
    const y1=start.y+lift
    const x2=source.x+(left?-58:35)
    const y2=source.y+lift*.5
    const nodes:Point[]=[]
    for(let j=0;j<=111;j++) {
      const u=j/111,v=1-u
      const x=start.x*v**3+3*x1*u*v*v+3*x2*u*u*v+source.x*u**3
      const y=start.y*v**3+3*y1*u*v*v+3*y2*u*u*v+source.y*u**3+4*u*v*9*Math.sin(6.4*u+t+i)
      nodes.push({x,y})
      c.globalAlpha=root*d*(.08+random()*.43)
      if(random()>.53) dot(c,x,y+13*u*v*(random()-.5),col)
    }
    c.globalAlpha=root
    filament(c,nodes,col,col,d*(.06+random()*.14),.23*s.glow)
  }
  c.globalAlpha=root
}

function drawLight(c:Ctx,s:Moment,source:Point) {
  const t=s.reduced ? 0 : s.t
  const d=smooth(.68,.98,s.scale)
  const alpha=c.globalAlpha
  const x=source.x,y=source.y
  const intent=.84+s.sustain*.13+.03*Math.cos(t*.5)
  c.globalAlpha*=intent
  halo(c,x,y,115*d+18,82*d+8,'#ff7a3b',s.glow*.24*d)
  halo(c,x,y,52*d+5,41*d+6,'#ff984a',s.glow*.32*d)
  halo(c,x,y,14*d+6,12*d+5,'#ffce75',s.glow*(.29+.27*d))
  if (d>.01) {
    const rnd=dice(2901)
    for(let j=0;j<76;j++) {
      const a=rnd()*TAU
      const r=(5+rnd()**2*47)*d
      const delta=s.reduced ? 0 : 1.3*Math.sin(t*.21+a+r)
      const xx=x+(r+delta)*Math.cos(a)
      const yy=y+(r+delta)*Math.sin(a)*.78
      c.globalAlpha=alpha*intent*d*(.11+rnd()*.53)
      dot(c,xx,yy,j%2?'#ffe7a4':'#fff9da')
    }
  }
  c.globalAlpha=alpha*intent
  // The meeting point needs a solid heart on low-glow displays, too.
  // Keep the core steady even while the dust around it breathes.
  const core=smooth(.28,.84,s.scale)
  if(core>0) {
    c.globalAlpha=alpha*core*.44
    dot(c,x-7,y,'#ffd285',15)
    dot(c,x,y-6,'#ffd285',1,13)
    c.globalAlpha=alpha*core
    dot(c,x-2,y-1,'#ffcd86',5,3)
    dot(c,x-1,y-2,'#ffcd86',3,5)
    dot(c,x-1,y-1,'#fff9db',3,3)
    c.globalAlpha=alpha*intent
  }
  light(c,x,y,.76+.71*d,s.glow,'#ffca72','#fffff9')
  c.globalAlpha=alpha
}

interface Track {
  origin:Point
  target:Point
  role:number
  reach:number
  chosen:boolean
  hue:number
  power:number
}

export function curve(s:Moment,{origin,target,role,reach}:Track) {
  const clock=s.reduced ? 0 : s.t
  const phase=role*5.4+clock*.124
  const age=s.voice<4?s.voice:0
  const path:Point[]=[]
  const swell=32*smooth(.414,.576,s.scale)*smooth(.84,.661,s.scale)
  const spread=smooth(.45,.91,s.scale)
  for(let j=0;j<=116;j++)path.push(ray(origin,target,reach*j/116,role,phase,age,spread,swell))
  return {path,clock,phase}
}

function ribbon(c:Ctx,s:Moment,track:Track,contacts?:ListeningMap) {
  const a=c.globalAlpha
  const {role:i,hue,reach,power,chosen}=track
  const [col,glow]=hues[hue]
  const {path,clock,phase}=curve(s,track)
  const echo:Point[]=[]
  const detail=smooth(.035,.87,reach)
  const rand=dice(4372+i)
  for(let j=0;j<path.length;j++) {
    const u=reach*j/(path.length-1)
    const pt=path[j]
    const spread=4*u*(1-u)
    const y=pt.y+spread*(5*Math.sin(8*u+phase*.86)+3*Math.sin(11*u+phase*.5))
    echo.push({x:pt.x,y})
    const x=pt.x+(rand()-.5)*1.5
    const dy=spread*(rand()+rand()-1)*8
    c.globalAlpha=a*power*(.24+.31*rand())*detail
    if(rand()>.42) dot(c,x,pt.y+dy,rand()>.58?col:glow)
  }
  c.globalAlpha=a
  const head=path[0]
  filament(c,echo,glow,glow,power*.29*detail,s.glow*.34)
  if(chosen) {
    c.save()
    c.globalAlpha*=detail*.41
    c.lineWidth=3
    c.strokeStyle='#181231'
    c.beginPath()
    c.moveTo(head.x,head.y)
    for(let i=1;i<path.length;i++) c.lineTo(path[i].x,path[i].y)
    c.stroke()
    c.restore()
  }
  filament(c,path,col,glow,power,s.glow*(chosen ? .61 : .36))
  const shape=chosen ? phrase(c,s,path,hue,col,glow) : undefined
  if(contacts){
    const voice=i===0?'gold':hue
    contacts.threads.push({voice,points:path})
    if(shape)contacts.threads.push({voice,points:shape.points.map(entry=>entry.point)})
  }
  const gesture=i!==0?contour(s,hue).map(o=>o.at):s.history.knocks.length?knocks(s.history):[0]
  const len=gesture.at(-1)||1
  const advance=s.reduced ? .64 : (clock*.044+i*.26)%1.24
  c.globalAlpha=a*power*detail
  for(const dt of gesture) {
    const u=advance-.18*dt/len
    if (u<0 || u>1) continue
    const node=path[Math.round(u*(path.length-1))]
    const rise=smooth(0,.08,u)*smooth(1,.89,u)
    light(c,node.x,node.y,(chosen ? .83 : .57)*rise,s.glow,glow,col)
  }
  const strike=chosen ? (i===0 ? [0] : gesture).reduce((v,t)=>Math.max(v,s.inspect>=t?clamp(1-(s.inspect-t)/.39):0),0) : 0
  c.globalAlpha=a*power
  light(c,head.x,head.y,(chosen ? .74 : .48)+.43*strike,s.glow,glow,col)
  if (chosen) halo(c,head.x,head.y,16,12,glow,s.glow*(.21+strike*.23))
  c.globalAlpha=a
}

/** Phrases travel in their actual order. Even the last handful of pixels
 * separate all three voices. A listener far from the platform follows the
 * same thread over the water until the whole Earth is in view. */
export function trajectories(s:Moment,sites:Origins,l:Outlook) {
  const earth=world(s)
  const destination=bearing(s)
  const star=cluster(s)
  const z=s.scale
  const far=smooth(214,651,Math.abs(s.distance))
  const out=smooth(.159,.235,z)
  const detail=smooth(.59,.78,z)
  const spread=smooth(.47,.72,z)
  const end=smooth(.31,.82,z)
  const reach=Math.max(.038+.21*smooth(.001,.101,z)+.752*smooth(.04,.285,z),far)
  const haloAmount=Math.max(far,smooth(.045,.29,z))
  const tracks:Track[]=[]
  const seen=s.voice===4 ? 1 : s.voice===5 ? 2 : 0
  const layers=[0,1,2].sort((i,j)=>(i===seen?1:0)-(j===seen?1:0))
  for(const i of layers) {
    if (i===1&&!s.history.whistle || i===2&&!witnessedStone(s)) continue
    const hue=i===1?4:i===2?5:s.voice<4?s.voice:0
    const here=l.map(sites[i])
    const pointX=mix(earth.anchor.x,star.x-star.r*.46,detail)
    const pointY=mix(earth.anchor.y,star.y+star.r*.147,detail)
    const rank=[0,-1,1][i]
    const origin={
      x:mix(mix(here.x,247+rank*13,far),pointX+rank*(2+Math.min(earth.r*.021,3)),out),
      y:mix(mix(here.y,264+rank*5,far),pointY+rank*(2+Math.min(earth.r*.014,4)),out),
    }
    if (i>0) {
      // Their paths crossed hers briefly. Resolution beyond the galaxy
      // reveals the independent lengths of those two lives on either side.
      const sweep=smooth(.68,1,z)
      const wind=s.reduced?0:terrain(s.seed+43*i,s.distance,911)-.5
      origin.x -= spread*(i===1?86+81*sweep:113+103*sweep+32*wind)
      origin.y += spread*(i===1?-118+58*wind:42+18*sweep+43*wind)
    }
    const q={x:destination.x-rank*2,y:destination.y+rank*3}
    const chosen=i===seen
    const amount=chosen ? .87 : mix(.43,.62,end)
    tracks.push({origin,target:q,role:i,reach,chosen,hue,power:amount})
  }
  return {tracks,destination,haloAmount}
}

export function voices(c:Ctx,s:Moment,sites:Origins,l:Outlook,contacts?:ListeningMap) {
  const {tracks,destination,haloAmount}=trajectories(s,sites,l)
  gathering(c,s,destination)
  const a=c.globalAlpha
  for(const track of tracks)ribbon(c,s,track,contacts)
  if(haloAmount>0) {
    c.globalAlpha=a*haloAmount
    drawLight(c,s,destination)
    c.globalAlpha=a
  }
}
