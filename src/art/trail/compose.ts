import type { Age } from '../types'
import { STAGE } from '../../game/map'
import { Plate, Random, type Image, type Motif, INK, LAMP } from './brush'
import { paintPath, paintTracks, rock, scuffs } from './earth'
import { baysFor } from './bays'
import { harbour, shallows } from './harbour'
import { aspen, florets, rushes, shrub, spruce, tussock } from './flora'
import { dapple, landscape } from './groves'
import { landmark } from './landmarks'
import { fence, lantern, porch, telegraph } from './shelter'
import { crossing, inlet, shore, shoreGrasses } from './water'
import { describe, GAPS, hash, STRIP, trailY, type Strip } from './route'

interface Span { start: number, w: number, town: boolean }
export interface Painting extends Span {
  scene?: Strip
  plate: Image
  motions: Motif[]
  perch: number
}

const stages = Object.values(STAGE)
const west = STAGE.station.min, east = STAGE.ridge.max

export function spanAt(x:number): Span {
  if (x < west || x >= east) {
    const origin = x < west ? west : east
    return { start: origin + Math.floor((x-origin)/STRIP)*STRIP, w: STRIP, town: false }
  }
  for (let i=0;i<stages.length;i++) {
    const stage = stages[i]
    if (x < stage.min) return { start: GAPS[i-1], w: STRIP, town: false }
    if (x < stage.max) {
      const start = stage.min + Math.floor((x - stage.min) / STRIP) * STRIP
      return { start, w: Math.min(STRIP,stage.max-start), town: true }
    }
  }
  throw Error('Invalid trail coordinate')
}

function cairn(p:Plate,r:Random,x:number,y:number) {
  let top=y
  for(let j=0; j<6; ++j) {
    const h=r.int(4,8)
    rock(p,r,x+r.int(-3,3),top,Math.floor(23-j*3.3),h,j===0)
    top-=h-1
  }
  if(r.chance(.37)) {
    p.rect(x,top-21,2,24,INK)
    p.animate('ribbon',x+1,top-19,22,r.next()*6,0xcc4236)
  }
}

function highTrees(p:Plate,r:Random,scene:Strip,y:number) {
  const kind=scene.kind
  const dense = kind==='fir' || kind==='birch'
  const fringe = kind==='willow' || kind==='flowers'
  const overhang = r.chance(.5)
  const pos = (limit:number) => r.int(limit,255-limit)
  if (dense || fringe) {
    for (let k=0;k<(dense?8:3);k++) {
      const x=pos(23)
      const h=r.int(28,83)
      spruce(p,r,x,y,h,.12+r.next()*.11)
    }
  }
  if (kind==='fir') {
    const count = 2+Math.floor(scene.depth*4)
    for(let j=0; j<count; ++j) {
      const h=r.int(116,251)
      const margin=Math.round(h*.23)
      const x=margin + Math.round((255-2*margin) * ((j+r.next()*.8)/count))
      spruce(p,r,x,y,h)
    }
    if(r.chance(.3)) aspen(p,r,pos(49),y,r.int(86,154))
  } else if (kind==='birch') {
    const n=r.int(2,4)
    for(let j=0;j<n;j++) {
      const x=64 + Math.round(133*(j+r.next()*.75)/n)
      aspen(p,r,x,y,r.int(119,232),true)
    }
  } else if (kind==='willow') {
    aspen(p,r,overhang?80:172,y,r.int(99,156),false)
    if(r.chance(.52)) spruce(p,r,overhang?210:47,y,r.int(53,113))
  } else if (kind==='porch') {
    spruce(p,r,29,y,r.int(82,148))
    spruce(p,r,207,y,r.int(115,192))
  } else if (kind==='trestle') {
    const x=scene.gap?78:38
    if(r.chance(.6)) spruce(p,r,overhang?x:255-x,y,r.int(69,137))
  } else if (kind==='talus') {
    for(let j=0;j<r.int(3,7);j++) spruce(p,r,pos(33),y,r.int(26,71),.11)
  } else if (kind==='cliff' && r.chance(.3)) {
    spruce(p,r,pos(61),y,r.int(63,100))
  }
}
function barrier(p:Plate,x:number,y:number) {
  p.rect(x-2,y-83,6,87,INK)
  p.rect(x-1,y-82,3,86,0x753843)
  p.line(x+2,y-81,x+2,y-7,0xc6684c)
  p.row(x-2,y-83,6,0xfcab57)
  p.rect(x-4,y-79,27,4,0x362237)
  p.row(x-3,y-79,26,0xe28048)
  p.line(x+3,y-65,x+14,y-76,0x1e1328)
  p.line(x+3,y-64,x+14,y-75,0x693441)
  lantern(p,x+16,y-77,5)
}
type Pole = { x:number, y:number, h:number }
function pole(seed:number,age:Age,start:number): Pole | undefined {
  if (age!==0 || (start>=west && start<east)) return
  const s=describe(seed,age,start)
  if (!s.poles) return
  const rng=new Random(hash(s.seed,72))
  const occupied=['porch','tank','bicycle','trestle'].includes(s.kind)
  const x=start+(occupied ? (rng.chance(.5)?30:226) : rng.int(58,196))
  return {x,y:trailY(seed,age,x)-12,h:rng.int(127,186)}
}
function lines(p:Plate,seed:number,age:Age,start:number) {
  if(age!==0) return
  const list:Pole[]=[]
  for(let i=-2;i<3;i++) {
    const q=pole(seed,age,start+STRIP*i)
    if (q) list.push(q)
  }
  for(let i=1;i<list.length;i++) {
    const a=list[i-1], b=list[i]
    if(b.x-a.x>718) continue
    const depth=Math.round((b.x-a.x)*.065)
    for(const [shift,hook,slack] of [[-23,1,0],[13,2,4],[23,18,1]]) {
      for(let x=0; x<p.w; ++x) {
        const t=(x+start-a.x-shift)/(b.x-a.x)
        if(t<0||t>1) continue
        const y=a.y-a.h+hook+(b.y-b.h-a.y+a.h)*t+4*(depth+slack)*t*(1-t)
        p.dot(x,y,0x22162e)
      }
    }
  }
}

