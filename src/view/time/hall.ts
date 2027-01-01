import type { Age, Ctx, Sky, Station } from '../../art/types'
import { drawCanopy, drawLamp, drawPlatform, drawTree, drawWaitingBench, drawWall, drawPost } from '../../art/station'
import { drawFringe } from '../../art/station/deck'
import { drawNearPines } from '../../art/station/tree'
import { sunX } from '../../art/valley'
import { drawSky, drawWarmAir } from '../../art/valley/clouds'
import { drawRange } from '../../art/valley/range'
import { drawHills } from '../../art/valley/foothills'
import { ages, dice, keyX, mix, smooth, year, type Moment, type Point, type Stage } from './model'
import { dot, halo, layer, light, line, wash } from './paint'

/** A permanent physical exception to any recollected action: the closed
 * instrument in the empty room is never reopened by a change in angle. */
export function props(s: Moment, age: Age, empty = false): Station {
  return {
    ...s, age, night: [0,.44,.73,1][age], lamp: 1,
    returned: false, train: -1, key: 3, strike: 0, pedal: 0,
    tape: age === 0 && s.history.traces.some(m=>m.kind==='tape') ? 1 : 0,
    luggage: !empty, fallboard: empty ? 1 : 0,
  }
}

let sunset: Ctx | undefined
let silhouette: Ctx | undefined
function feather() {
  if(silhouette)return silhouette.canvas
  const b=silhouette=layer(960,360)
  const x=442+160
  const fade=b.createLinearGradient(x-30,198,x+37,28)
  fade.addColorStop(0,'#0000')
  fade.addColorStop(1,'#000')
  b.fillStyle=fade
  b.fillRect(0,0,960,360)
  const side=b.createLinearGradient(x+4,0,x+149,0)
  side.addColorStop(0,'#0000')
  side.addColorStop(1,'#000')
  b.fillStyle=side
  b.fillRect(0,0,960,360)
  return b.canvas
}

// Remain in the same valley. As the camera turns, the far ridge slips
// behind the uprights and the nearer water changes bearing a little faster.
function mountains(c:Ctx,s:Sky,dx:number,bearing:number) {
  c.save()
  c.imageSmoothingEnabled=false
  drawSky(c,s,dx,bearing)
  drawRange(c,s,dx)
  drawHills(c,s,Math.round(1.14*dx))
  drawWarmAir(c,s,dx)
  c.restore()
}

/** Two separately-rendered sky conditions occupy the same valley. Turning
 * peels a dark section away, exposing the lower sun behind the first chair. */
export function horizon(c: Ctx, s: Moment, stage: Stage, wide = 0) {
  const turn = stage.open
  const far=smooth(80,1240,Math.abs(s.distance))
  const near=1-smooth(.02,.145,wide)
  const drift=turn*near*(1-far)
  // Beyond the last post, keep two bearings to turn against. The sky
  // slides a shorter way than the notch. The rail stays underfoot.
  const remote=far*near
  const bearing=s.reduced?0:remote*(9-32*stage.angle)
  const sky = {
    ...s, place: 'station' as const, night: 1,
    trail: turn * (.38+.52*remote) + .22*s.sustain, shift: 1,
    focus: 1, camera: s.reduced ? 0 : s.distance * .42,
  }
  const position=sunX(sky.camera,s.seed)-442
  const ridge=mix(position,-74,drift)
  const dx=s.reduced?0:Math.round(mix(ridge,position*.57+41-88*stage.angle,remote))
  mountains(c,sky,dx,bearing)
  const amount = mix(smooth(.015,.7,turn),smooth(.012,.986,stage.angle),remote) * (1 - smooth(.05,.26,wide))
  if (amount < .001) return
  const sun = sunset ??= layer()
  sun.clearRect(0,0,640,360)
  sun.save()
  mountains(sun,{...sky, age:0, night:0, trail:0, shift:0},dx,bearing)
  // This feather stays on the ridge as the narrow section slides.
  // Both falloffs are painted into one negative once, in local space.
  sun.globalCompositeOperation = 'destination-out'
  sun.drawImage(feather(),dx-160,0)
  sun.restore()
  c.save()
  c.globalAlpha *= amount * .96
  c.drawImage(sun.canvas,0,0)
  c.restore()
}

