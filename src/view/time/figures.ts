import { drawActor } from '../../art/character'
import { poseFor } from '../../art/character/rig'
import { drawUpright } from '../../art/station'
import type { Actor, Age, Ctx, Station } from '../../art/types'
import { witnessedStone } from '../../game/state'
import { rhythm } from '../../game/timeline'
import { props, throughPost } from './hall'
import { ages, attention, clamp, keyX, keyY, keyTimes, mix, smooth, TAU, travelLength, type Moment, type Point, type Stage } from './model'
import { dot, filament, halo, layer, light, line } from './paint'

export function echoTimes(s: Moment) {
  return s.history.knocks.length?rhythm(s.history.knocks):[]
}

function radial(c: Ctx, x:number, y:number, r:number, col:string) {
  for(let i=0; i<r*7; i++) dot(c,x+r*Math.sin(i*.9/r),y-r*Math.cos(i*.9/r),col)
}

let mount: HTMLCanvasElement | undefined
function drawMount(c:Ctx,x:number,y:number) {
  for (const d of [-1,1]) {
    line(c,x,y+4,x+d*18,277,'#17112c',3)
    line(c,x,y+7,x+d*18,277,'#734340')
    line(c,x,y-4,x-d*12,y-42,'#482d3b',2)
    dot(c,x+18*d-1,276,'#dd7e3f',4)
  }
  for (let i=0; i<56; i++) {
    const t = i/55
    const X = 160+i, Y = 162-i*.645
    const r = 3+6*t
    const brass = [0,10,11,28,29,44,45,50,53,54,55].includes(i)
    line(c,X-r*.56,Y-r*.78,X+r*.56,Y+r*.78,brass?'#b26033':'#141632',2)
    line(c,X-r*.43,Y-r*.66,X,Y,brass?'#ffcc6b':'#38405e',2)
    dot(c,X-r*.56,Y-r*.78,brass?'#fff3af':'#9ca9bd',2)
  }
  dot(c,181,183,'#613a3c',10,18)
  for(let i=12;i>0;i--) radial(c,x,y,i,['#331a2c','#432235','#281831'][i%3])
  radial(c,x,y,12,'#482134')
  radial(c,x,y,11,'#f6ab49')
  radial(c,x,y,10,'#ba5a2c')
  radial(c,x,y,9,'#542130')
}

/** The same brass wheel, now unmoored from the workbench. */
function lens(c: Ctx, phase:number) {
  const x=186, y=195
  // The tripod, barrel and rim are opaque and never turn. Keep the
  // spokes on the live layer so the handle follows her hand exactly.
  if(!mount) {
    const b=layer(96,176)
    b.translate(-136,-112)
    drawMount(b,x,y)
    mount=b.canvas
  }
  c.drawImage(mount,136,112)
  for(let i=0;i<5;i++) {
    const a=TAU*(phase+i/5)
    const X = x+10*Math.sin(a), Y = y-10*Math.cos(a)
    line(c,x,y,X,Y,'#a0592f',2,2)
    line(c,x,y,X,Y,'#d08640')
    dot(c,X,Y,'#ffe482',2)
  }
  dot(c,x-2,y-2,'#8a4327',5,5)
  dot(c,x-1,y-2,'#fbbc59',3)
  dot(c,x-1,y-1,'#f7af45',2,2)
}