function bank(p:Plate,r:Random,seed:number,age:Age,strip:Strip,open:boolean) {
  const {kind, gap, start}=strip
  const at = (u:number) => trailY(seed,age,start+u)-12
  const thick = (kind==='fir'||kind==='birch'||kind==='willow')
  if(!gap) lines(p,seed,age,start)
  if(!open)highTrees(p,r,strip,at(128)+6)
  // Keep architecture separate from recurring scenic items.
  if (kind==='porch') porch(p,r,r.int(118,137),at(128))
  landmark(p,new Random(hash(strip.seed,101)),kind,at(128))
  if (kind==='cliff') {
    const x=r.int(50,177)
    if (gap || r.chance(.46)) fence(p,r,44,at(128),162,r.chance(.38))
    if (gap || r.chance(.21)) barrier(p,x,at(x))
  }
  if (kind==='talus' || kind==='cliff') {
    const a = r.chance(.5) ? 44 : 184
    for(let i=0; i<9; ++i) {
      const x = a+r.int(-18,30)
      rock(p,r,x,at(x),r.int(9,26),r.int(8,kind==='talus' ? 36 : 23),r.chance(.3))
    }
    if (r.chance(kind==='talus'?.79:.17)) cairn(p,r,256-a,at(256-a))
  }
  const mast=pole(seed,age,start)
  if (mast) telegraph(p,r,mast.x-start,mast.y,mast.h)
  if (kind==='flowers' && gap) {
    fence(p,r,49,at(128),145,true)
    barrier(p,72,at(72))
  }
  if (kind==='reed' || kind==='water' || kind==='dock') {
    const n = kind==='reed' ? r.int(4,9) : r.int(1,3)
    for(let j=0;j<n;j++) {
      const x=r.int(12,244)
      if(kind==='dock'&& x>56 && x<204) continue
      rushes(p,r,x,at(x),r.int(23,52))
    }
  }
  if (kind==='fir' && r.chance(.31)) {
    const x=r.int(49,148)
    p.line(x,at(x)-18,x+46,at(x)-4,0x713c39)
    for(let i=0;i<8;i++) p.line(x,at(x)-16+i,x+62,at(x)-7+i, i<2 ? 0x715046:0x312036)
    p.oval(x+62,at(x)-4,3,4,0xab724d)
    p.oval(x+62,at(x)-4,2,2,0x6e4341)
  }
  const shrubs = thick ? r.int(4,9) : r.int(1,5)
  for(let j=0; j<shrubs; j++) {
    const x=r.int(gap?46:19,gap?208:236)
    if ((kind==='porch'||kind==='trestle') && x>47 && x<208) continue
    const h=r.int(8,thick?31:17)
    shrub(p,r,x,at(x),h,r.chance(age===3?.54:.17))
  }
  if(kind==='fir'||kind==='willow'||kind==='porch') {
    for(let j=0;j<r.int(1,3);j++) {
      p.animate('insect',r.int(48,213),at(128)-r.int(8,48),r.int(6,20),r.next()*6)
    }
  }
}