let roof: Ctx | undefined
let beam: Ctx | undefined
let deck: Ctx | undefined

/** The beam extends through depth. The same post now divides sections
 * instead of separating the platform from the valley. */
function arcade(c: Ctx, s: Moment, p: Stage) {
  const first = p.keys(0).x
  const h = p.height, w = p.width, open = p.open
  const station = props(s,3,true)
  const grown = smooth(.03,.95,open)
  const raise = 42*grown
  const scale = 1 - raise/260
  const yAt = (x:number, y:number) => p.plane(x,278+(y-278)*scale)
  const start = first - w*304
  const length = Math.max(0, Math.round((p.anchorX-first)/w))
  const source = roof ??= layer(454,286)
  source.clearRect(0,0,454,286)
  source.save()
  source.translate(114,0)
  drawCanopy(source, station)
  source.restore()
  const texture = beam ??= layer(1250,286)
  texture.clearRect(0,0,1250,286)
  // Open an infinitesimal section at x190 between the existing trusses.
  // Re-use the actual station's soffit and enamel, with the outermost
  // support fixed to the same end face on both sides of the turn.
  texture.drawImage(source.canvas,0,0,304,286,0,0,304,286)
  for(let i=0;i<length;i+=82) {
    const cut = Math.min(82,length-i)
    texture.drawImage(source.canvas,267,18,cut,66,304+i,18,cut,66)
  }
  texture.drawImage(source.canvas,304,0,150,286,304+length,0,150,286)
  c.save()
  c.translate(Math.round(start),Math.round(yAt(start,0)))
  c.transform(w,p.rise*w,0,h*scale,0,0)
  // Blend just the slanting timber. The lamps, posts and figures stay
  // on the pixel grid even at the closest framing of an age.
  c.imageSmoothingEnabled=true
  c.drawImage(texture.canvas,0,0,454+length,286,0,0,454+length,286)
  c.restore()
  c.save()
  c.translate(Math.round(first),Math.round(p.plane(first,0)))
  c.transform(w,p.rise*w,0,h,-keyX*w,-keyX*p.rise*w)
  c.translate(-88*grown,0)
  drawWall(c,station)
  c.restore()
  for (let i=0; i<=4; i++) {
    const a = i===0 ? 1 : i===3 ? smooth(.095,.33,open) : i===2 ? smooth(.43,.72,open) : smooth(.59,.9,open)
    if (a===0) continue
    const x = p.keys(i).x - w*14
    const y = yAt(x,90)
    c.save()
    c.globalAlpha *= a
    c.translate(Math.round(x),Math.round(y))
    c.scale(h,h)
    c.translate(-176,-90)
    drawLamp(c,{...station, lamp: i===s.voice ? 1 : .85, t:s.t+i*3.1})
    c.restore()
    const height=p.plane(x,278)
    halo(c,x,height,72*w,15*h,'#f77a22',s.glow*a*.55*open)
    halo(c,x,height+4,42*w,9*h,'#ffc464',s.glow*a*.45*open)
    halo(c,x,p.plane(x,327),71*w,5*h,'#ff9a38',s.glow*a*.32*open)
    halo(c,x,p.plane(x,347),59*w,3*h,'#ff7027',s.glow*a*.28*open)
  }
}

export function postLocation(p:Stage,i:number) {
  const open=p.open
  const show = i===4 ? smooth(.817,.94,open) : i===2 ? smooth(.59,.76,open) : smooth(.64,.88,open)
  // The nearest support is physically at the back corner of the case.
  // It becomes visible through the gap between the two keybeds.
  const x=i===4 ? p.project(263,278,year(3.263)).x : mix(p.keys(i-1).x,p.keys(i).x,.55)
  return {x,show}
}
export function throughPost(c:Ctx,s:Moment,p:Stage,i:number) {
  const {x,show}=postLocation(p,i)
  if(!show)return
  const scale=1-42*smooth(.03,.95,p.open)/260
  const y=p.plane(x,278*(1-scale))
  c.save()
  c.globalAlpha *= show
  c.translate(Math.round(x),Math.round(y))
  c.transform(p.width,p.rise*p.width,0,p.height*scale,0,0)
  drawPost(c,{...props(s,3,true),night:.29})
  c.restore()
}