export function section(s: Moment, p:Stage, age:Age) {
  const k=p.keys(age)
  // Delay the throwing arm during a turn back from a selected lake
  // moment. The arc needs more room than a finger on a piano key.
  const weight=attention(s)*(age===2 ? smooth(.54,.67,p.angle):1)
  const chosen = s.selected?.age===age ? s.selected : undefined
  const look = age===1 && (s.history.traces.some(m=>m.age===age && m.kind==='focus') || chosen?.kind==='focus')
  const water = age===2 && (s.history.exchange!=='none' || s.history.traces.some(m=>m.age===2 && m.place==='lake' && m.kind==='look'))
  const piano = s.history.traces.some(m=>m.age===age && (m.kind==='play'||m.kind==='knock')) ||
    (age===0 && s.history.keys.length>0) || ((age===0 || age===3) && s.history.knocks.length>0)
  const wheel=look && chosen?.kind!=='play'
  const shore=water && chosen?.kind!=='play'
  const offering=shore && s.mode==='wide' && witnessedStone(s)==='offer'
  const gift=chosen?.kind==='offer'
  const seated = piano && !wheel && !shore
  const a: Actor = {
    ...s, projected:true, age, t:s.t + age*.53, night: [.04,.32,.47,.55][age], x:152, y:278,
    face:1, pose: seated ? 'listen' : wheel ? 'turn' : 'stand', phase:0,
  }
  const u = props(s,age)
  const highlights = s.voice === age || (s.voice===4 && age===1) || (s.voice===5 && age===2)
  const echo = s.selected?.kind==='knock' && (age===3 || age===0)
  if (seated) {
    const chosenKeys=s.history.traces.filter(m=>m.age===age && m.kind==='play' && m.key!==undefined)
    const firstKey=chosenKeys[0]?.key ?? (age===0 ? s.history.keys[0] : undefined)
    if (firstKey!==undefined) u.key=a.key=firstKey
    if (echo) {
      const times=echoTimes(s)
      const beat=times.filter(t=>s.inspect>=t).at(-1)
      const next=times.find(t=>t>s.inspect)
      if(beat!==undefined) {
        // Lift back toward the key and reach again in advance of the
        // next tap. Closely spaced taps meet partway through that arc.
        // Only a contact already heard can light the wood.
        const phase=Math.min((s.inspect-beat)/.32,((next??Infinity)-s.inspect)/.18)
        if(phase<1) {
          a.pose='knock'
          a.phase=phase
          u.knock=1-smooth(0,.23,s.inspect-beat)
        }
      }
    } else if (chosen?.kind==='play') {
      const elapsed=s.inspect
      const notes=keyTimes(s.history,chosen)
      const note=notes.filter(q=>q.at<=elapsed).at(-1)
      const dt=elapsed-(note?.at??0)
      if (note?.key!==undefined) a.key=u.key=note.key
      if (dt>=0 && dt<.62) {
        a.pose='play'
        a.phase=clamp(dt/.46)
        u.strike=1-smooth(.05,.48,dt)
      }
    }
  } else if (wheel) {
    // The brass handle and the arm use the same fraction of a revolution.
    // End at the physical focus stop when the little spiral resolves.
    const steady=.68+(s.reduced ? 0 : .013*Math.sin(s.t*.36))
    const clarified=s.reduced ? .68 : mix(.44,.68,smooth(0,1,s.inspect))
    a.phase=chosen?.kind==='focus' ? mix(steady,clarified,weight) : steady
  } else if (offering || (shore && gift && weight>=.5)) {
    a.pose='offer'
    a.phase=offering ? .39 : mix(1,s.reduced?.69:mix(.46,.69,smooth(0,.94,s.inspect)),smooth(.5,1,weight))
  } else if (shore && (s.history.exchange==='joined' || s.history.exchange==='both')) {
    a.pose='throw'
    // Show the stone still low in her hand while the years lie close to
    // each other. Only reach release once there is room between the two
    // shoulders. The same physical arc retraces exactly on a reverse turn.
    const release=mix(.302,.43,smooth(.64,.9,p.open))
    const held=gift || chosen?.kind==='rest' ? 1 : chosen && !s.reduced ? .18+.58*smooth(0,.72,s.inspect) : release
    a.phase=mix(release,held,gift ? 2*weight : weight)
  } else if (shore && s.history.traces.some(m=>m.age===age && m.kind==='look')) {
    a.pose='point'
    a.phase=chosen ? mix(.5,1,gift ? 2*weight : weight) : .5
  }
  const body = poseFor(a)
  // Project the continuous joints before sampling the ribbon. Rounding
  // one shoulder early moves the entire span by a pixel on each breath.
  // The keys and the brass wheel still meet the exact painted fingertip.
  const place = (point: number[]) => p.local(age, a.x+point[0], a.y+point[1])
  const center = place(body.shoulder)
  const far = seated && !echo && (a.key??3)>3
  const arm = far ? body.farArm : body.nearArm
  const from = place(arm.shoulder)
  const elbow = place(arm.elbow)
  const wrist = place(arm.wrist)
  const finger = place(seated || wheel ? arm.tip.map(Math.round) : arm.tip)
  const hem = place(body.hip)
  const show = [
    smooth(.065,.245,p.open),
    smooth(.365,.648,p.open),
    smooth(.441,.707,p.open),
    smooth(.22,.56,p.open),
  ][age]
  const focus = (highlights ? 1 : 0) * mix(.5,.98,weight)
  return { age, k, show, a, u, seated, wheel, shore, center, from, elbow, wrist, finger, hem, focus }
}
type Figure = ReturnType<typeof section>

let sprite: Ctx | undefined
const ox = 66, oy = 65
function drawSlice(c:Ctx, p:Stage, k:ReturnType<Stage['keys']>, alpha:number, draw:(b:Ctx)=>void, haze:number) {
  if (!alpha || k.x < -140 || k.x > 780) return
  const b=sprite ??= layer(220,232)
  b.clearRect(0,0,b.canvas.width,b.canvas.height)
  b.save()
  b.translate(-ox,-oy)
  draw(b)
  b.restore()
  if (haze>0) {
    b.save()
    b.globalAlpha=haze
    b.globalCompositeOperation='source-atop'
    dot(b,0,0,'#251d53',b.canvas.width,b.canvas.height)
    b.restore()
  }
  c.save()
  c.globalAlpha*=smooth(.012,.265,alpha)
  c.translate(Math.round(k.x),Math.round(k.y))
  c.transform(p.width,p.skew,0,p.height,0,0)
  c.drawImage(b.canvas,ox-keyX,oy-keyY)
  c.restore()
}

