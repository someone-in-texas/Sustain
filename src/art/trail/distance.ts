import type { Age, Ctx, Walk } from '../types'
import { STAGE } from '../../game/map'
import { INK, LAMP, Plate, Random, mix, releaseImage, type Image, type Motif } from './brush'
import { drift, hash, smooth } from './route'
import { rock } from './earth'
import { florets, rushes, shrub, spruce, tussock } from './flora'
import { details } from './activity'

const width=384
const west=STAGE.station.min, east=STAGE.ridge.max

function cottage(p:Plate,r:Random,x:number,y:number,w:number) {
  const h=r.int(7,15)
  const peak=x+Math.floor(w*.32)
  const top=y-h, edge=top-r.int(5,10)
  p.rect(x,top,w,h,0x42233c)
  p.rect(x+Math.floor(w*.61),top,Math.floor(w*.39),h,0x512e47)
  p.rect(x+w-9,edge-2,4,7,0x271c31)
  p.poly(0x251b35,x-3,top+1,peak,edge,x+w-7,edge,x+w+2,top+1)
  p.poly(0x553449,peak+1,edge,x+w-7,edge,x+w+1,top-1,x+Math.floor(w*.58),top-1)
  p.line(peak,edge,x+w-7,edge,0xc77157)
  p.line(peak+2,edge+2,x+Math.floor(w*.58),top,0xa15657)
  p.line(x-2,top,peak,edge,0x703b4c)
  p.row(x,top,w,0x291930)
  for(let u=x+3;u<x+w-3;u+=r.int(6,8)) {
    const c=r.chance(.62) ? r.pick([0x1e7743f,0x1ffa841,0x1ffc265]) : 0x291831
    p.rect(u-1,top+2,5,5,0x28162a)
    p.rect(u,top+3,3,3,c)
    p.dot(u+1,top+3,0xaa4934)
    if(c & LAMP) p.dot(u,top+5,0x1ffdb8b)
  }
  p.row(x-1,y-1,w+1,0x22192d)
}

function slope(seed:number,age:Age,x:number) {
  const z=drift(seed^0x8324,x,926), roll=drift(seed^0xabd1,x,291)
  const rise = Math.pow(z*.8+roll*.2,1.6) * (age===1 ? 71 : 53)
  const distance=Math.max(west-x,x-east)
  const base=age===1?235:253
  return Math.round(274+(base-274-rise)*smooth((distance-62)/276))
}

/** At a bend on the high walk the pack trail doubles back twice on
 * the face below. Both turns share a signed address across cache joins. */
function switchback(p:Plate,r:Random,seed:number,wx:number,x:number,y:number) {
  const segment=Math.floor(wx/1174)
  const k=hash(seed,segment,0x127d)
  const start=segment*1174+151+k%292
  const length=142+hash(k,37)%178
  const offset=wx-start
  const t=offset/length
  const drop=11+hash(k,82)%7
  const lit=drift(seed^0x617c,wx,115)*.74+drift(seed^0x56be,wx,24)*.32
  const course=(v:number,top:boolean)=>{
    const y=Math.round(v)
    p.rect(x,y+1,1,3,0x261c34)
    p.dot(x,y+1,mix(0x39203b,0x89525c,lit))
    p.dot(x,y,mix(0x48263d,r.chance(.59)?0xad6661:0x895067,lit))
    if(r.chance(.14) && lit>.55) p.dot(x,y-1,0xe49a68)
    if(!top && ((wx%23)+23)%23===3) p.rect(x,y-4,1,5,0x472338)
  }
  if(offset<-7 || offset>=length+168 || k%6===1) {
    course(y,true)
    return
  }
  if(offset<0) {
    course(y,true)
    const z=Math.sqrt(1-(offset/7)**2)*3
    p.rect(x,y+drop+2-z,1,Math.ceil(2*z),0x653d50)
    course(y+drop+2-z,true)
    course(y+drop+2+z,false)
  } else if(t<1) {
    // Three narrow terraces, alternating their grade.
    course(y+3*t,true)
    course(y+drop+(8-drop)*t,true)
    course(y+drop+5+drop*t,false)
  } else {
    if(offset<length+7) {
      const z=Math.sqrt(1-((offset-length)/7)**2)*3
      p.rect(x,y+5-z,1,Math.ceil(2*z),0x653d50)
      course(y+5-z,true)
      course(y+5+z,false)
    }
    course(y+(drop*2+5)*(1-smooth((offset-length)/168)),false)
  }
}