let cambium:Ctx|undefined
let lastCurve=''
// Offsets are distances along this tree's own axis. Its nursery stake
// predates the first summer. The mature tree stands behind the last keys.
const growthRings=[
  {site:year(0)-166, width:1.09,height:1.58, girth:.162, reach:.29},
  {site:year(1)-65,  width:1.06,height:1.17, girth:.46, reach:.58},
  {site:year(2)-138, width:1,   height:1,    girth:.73, reach:.805},
  {site:year(3)+20,  width:1,   height:1,    girth:1, reach:1},
]

export function treeSections(p:Stage) {
  const amount=smooth(.12,.65,p.open)
  return growthRings.map(({site,width,height,girth,reach},i)=>{
    const {x}=p.project(344,273,site*(i===3?amount:1))
    const y=p.plane(x,273)
    const w=p.width*(1-.18*amount)*width
    const h=p.height*(1-.04*amount)*height
    // In station/tree the young right branch leaves (345,230). In the
    // grown tree the same elbow at (349,156) scales about (344,269).
    const fork={x:x+w*(i===0 ? 1 : girth*5),y:y-h*(i===0 ? 43 : 4+113*reach)}
    return {x,y,w,h,girth:w*girth,reach:h*reach,fork}
  })
}
type Sections = ReturnType<typeof treeSections>
const contours=[
  [0,0,.03,-13,.07,-31,.09,-38,.135,-47,.19,-51,.26,-58,.35,-63,.43,-64,.5,-64,.57,-64,.68,-58,.76,-54,.84,-39,.94,-19,.97,-6,1,0],
  [0,0,.19,-10,.25,-19,.38,-24,.57,-22,.71,-16,.86,-16,.97,-5,1,0],
  [0,0,.045,-12,.12,-18,.15,-24,.23,-29,.3,-26,.39,-30,.47,-28,.53,-23,.59,-20,.65,-20,.7,-15,.77,-13,.82,-15,.86,-20,.9,-19,.95,-10,1,0],
]

export function branch(roots:Sections,p:Stage,i:number,u:number):Point {
  const a=roots[i].fork, b=roots[i+1].fork, curve=contours[i]
  let k=0
  while(k<curve.length-4 && u>curve[k+2])k+=2
  const f=(u-curve[k])/(curve[k+2]-curve[k])
  const bend=mix(curve[k+1],curve[k+3],f)
  return {
    x:mix(a.x,b.x,u),
    y:mix(a.y,b.y,u) + bend*smooth(.16,.58,p.open),
  }
}

/** One bowed living limb passing from the trunk of a sapling, through
 * its later sections. Branch growth is an authored bridge between dates. */