/** A single cabinet has a single stool when viewed end-on. The empty
 * side peels away as the hinge becomes visible. Conceal the repeated
 * photograph and unoccupied seat until the two faces are physically clear. */
function piano(c:Ctx,p:Stage,s:Station,empty:boolean) {
  drawUpright(c,s)
  const span=(p.keys(4).x-p.keys(3).x)/p.width
  const fold=smooth(.081,.209,p.open)*smooth(137,98,span)
  if(fold<.001)return
  c.save()
  c.globalAlpha=fold
  c.globalCompositeOperation='destination-out'
  if(empty) dot(c,126,223,'#000',45,60)
  else if(s.age===3)dot(c,162,117,'#000',111,46)
  c.restore()
}

function render(c:Ctx, s:Moment, p:Stage, f:Figure) {
  if (f.show < .001 || f.k.x < -140 || f.k.x > 780) return
  const foot = p.local(f.age,152,278)
  const turn = smooth(.18,.72,p.open)
  const dim = mix(.065,.44,attention(s))
  halo(c,f.center.x,f.center.y,53,62,'#f56031',s.glow*f.show*(.095+f.focus*.27))
  halo(c,foot.x,foot.y,64,9,'#ff782e',s.glow*f.show*(.25+.27*f.focus))
  drawSlice(c,p,f.k,f.show,b=>{
    if (f.seated) piano(b,p,{...f.u,luggage:true},false)
    else if (f.wheel) lens(b,f.a.phase)
    else {
      halo(b,152,277,28,4,'#180f2f',.68,'source-over')
      if (f.shore) {
        const t=s.reduced ? 0 : s.t
        for (let j=0;j<48;j++) {
          const x=j*3+89
          const wave=Math.sin(j*1.1+t*.7)*.5+Math.sin(j*.16+t)*.5
          const y=241+9*wave
          const opacity=.22+.31*Math.sin(j*.4)**2
          b.globalAlpha=opacity
          dot(b,x,y,j%3 ? '#46b8bf' : '#ffd387',1+(j%8),1)
        }
        b.globalAlpha=1
      }
    }
    drawActor(b,f.a)
  },dim*turn*(1-f.focus)+.17*(1-f.show))
}

/** An actual cross-section contains a wrist, elbow and hem. The narrow
 * folds between two cross-sections are authored geometry, separate from
 * any marks made by the player. Draw back to front, so a post is sometimes
 * on this side of the copper thread and sometimes behind a sleeve. */
function cloth(c:Ctx,s:Moment,p:Stage,left:Figure,right:Figure) {
  const amount=left.show*right.show*smooth(.28,.73,p.open)
  if(amount<.005)return
  const a=c.globalAlpha
  const upper:Point[]=[], lower:Point[]=[], stitch:Point[]=[]
  const swing=4+1.37*Math.min(4,travelLength(s.history.distances[left.age]||0))
  // One sample per column. Register the tiny stitches to the person
  // so a moving cuff cannot shift the whole pattern back and forth.
  const first=Math.round(left.from.x), last=Math.round(right.from.x)
  const origin=Math.round(left.k.x)+Math.round((left.a.x-keyX)*p.width)
  const width=Math.max(1,right.from.x-left.from.x)
  for(let x=first;x<=last;x++) {
    const u=clamp((x-left.from.x)/width)
    const sin=Math.sin(Math.PI*u)
    const bend=sin*(swing*Math.sin(u*TAU-.6)-4)
    const drift=s.reduced ? 0 : .72*Math.sin(s.t*.53 + u*4 + left.age*2)
    const start=mix(left.from.y,right.from.y,u)
    const end=mix(left.hem.y,right.hem.y,u)
    const top=start+bend+sin*(drift+3)
    const bottom=Math.max(top+4,end+bend+sin*(drift-6))
    const seam=mix(top,bottom,.26+.17*Math.sin(u*4))
    upper.push({x,y:top})
    lower.push({x,y:bottom})
    stitch.push({x,y:seam})
    c.globalAlpha=a*amount*(.14+.43*sin)
    dot(c,x,top,'#c3342c',1,Math.round(seam)-Math.round(top)+1)
    dot(c,x,seam,'#862637',1,Math.round(bottom)-Math.round(seam))
    c.globalAlpha*=.77
    dot(c,x,bottom-3,'#4a1830',1,3)
    dot(c,x,top-1,'#571832',1,2)
    if((x-origin)%5<2 && x>first+6 && x<last-6) {
      c.globalAlpha=a*amount*.51
      dot(c,x,bottom-2,'#f9924d')
    }
  }
  c.globalAlpha=a
  filament(c,upper,'#fe8845','#f43829',.57*amount,.39*s.glow)
  filament(c,stitch,'#f75837','#f43829',.37*amount,.26*s.glow)
  filament(c,lower,'#f86c44','#cb2951',.49*amount,.26*s.glow)
}