function copse(p:Plate,seed:number,age:Age,left:number) {
  const r=new Random(hash(seed,left,age+0xd7))
  const level = (u:number) => slope(seed,age,left+u)
  const path = (u:number) => {
    const wx=u+left
    return Math.round(level(u)+10+drift(seed^0x3366,wx,135)*18)
  }
  for(let x=0;x<width;x++) {
    const y=level(x)
    const lane=path(x)
    const v = left+x
    const outline = Math.round(drift(seed^0xb351,v,23)*6)
    const rim = y + outline
    const c = mix(0x322141,0x643653,drift(seed^0xaa88,v,61))
    p.rect(x,rim,1,278-rim,c)
    const turf=mix(0x251932,0x492541,drift(seed^0xd19f,v,121))
    p.rect(x,rim+7,1,271-rim,turf)
    const roots=drift(seed^0x15b,v,38)*19
    p.rect(x,rim+7,1,roots,mix(c,turf,.76))
    p.row(x,rim,1,r.chance(.4)?0x633857:0x4d3355)
    if(r.chance(.16))p.row(x,rim-1,2,0x995863)
    for(let i=0;i<8;i++) {
      const vv=r.int(rim+2,268)
      p.row(x,vv,r.int(1,3),r.pick([0x4b2a45,0x41253f,0x271f3a,0x342340]))
    }
    if(age===1) switchback(p,r,seed,v,x,lane)
  }
  const ground=level(width/2)
  const abundance=drift(seed^0xbb7,left+width/2,617)
  const n=Math.round(abundance**1.8*18)
  for(let i=0;i<n;i++) {
    const x=r.int(15,width-16), y=level(x)+r.int(2,13)
    if(y>253) continue
    spruce(p,r,x,y,r.int(16,47),.27)
  }
  // A stand of inhabited foothill buildings. The summit trail stays empty.
  if (age!==1 && ground<251 && abundance<.73 && r.chance(age===3?.8:.44)) {
    const first=r.int(32,163)
    for(let j=0; j<r.int(2,5); j++) {
      const x=first+j*39, y=path(x)
      if(y<261) cottage(p,r,x,y,r.int(24,42))
    }
  }
  if(ground>259) return
  // A torn belt of tiny conifers marks the last drop before the trail.
  if(age===1) {
    for(let j=0;j<54;j++) {
      const x=r.int(5,378)
      const t=drift(seed^0x74c4,left+x,81)
      const h=Math.round(t*t*r.int(11,32))
      if(h>7) spruce(p,r,x,Math.min(269,path(x)+r.int(19,46)),h,.12)
    }
  }
  for(let j=0;j<Math.ceil(abundance*22);j++) {
    const x=r.int(19,width-18), y=path(x)+r.int(7,16)
    spruce(p,r,x,y,r.int(17,68),.14)
  }
}

function tracery(p:Plate,r:Random,age:Age) {
  const side=r.side()
  const start=side===1 ? 86:300
  const shade=age===3?0x261327:0x1d1328
  const leaves = age===3
    ? [0x1d1328,0x261327,0x512033,0x9b4428,0xe58522,0xffc742]
    : [0x130f23,0x211329,0x311d2c,0x623130,0xa3512d,0xf8a733]
  const height = r.int(15,33)
  const reach = r.int(111,182)
  const tip = start+side*reach
  const bend = Math.round(reach*.41)
  for(let i=0; i<12; ++i) {
    p.loop(i>8?INK:shade,start,-18+i,start+side*bend,height+i-8,tip,height+3+i*.28)
  }
  for(let k=0;k<18;k++) {
    const a=r.next(), x=start+side*(bend+a*(reach-bend)), y=height+a*9-5
    const lx=x+r.int(-57,51), ly=r.int(0,58)
    p.line(x,y,lx,ly,INK)
    p.line(x+1,y,lx,ly,shade)
    const size=r.int(7,26)
    p.oval(lx,ly,size*.8,size*.48,shade)
    for(let j=0;j<size*3;j++) {
      const angle=r.next()*Math.PI*2, d=Math.sqrt(r.next())*size
      const u=lx+Math.cos(angle)*d*1.26, v=ly+Math.sin(angle)*d*.75
      const warm = d>size*.72 && v>ly && r.chance(.6)
      const c = warm ? r.pick(leaves.slice(3)) : r.pick(leaves.slice(0,3))
      p.rect(u,v,r.int(1,5),r.int(2,4),c)
      p.row(u+1,v+3,2,c)
      if(warm&&r.chance(.2)) p.animate('leaf',u,v,3,r.next()*6,c)
      if(r.chance(.28))p.dot(u,v+6,c)
    }
  }
}

/** Patches of backlit seed heads and clumps of sedge in the very near
 * field. Leave the walk unobstructed, even at the foot of a dip. */