function growth(c:Ctx, s: Moment, p: Stage) {
  const old = props(s,3,true)
  const amt = smooth(.12,.65,p.open)
  const roots=treeSections(p)
  for (const i of ages) {
    if (i!==3 && !amt) continue
    const k=roots[i]
    c.save()
    c.globalAlpha *= i===3 ? 1 : amt*(i===0 ? 1 : .87)
    c.translate(Math.round(k.x),Math.round(k.y))
    c.scale(k.w,k.h)
    c.translate(-344,-273)
    drawTree(c,i===3 ? {...old,night:1-.62*amt} : {...props(s,i),night:.14,t:s.t+i*6.69})
    c.restore()
  }
  if(amt<.01)return
  // The cambium is fixed in its own coordinate system. Its tiny offshoots
  // move one pixel at most. Walking should never resample the same bark.
  const wind=s.reduced?0:Math.round(s.wind*2)/2
  const curve=[p.angle,p.rise,s.glow,wind].join('/')
  const strip=cambium??=layer(688,304,true)
  if(lastCurve!==curve) {
    strip.clearRect(0,0,688,304)
    strip.save()
    strip.translate(22,0)
    const fixed=roots.map(k=>({...k,x:k.x+p.pan,fork:{x:k.fork.x+p.pan,y:k.fork.y}}))
    bark(strip,s,p,fixed,wind)
    strip.restore()
    lastCurve=curve
  }
  c.save()
  c.globalAlpha*=amt
  c.drawImage(strip.canvas,-22-Math.round(p.pan),0)
  // Sun finds the same upper edge all the way from the nursery tape to
  // the old crown. The gaps between glints are longer than the movement.
  const breeze=(s.t+2.3)%29.27
  if(!s.reduced && breeze<11.8) {
    const u=breeze/11.8
    const base=c.globalAlpha*smooth(0,.1,u)*smooth(1,.89,u)
    const seed=dice(21)
    for(let j=0;j<19;j++) {
      const at=3*u-j*.007
      if(at<0)break
      const i=Math.floor(at)
      const pt=branch(roots,p,i,at-i)
      const x=pt.x+(seed()-.5)*6
      const y=pt.y-2+Math.sin(j*.4+u*36)*3*seed()
      const color=['#ffe876','#ffc45e','#ff9440'][i]
      c.globalAlpha=base*(1-j/19)*(.51+.37*seed())
      if(j===0)halo(c,x,y,23,11,color,s.glow*(.39+.32*s.sustain))
      dot(c,x,y,color,j%4===0?3:1)
    }
  }
  c.restore()
}

function bark(c:Ctx,s:Moment,p:Stage,roots:Sections,wind:number) {
  // A lamp catches the same kink in the trunk and the same right-hand
  // fork at three sizes. Follow the taper and proportions of station/tree.
  const bend = [344,268,16, 341,243,14, 342,220,13, 349,198,12, 353,176,11, 349,156,10, 339,138,9, 338,123,8]
  const fork = [350,162,7, 364,141,6, 387,128,5, 400,108,4, 417,99,3, 430,82,2]
  for(let i=1;i<=3;i++) {
    const k=roots[i]
    const {girth:w,h,reach:scale}=k
    const rand=dice(4799+i)
    for(const side of [bend,fork]) {
      const isFork=side===fork
      let grain=0
      for(let j=0;j<side.length-3;j+=3) {
        const n=Math.max(side[j+1]-side[j+4],side[j+3]-side[j])
        for(let t=0;t<n;t++,grain++) {
          const u=t/n
          const r=mix(side[j+2],side[j+5],u)*w
          const x=k.x+(mix(side[j],side[j+3],u)-344)*w
          const y=k.y-4*h+(mix(side[j+1],side[j+4],u)-269)*scale
          const v=.25*Math.sin(grain*.19)+rand()*.48
          const X=x+(isFork?-.64:.74)*r+v
          const Y=y-(isFork?.57*r:0)
          dot(c,X,Y,isFork?'#a04728':'#6d302c',2)
          if(v>.14)dot(c,X+1,Y,v>.45?'#ee943b':'#bd5128')
          if(r>3 && v>.16)dot(c,X-2,Y,'#883226')
          if(r>5)dot(c,x+r*.12+Math.cos(grain*.14),Y,'#301326',1,2)
        }
      }
    }
    // A pale crease where the upright nursery stakes once held the bark.
    if(i>=2) {
      const x=k.x+4*w,y=k.y-4*h-35*w
      line(c,x-2*w,y+5*w,x,y+7*w,'#c16027')
      line(c,x,y+7*w,x+4*w,y+3*w,'#ea8e35')
    }
  }
  // Keep the segment count fixed so every fork remains in its exact place
  // when the player reverses the turn.
  for(let i=0;i<3;i++) {
    const count=[248,94,263][i]
    const rng=dice(3394+i)
    const stage=smooth(.26,.96,p.open)
    for(let j=0;j<count;j++) {
      const u=j/count
      const {x,y}=branch(roots,p,i,u)
      const width=2+Math.floor((i+u)*2.62)
      const tint=Math.cos(u*13+j*.27)
      dot(c,x,y-1,'#1d1027',2,width+2)
      dot(c,x,y,tint>.48?'#52212a':'#391a28',2,width)
      dot(c,x,y+1,'#7e2c29',2,1+Math.floor(width*.22))
      dot(c,x,y,rng()>.25?'#ca6329':'#9d412a')
      if(j%5!==2)dot(c,x,y-1,tint>-.21?'#ffb745':'#ba6030',2)
      if(width>4) {
        const whorl=y+width*(.53+.13*Math.sin(j*.19)+.06*Math.cos(j*.42))
        dot(c,x,whorl,tint>.47?'#a33b24':'#712429',2)
        if(width>6)dot(c,x,whorl+2,'#231020',2)
      }
      if(j%31===8)halo(c,x,y,12,5,'#ff913c',.19*s.glow)
      if(j%23!==8)continue
      const dir=rng()<.45 ? -1 : 1
      const rise=(6+rng()*13)*stage
      const length=dir*(8+11*rng())*stage
      line(c,x,y,x+length*.48,y-rise*.31,'#54212f',2,2)
      line(c,x+length*.48,y-rise*.31,x+length,y-rise,'#33172c',1,2)
      line(c,x+length*.47,y-rise*.31,x+length,y-rise,'#ba5b31')
      const twig=(X:number,Y:number,n:number) => {
        const radius=4+stage*(2+i)
        for(let m=0;m<n;m++) {
          const dx=(rng()+rng()-1)*radius
          const dy=(rng()+rng()-1)*radius
          const u=X+dx+wind*.8, v=Y+dy
          const pale=rng()*6-dy
          dot(c,u,v,pale>3?'#6a3424':'#391c2c',2,2)
          dot(c,u,v-1,pale>4?'#c5772b':'#874024',2)
          if(pale>5)dot(c,u+1,v-2,i===1?'#ffb54f':'#ffcf61')
        }
      }
      twig(x+length,y-rise,12+i*4)
      if(i>0)twig(x+length*.53,y-rise*.41,8)
    }
  }
}