function garden(p: Plate, r: Random, seed:number, age:Age, strip:Strip) {
  const {kind,start}=strip
  const wood = kind==='trestle'||kind==='dock'
  const grove = kind==='birch'||kind==='fir'||kind==='porch'
  for(let j=0; j<40; ++j) {
    const x=r.int(0,255), v=trailY(seed,age,start+x)
    if(wood && x>20 && x<236) continue
    const rear = r.chance(.53)
    const y=v+(rear ? r.int(-13,-10) : r.int(19,29))
    const h=rear ? r.int(5,12) : r.int(5,16)
    tussock(p,r,x,y,h,r.chance(.25),j%5===0)
  }
  // A bank of flowers reads as a color family with occasional outliers.
  const family = r.pick([0,0,1,2,2,3,4])
  const groups = kind==='flowers' ? r.int(5,8) : kind==='glade' ? r.int(3,5) : grove ? r.int(1,4) : r.int(0,3)
  for(let j=0;j<groups;j++) {
    const u=r.int(14,240)
    if(wood && u>20 && u<236) continue
    const y=trailY(seed,age,start+u)+(r.chance(.57) ? -12 : 23)
    const n=r.int(2,5), color=r.chance(.39)?r.int(0,4):family
    for(let i=0; i<n; i++) {
      const x=u+r.int(-12,14)
      tussock(p,r,x,y,8,true,false)
      florets(p,r,x,y,color,r.int(8,17),i===0)
    }
    if(j%3===1) p.animate('insect',u,y-23,10,r.next()*6)
  }
  if (age===2 && !strip.gap) shoreGrasses(p,r,seed,start)
  if (kind==='birch' || kind==='willow') {
    for(let i=0;i<r.int(5,12);++i) {
      const u=r.int(6,248),v=trailY(seed,age,start+u)+r.int(-8,16)
      p.row(u-1,v,5,0x653244)
      p.row(u,v-1,3,r.pick([0xffb545,0xff8f33,0xd55032]))
      p.dot(u+2,v-2,0xfdd673)
    }
    p.animate('wisp',r.int(62,185),r.int(126,213),r.int(2,4),r.next()*6)
  }
}
/** The rails leave the station straight beneath a passing car. A high
 * shoulder of ballast hides the cutting before motel ground resumes. */
function berm(p:Plate,r:Random) {
  for(let u=170;u<256;u++) {
    const v=Math.round(366-Math.min(1,(u-170)/63)*55)+r.int(-2,3)
    p.rect(u,v,1,360-v,0x251831)
    p.rect(u,v+1,1,r.int(1,5),0x633348)
  }
  for(let i=0;i<64;i++) {
    const u=r.int(178,261)
    const v=Math.round(369-Math.min(1,(u-175)/56)*49)+r.int(-2,31)
    rock(p,r,u,v,r.int(4,15),r.int(4,12),r.chance(.36))
    if(r.chance(.53)) tussock(p,r,u,v+3,r.int(6,19),false,r.chance(.35))
  }
  for(let i=0;i<7;i++) {
    const u=r.int(199,244)
    const v=Math.round(368-Math.min(1,(u-175)/56)*49)+r.int(4,14)
    florets(p,r,u,v,0,r.int(14,27),i%2===1)
  }
}

/** A look-ahead plate is painted in passes. Synchronous seeks exhaust
 * the same iterator in one go, keeping either path byte-for-byte equal. */
export function* compose(seed:number,age:Age,span:Span): Generator<void,Painting> {
  const {start,w,town}=span
  const p = new Plate(w,360)
  if (town) {
    paintPath(p,seed,age,start,true)
    return { ...span, plate:p.expose(), motions:p.motions,perch:0 }
  }
  const scene=describe(seed,age,start)
  const r=new Random(scene.seed)
  const bays=age===2 && !scene.gap ? baysFor(seed,start) : []
  if (age===2 && !scene.gap) {
    shore(p,r,seed,start)
    if(bays.length) {
      const reflected=p.motions.map(m=>p.sample(m.x,m.y))
      for(const b of bays) harbour(p,start,b)
      // A near wall can occlude a glint that belonged to the far bank.
      for(let j=reflected.length-1;j>=0;--j) {
        const m=p.motions[j]
        if(m.kind==='rill' && reflected[j]!==p.sample(m.x,m.y))p.motions.splice(j,1)
      }
    }
  }
  if(!scene.gap) landscape(p,seed,age,start)
  yield
  const view=bays.some(b=>Math.abs(start+128-b.landing)<242)
  bank(p,r,seed,age,scene,view)
  yield
  paintPath(p,seed,age,start,false)
  scuffs(p,seed,age,scene)
  if(age===2 && !scene.gap) {
    inlet(p,r,seed,start)
    for(const b of bays) shallows(p,start,b)
  }
  if(scene.kind==='trestle'||scene.kind==='dock') crossing(p,r,seed,age,start,scene.kind==='dock')
  garden(p,r,seed,age,scene)
  if (scene.rail) paintTracks(p,seed,age,start)
  if(scene.gap && scene.rail) berm(p,r)
  yield
  if(!scene.gap) dapple(p,seed,age,start)
  if(bays.length) {
    // Skip light from a window behind another roof, tree or paddle box.
    for(let j=p.motions.length-1;j>=0;--j) {
      const m=p.motions[j]
      if(m.kind!=='light')continue
      let open=false
      for(let u=m.x-3;u<=m.x+3 && !open;u++)for(let v=m.y-3;v<=m.y+3;v++) {
        if(p.sample(u,v)&LAMP)open=true
      }
      if(!open)p.motions.splice(j,1)
    }
  }
  yield
  for(const m of p.motions) {
    if(m.kind==='light' && m.size>=22 && m.y>=186 && m.y<=259) {
      p.animate('pool',m.x,trailY(seed,age,start+m.x),0,m.phase)
    }
  }
  const perch = trailY(seed,age,start+128)-10
  return { ...span, scene, plate:p.expose(), motions:p.motions, perch }
}