function sill(p:Plate,r:Random,age:Age) {
  const center=r.int(114,270)
  const width=r.int(52,106)
  const height=r.int(14,age===0?25:49)
  const base=age===2?373:366
  const count=width*(age===1?.48:1.33)
  const tilt=r.next()*2-1
  const gold=age===3?0xfb8e32:age===1?0xc68062:0xd18d47
  const violet=age===3?0x481e32:age===2?0x201932:0x24132a
  const ink=age===2?0x130f25:0x181027
  const key=r.int(0,9312)
  for(let j=0;j<count;j++) {
    const a=r.next()*2-1
    const x=Math.round(center+a*width)
    const z=(1-Math.abs(a))**.42
    const h=Math.min(base-303,Math.round(height*z*(.53+.48*drift(key,x,33)+r.next()*.53)))
    const y=base-h
    const dx=Math.round(tilt*h*.32+r.int(-13,14))
    const lean=(x:number,f:number)=>Math.round(x+dx*f*f)
    const c=r.chance(.33)?violet:ink
    if(age===1 && j<2 && h>17)rock(p,r,x,365,r.int(21,46),h,true)
    for(let v=Math.max(y,295);v<=360;v++) {
      const f=(base-v)/h
      p.row(lean(x,f),v,Math.max(1,Math.round(3*(1-f))),c)
    }
    const head=lean(x,1)
    if(y<295 || y>357)continue
    if(age===2 && r.chance(.18)) {
      p.rect(head-1,y-14,4,15,ink)
      p.rect(head,y-13,2,12,0x582d3b)
      p.line(head,y-19,head,y-13,violet)
      p.row(head,y-14,2,gold)
    } else if(r.chance(.25)) {
      if(j%6===1) p.animate('weed',x,base,h,r.next()*6,gold)
      else {
        const side=dx>0 ? 1:-1
        for(let k=0;k<r.int(3,8);k++){
          p.row(head+Math.round(k*.51)*side,y-k,2,c)
          if(r.chance(.46))p.dot(head+Math.round(k*.51)*side+1,y-k,gold)
        }
      }
    } else if(age===3 && r.chance(.53)) {
      p.poly(c,head,y+3,head+r.int(-11,4),y-7,head+7,y-2,head+2,y+2)
      if(r.chance(.6))p.row(head+3,y-3,3,gold)
    }
  }
}

function verge(p:Plate,seed:number,age:Age,left:number) {
  const r=new Random(hash(seed,left,age+0x354c))
  const d=Math.max(west-left-width,left-east)
  const dense=drift(seed^0x85fa,left+width/2,513)
  if (d>590 && dense>.51 && r.chance([.52,.08,.24,.65][age])) tracery(p,r,age)
  // A near bank, separated from the walking surface. Keep long stretches of
  // unframed air on the ridge and leave the far-water reflection exposed.
  const n = Math.ceil((.14+1.49*dense)*r.int(1,4))
  for(let j=0;j<n;j++) {
    const x=r.int(39,width-40)
    const base=age===0?363:349
    const y=base+r.int(-6,11)
    const h=r.int(8,age===0?18:34)
    if(r.chance(.44) && age!==2) {
      rock(p,r,x,y,r.int(16,39),h,true)
      if(r.chance(.52)) shrub(p,r,x-11,y,Math.round(h*.84),age===3)
    }
    if(age===2 && r.chance(.74)) rushes(p,r,x,y,r.int(17,46))
    for(let i=0; i<r.int(4,11); i++) {
      const u=x+r.int(-23,25), v=y+r.int(-4,5)
      tussock(p,r,u,v,r.int(14,30),r.chance(.21),r.chance(.28))
      if (age!==2&&r.chance(.25)) florets(p,r,u,v,r.pick([0,1,2,2,3]),r.int(16,27),true)
    }
    if (age!==0) {
      rock(p,r,x-11,y+14,23,11)
      rock(p,r,x+19,y+15,12,8)
      for(let k=0;k<5;k++) tussock(p,r,x+r.int(-26,24),y+12,r.int(9,21))
    }
  }
  if(d>230 && r.chance(.09+dense*.81))sill(p,r,age)
}

interface Footage { image:Image; motifs: Motif[] }
const near=new Map<number,Footage>(), middle=new Map<number,Footage>()

export function resetDistances() {
  for(const cache of [near,middle]) {
    for(const layer of cache.values()) releaseImage(layer.image)
    cache.clear()
  }
}
export function traverse(c:Ctx,s:Walk,front:boolean) {
  const wx=Math.round(s.camera)
  if((wx>=west && wx+640<=east) || (s.age===2&&!front)) return
  const delta=wx<west? Math.min(0,wx+640-west) : Math.max(wx-east,0)
  const speed = s.reduced?0:(front?.145:-.37)
  const camera=wx+Math.round(delta*speed*smooth(Math.abs(delta)/688))
  const origin=wx<west?west:east
  const cache=front?near:middle
  const opacity=c.globalAlpha
  let x=origin+Math.floor((camera-origin)/width)*width
  while(x<camera+640) {
    if(x<west||x>=east) {
      let layer=cache.get(x)
      if (!layer) {
        const plate=new Plate(width,360)
        if(front) verge(plate,s.seed,s.age,x)
        else copse(plate,s.seed,s.age,x)
        layer={ image:plate.expose(), motifs:plate.motions }
        if(cache.size>=6) {
          const oldest=cache.keys().next().value!
          releaseImage(cache.get(oldest)!.image)
          cache.delete(oldest)
        }
      } else cache.delete(x)
      cache.set(x,layer)
      const {sheet,top,height}=layer.image, u=x-camera
      if(s.night<1)c.drawImage(sheet,0,0,width,height,u,top,width,height)
      if(s.night>0) {
        c.globalAlpha=opacity*s.night
        c.drawImage(sheet,0,height,width,height,u,top,width,height)
        c.globalAlpha=opacity
      }
      if(front) details(c,s,layer.motifs,u)
    }
    x+=width
  }
}