export function platform(c: Ctx, s: Moment, p: Stage) {
  const b = deck ??= layer(896,124)
  const station = props(s,3,true)
  c.save()
  c.translate(-Math.round(p.pan),0)
  c.globalAlpha*=1-smooth(.15,.64,p.open)
  drawNearPines(c,station)
  c.restore()
  growth(c,s,p)
  b.clearRect(0,0,896,124)
  b.save()
  b.translate(128,-236)
  drawPlatform(b,{...station,night:1-.52*p.open,lamp:1-p.open})
  drawFringe(b,{...station,night:1-.45*p.open})
  b.restore()
  c.save()
  const x = -128-Math.round(p.pan)
  c.translate(x,Math.round(p.plane(x,236)))
  c.transform(1,p.rise,0,p.height,0,0)
  // Continue the gravel into the newly exposed, cool-reflected foreground.
  wash(c,0,116,896,119,['#1e1429','#151026','#10142c'])
  c.imageSmoothingEnabled=true
  c.drawImage(b.canvas,0,0,896,124)
  c.restore()
  const bench=p.project(516,278,0)
  bench.y=p.plane(bench.x,278)
  if (bench.x < 750) {
    c.save()
    c.translate(Math.round(bench.x),Math.round(bench.y))
    c.scale(p.width,p.height)
    c.translate(-516,-278)
    drawWaitingBench(c,station)
    c.restore()
  }
  arcade(c,s,p)
}

export function guide(c:Ctx,s:Moment,p:Stage) {
  const amt=1-smooth(.02,.25,p.open)
  if (!amt) return
  const start=p.keys(4)
  const x=534, y=64
  c.save()
  c.globalAlpha*=amt*.65
  light(c,x,y,.93,s.glow,'#f9a956')
  if (p.open > 0) {
    const t=smooth(0,.25,p.open)
    for(let j=0; j<85*t;j++) {
      const u=j/85
      c.globalAlpha = Math.sin(Math.PI*(u+.05)) * amt*.7
      dot(c,mix(x,start.x,u),mix(y,start.y,u)-55*Math.sin(Math.PI*u),'#ffdaa1')
    }
  }
  c.restore()
}