function sleeve(c:Ctx,s:Moment,p:Stage,f:Figure) {
  const a=c.globalAlpha
  const amount=smooth(.047,.36,p.open)*smooth(0,.43,f.show)*(1-.49*attention(s)*(1-f.focus))
  if(!amount)return
  // The bright fold runs over the actual cuff, including the further hand
  // when a key on the far side of the little octave is played.
  const path:Point[]=[]
  const joint={x:mix(f.elbow.x,f.wrist.x,.27),y:mix(f.elbow.y,f.wrist.y,.27)}
  for(let i=0;i<=28;i++) {
    const u=i/28, v=1-u
    path.push({x:v*v*f.from.x + 2*v*u*joint.x+u*u*f.wrist.x,
      y:v*v*f.from.y+2*v*u*joint.y+u*u*f.wrist.y})
  }
  const throwing=f.a.pose==='throw'
  if(!throwing)path.push(f.finger)
  filament(c,path,'#ffea9c','#fa7936',amount*(.77+.17*s.sustain),s.glow*.69)
  c.globalAlpha=a*amount
  light(c,f.from.x+1,f.from.y+1,.66+.39*f.focus,s.glow)
  const pressure=Math.max(f.u.strike,f.u.knock??0)
  light(c,f.wrist.x,f.wrist.y,(throwing?.12:.39)+pressure*.63+f.focus*.18,s.glow)
  if(throwing)light(c,f.finger.x,f.finger.y,.61*smooth(.43,.4,f.a.phase),s.glow,'#ffd087','#f0ffd6')
  if(pressure>.005) {
    light(c,f.finger.x,f.finger.y,1.31*pressure,s.glow)
    halo(c,f.finger.x,f.finger.y,22,10,'#ff7226',s.glow*.45*pressure)
  }
  c.globalAlpha=a
}

function joined(c:Ctx,s:Moment,p:Stage,left:Figure,end:Point,weight:number) {
  const start=left.finger
  const clock=s.reduced ? 0 : s.t
  const amount=smooth(.082,.38,p.open)*weight
  if(!amount || end.x<start.x+1) return
  const path:Point[]=[]
  const swing=6+5*Math.sin((left.age+1)*.91)
  // The last shoulder sits lower. Let the thread meet her sleeve from
  // below so it clears the silver hair gathered at the back of her neck.
  for(let j=0;j<=72;j++) {
    const u=j/72
    const wave=Math.sin(Math.PI*u)
    const sway=1.36*Math.sin(u*2.4+clock*.47)
    const drag=left.age===2 ? 8+sway : (swing*Math.cos(u*3.6)-3+sway)*smooth(4,64,end.x-start.x)
    const y=mix(start.y,end.y,u) + wave*drag
    path.push({x:mix(start.x,end.x,u),y})
  }
  filament(c,path,'#ffe28e','#ff7438',amount*(.91+.09*s.sustain),s.glow*.86)
}

export function years(c:Ctx,s:Moment,p:Stage) {
  if (p.anchorX < -150 || p.keys(0).x>785) return
  const all=ages.map(age=>section(s,p,age)).sort((l,r)=>r.k.depth-l.k.depth)
  const stop=p.local(4,187,207)
  for(let i=0;i<all.length;i++) {
    const current=all[i], next=all[i+1]
    render(c,s,p,current)
    if(next)cloth(c,s,p,current,next)
    sleeve(c,s,p,current)
    let remaining=smooth(0,.47,current.show)
    // Before a section opens fully, split the curve smoothly between
    // today's visible cuff and the next, instead of snapping a line.
    for(let j=i+1;remaining>.004 && j<all.length;j++) {
      const amount=smooth(0,.52,all[j].show)
      joined(c,s,p,current,all[j].from,remaining*amount)
      remaining*=1-amount
    }
    if(remaining>.004)joined(c,s,p,current,stop,remaining)
    if(current.age!==3)throughPost(c,s,p,current.age+1)
  }
  const shut:Station=props(s,3,true)
  drawSlice(c,p,p.keys(4),1,b=>piano(b,p,shut,true),.14*p.open)
  throughPost(c,s,p,4)
  light(c,stop.x,stop.y,.71*smooth(.31,.71,p.open),s.glow)
  return all
}
