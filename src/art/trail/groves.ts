/**
 * Longer changes of scale between the little places on foot. Trees on the
 * cutting are addressed by trunk, so a branch crossing a seam has exactly the
 * same gesture when either of its two plates is painted first.
 */
import type { Age } from '../types'
import { Plate, Random, mix, INK } from './brush'
import { aspenShades, crown, leafyShades, shrub, spruce } from './flora'
import { clamp, drift, hash, shelter, smooth, trailY } from './route'

function undergrowth(p:Plate,seed:number,age:Age,start:number,cell:number,kind:'spruce'|'aspen'|'inlet') {
  const r=new Random(hash(seed,cell,0xe431))
  const x=cell*21+r.int(2,18)
  const q=shelter(seed,age,x)
  if(q.level<=.04 || q.kind!==kind)return
  const cool=kind==='inlet'
  const v=cool?211:266
  const depth=drift(seed^0x61d54,x,179)
  const u=x-start
  const wave=drift(seed^0x8d5,x,77)
  const h=Math.round(q.level*(r.int(64,155)+123*depth+wave*67)*(cool?.62:1))
  if(h<12)return
  const color=mix(cool?0x2f1d39:0x291c39,cool?0x80607a:0x865168,r.next()*.36+depth*.26)
  const warm=mix(color,0xc26b69,.29)
  const toward=r.side()
  const lean=r.int(-6,8)
  const width=r.next()*.1+.14
  const edge=r.next()*.42+.53
  p.line(u+lean,v-h,u,v,color)
  let bough=2, tip=0
  for(let j=0;j<h;j++) {
    const fraction=j/h
    const mid=u+Math.round((1-fraction)*lean)
    const y=v-h+j
    if(j>=bough) {
      bough=j+r.int(3,8)
      tip=r.next()*.4+.66
    }
    const reach=fraction*(h*width+1)
    const branch=tip*(1-.045*(bough-j))
    const a=Math.round(mid-reach*edge*(branch+r.next()*.24))
    const b=Math.round(mid+reach*(branch+r.next()*.21))
    p.row(a,y,b-a+1,color)
    if(j<bough-1 && r.chance(.28)) {
      const u=toward>0?b:a
      p.line(u,y,u+toward*r.int(1,5),y-3,color)
    }
    if(r.chance(.42)) {
      const x=toward>0?b-r.int(0,4):a
      p.row(x,y,r.int(1,4),warm)
    }
  }
  if(cool) {
    // Dark fingers of fir appear upside down on the bay.
    const n=Math.min(56,Math.round(h*.58))
    const reflected=mix(color,0x564470,.38)
    for(let j=0;j<n;++j) {
      const reach=(n-j)*.4
      if(r.chance(.54)) p.row(u-reach+r.int(-4,4),v+j,reach*2,reflected)
    }
  }
}
function woods(p:Plate,seed:number,age:Age,start:number,cell:number,kind:'spruce'|'aspen'|'inlet') {
  const id=hash(seed,cell,0x42ca)
  const r=new Random(id)
  const far=kind==='inlet', white=kind==='aspen'
  const wx=cell*73+r.int(8,64), x=wx-start
  const q=shelter(seed,age,wx)
  if(q.level<=.04||q.kind!==kind || (far&&r.chance(.46)))return
  const y=trailY(seed,age,wx)-7
  const h=q.level*r.int(far?137:268,far?237:465)
  if(h<27 || (x<-126||x>384))return
  if(h<126 || far) {
    spruce(p,r,x,y,Math.min(180,h),.07)
    return
  }
  const sw=r.int(-28,24)
  const sz=r.int(5,12)
  const base=y-h
  const treeX=(v:number)=>Math.round(x+sw*(y-v)/h+3*Math.sin(v*.028+cell%18))
  const sides=white?[0x241932,0x4d2c46,0x905666,0xd69773,0xf5b478]
    :[0x18132a,0x2d1b34,0x442437,0x663543,0xaf5945]
  // One face is warm. Growth changes the width of each line of bark.
  for(let v=Math.max(0,Math.floor(base));v<=y;v++) {
    const f=(v-base)/h, w=Math.round(sz*(.14+f*.93)+Math.max(0,(v-y+20)*.31))
    const u=treeX(v), glow=Math.sin(v*.13+cell%7)*.5+.5
    p.row(u-w-1,v,w*2+2,sides[0])
    p.row(u-w*.64,v,w*1.64,sides[1])
    p.row(u+w*.21,v,w*.67,sides[2])
    p.row(u+w*.7,v,w*.31,sides[3])
    if(r.next()<glow*.83)p.dot(u+w,v,sides[4])
    if(r.chance(.28))p.row(u-w,v,r.int(1,Math.max(1,w)),sides[0])
    if(r.chance(.21))p.row(u,v,r.int(1,Math.max(1,w)),sides[1])
    if(r.chance(.33))p.dot(u+w*.54,v,sides[3])
  }
  // Broken boughs, spars and interlocked crowns.
  const colors=white?r.pick(aspenShades):r.pick(leafyShades)
  for(let j=0;j<14;j++) {
    const v=Math.round(Math.max(base+5,5)+r.next()*Math.min(h*.65,y-46))
    if(v>227)continue
    const u=treeX(v), dir=r.side(), reach=r.int(9,62)
    const a=u+dir*reach, b=v-r.int(14,47)
    const kneeX=u+dir*reach*.42, kneeY=v-r.int(2,16)
    for(let i=0;i<(reach>30?5:2);i++) {
      p.loop(i===0?sides[2]:sides[0],u,v+i,kneeX,kneeY+i,a,b)
    }
    p.line(kneeX,kneeY,kneeX+dir*r.int(3,17),kneeY-r.int(8,27),INK)
    if((reach>27 || white) && a>-36 && a<p.w+36) {
      const leaves=new Random(hash(id,j,0xf567))
      crown(p,leaves,a,b,leaves.int(9,27),leaves.int(7,17),colors,leaves.next()*.65-.24,false)
    }
  }
  const top=Math.ceil(Math.max(-5,base))
  const upper=treeX(top)
  for(let k=0;k<9;k++) {
    const u=upper+r.int(-34,35),v=top+r.int(-15,49)
    p.line(upper,top+30,u,v,INK)
    if(u>-38 && u<p.w+38) {
      const leaves=new Random(hash(id,k,0x284a))
      crown(p,leaves,u,v,leaves.int(15,28),leaves.int(10,23),colors,leaves.next()*.68-.15,false)
    }
  }
  for(let k=0;k<5;k++) {
    const u=treeX(y)+r.side()*r.int(8,37)
    p.poly(sides[1],treeX(y-14),y-22,treeX(y),y,u,y-4)
    p.line(treeX(y-9),y-12,u,y-4,sides[3])
  }
}

/** A cutting is built in shelves. Buttresses tilt against one another,
 * each with its own ledges and slivered, west-facing lip. */
function spur(p:Plate,seed:number,age:Age,start:number,cell:number,foot:boolean) {
  const scale=foot?36:49
  const id=hash(seed,cell,foot?0x7137:0x4e91)
  const r=new Random(id)
  const wx=cell*scale+r.int(4,scale-5)
  const q=shelter(seed,age,wx)
  if(q.kind!=='stone' || q.level<.028)return
  const base=trailY(seed,age,wx)-6
  const tall=92+drift(seed^0x82f,wx,201)*125+drift(seed^0x42a,wx,78)*43
  const h=Math.round(q.level*(foot?tall*r.next()*.37+8:tall+r.int(-20,10)))
  if(h<9)return
  const dark=[0x1e172b,0x291931,0x342036,0x43263c,0x522d42,0x67384b,0x864154,0xa95955,0xd17459,0xf99766]
  const pale=[0x1d152d,0x271930,0x312038,0x44283e,0x563147,0x6a4050,0x865061,0xa66168,0xce775f,0xf99d69]
  const tone=r.pick([dark,pale])
  const col=(i:number)=>tone[Math.min(9,Math.max(0,i))]
  const w=r.int(foot?24:42,foot?53:83)
  const top=base-h
  const thrust=r.next()*.37-.19
  const color=r.int(0,2)
  const left=r.int(13,53), right=r.int(3,27)
  const slope=r.int(5,Math.max(6,Math.min(26,Math.round(h*.28))))
  const peak=r.next()*.67+.13
  const width=r.next()*.51+.11
  const capL=wx-start-w*.34, capR=wx-start+w*.35
  const cap=(u:number)=> {
    const f=clamp((u-capL)/(capR-capL))
    const a=Math.max(.04,peak-width*.6),b=Math.min(.95,peak+width*.83)
    const fraction=f<a?f/a:f>b?(1-f)/(1-b):1
    const chip=(drift(id,u+start,5)-.5)*5+(drift(id^0x884,u+start,16)-.5)*8
    return Math.round(top-slope*fraction*(1.24-f*.48)+chip)
  }
  const lips=mix(col(8),0xffc56a,r.next()*.62)
  // A few stunted trees and bristles growing in the fractures.
  if(!foot && h>48 && r.chance(.29)) {
    const n=r.int(1,4)
    for(let j=0;j<n;j++) {
      const u=r.int(capL+2,capR-1)
      spruce(p,r,u,Math.max(0,cap(u))+3,r.int(25,75),.16+r.next()*.11)
    }
  }
  if(r.chance(.37))for(let i=0;i<w*.7;++i) {
    const u=r.int(capL,capR)
    const v=cap(u)
    const k=r.int(2,7)
    p.line(u,v+3,u+r.int(-1,3),v-k,0x47243a)
    if(r.chance(.7))p.dot(u,v-k,mix(0x9e6f36,0xffb75b,r.next()))
  }
  // Each break displaces the next stratum. No line runs continuously
  // across the formation or aligns to a plate boundary.
  let step=0, shift=0, next=r.int(16,47), ledge=0
  const joint=r.int(-9,9)
  for(let j=0; j<h; j++) {
    if(j===next) {
      next=j+r.int(19,67)
      shift+=r.int(-6,7)
      step=r.int(-1,1)
      ledge=5
    }
    const z=j/h
    const y=top+j
    const curve=drift(id,j,27)-.5
    const cx=Math.round(wx-start+thrust*j+shift+curve*9)
    const radius=w*(.58+z*.53)
    const a=Math.round(cx-radius*(.61+.39*Math.min(1,j/left))+r.int(-1,1))
    const b=Math.round(cx+joint*(1-z)+curve*7)
    const c=Math.round(cx+radius*(.31+.38*drift(id^0x8547,j,39))+r.int(-1,1))
    const d=Math.round(cx+radius*(.63+.37*Math.min(1,j/right))+r.int(-1,1))
    const light=Math.round(3.49-3.43*z)+step+(foot?-1:0)
    const shade=ledge>2?-1:ledge===2?1:0
    const lightA=light+shade+color-2
    const lightB=light+shade+color
    const lightC=light+shade+color+1
    p.row(a,y,d-a+1,col(lightA))
    p.row(a+1,y,b-a,col(lightA+Math.round(drift(id^0x3ff,j,13))))
    p.row(b,y,c-b,col(lightB))
    p.row(c,y,d-c,col(lightC))
    if(j>8) {
      const crag=Math.round(a+(b-a)*(.23+drift(id^0x1484,j,26)*.68))
      p.row(crag,y,Math.floor((b-a)*.21),col(lightA-1))
      p.row(b-r.int(1,2),y,r.int(1,3),col(lightA-2))
      if(r.chance(.42))p.dot(b+1,y,col(lightB+1))
      if(r.chance(.56))p.row(c,y,r.int(1,3),col(lightC+1))
      if(ledge>0) p.row(d-r.int(2,8),y,r.int(2,5),col(lightC-2))
    }
    const m=r.int(4,10)
    for(let k=0;k<m;++k) {
      const u=r.int(a,d)
      const value=u<b?lightA:u<c?lightB:lightC
      const i=col(value+r.int(-2,1))
      p.row(u,y,r.int(1,3),i)
      if(j>4&&r.chance(.62))p.dot(u,y-1,i)
    }
    if(r.chance(.4))p.dot(d,y,col(lightC+2))
    if(ledge>0)ledge--
  }
  // Angled cap overhang, fissured and fringed with lichen.
  const lipL=Math.round(capL),lipR=Math.round(capR)
  for(let u=lipL;u<lipR;u++) {
    const v=Math.min(top+1,cap(Math.min(capR,Math.max(capL,u)))+r.int(-1,1))
    const lichen=r.chance(.31)
    const active=mix(p.sample(u,top+3)||col(4),p.sample(u,top+6)||col(4),.5)
    const pale=mix(active,col(8),r.next()*.17+.1)
    for(let j=top+2; j>=v;j--) {
      const step=drift(id^0x8484,start+u+j*.29,13)
      const a=p.sample(u,top+1+Math.floor((top-j+12)*.62))||active
      const side=step+r.next()*.54>.77?pale:active
      p.dot(u,j,mix(a,side,r.next()*.5+.21))
    }
    p.rect(u,v,1,r.int(1,4),lichen?0x76513a:mix(pale,col(8),.22))
    p.dot(u,v-1,lichen?0xb27844:r.chance(.28)?lips:pale)
  }
  if(foot && r.chance(.37)) {
    const a=r.int(lipL+4,lipR-4)
    shrub(p,r,a,cap(a)+4,r.int(6,19),false)
  }
}

function granite(p:Plate,seed:number,age:Age,start:number) {
  for(let u=0;u<p.w;u++) {
    const wx=start+u,q=shelter(seed,age,wx)
    if(q.kind!=='stone'||!q.level)continue
    const y=Math.round(270-q.level*(76+drift(seed^0x82f,wx,201)*118+drift(seed^0x42a,wx,78)*35))
    const t=drift(seed^0x5486,wx,17)*.16+drift(seed^0x845f,wx,63)*.22
    p.rect(u,y,1,273-y,mix(0x2c1830,0xbd7765,t))
    const spikes=drift(seed^0x9e,wx,13)*drift(seed^0x551,wx,26)
    p.rect(u,y-spikes*44,1,44,0x342139)
  }
  for(let k=Math.floor((start-28)/26);k<=Math.floor((start+p.w+28)/26);k++) {
    const r=new Random(hash(seed,k,0x5412))
    const wx=k*26+r.int(2,24)
    const q=shelter(seed,age,wx)
    if(q.kind!=='stone'||q.level<.25||!r.chance(.78)) continue
    const y=270-q.level*(75+drift(seed^0x82f,wx,201)*118+drift(seed^0x42a,wx,78)*35)
    spruce(p,r,wx-start,y,Math.round(q.level*r.int(47,107)),.17)
  }
  for(let k=Math.floor((start-187)/49); k<=Math.floor((start+p.w+187)/49);k++)
    spur(p,seed,age,start,k,false)
  for(let k=Math.floor((start-112)/36); k<=Math.floor((start+p.w+112)/36);k++)
    spur(p,seed,age,start,k,true)
}

export function landscape(p:Plate,seed:number,age:Age,start:number) {
  const q=shelter(seed,age,start+128)
  if(!q.level && !shelter(seed,age,start).level && !shelter(seed,age,start+255).level) return
  if(q.kind==='stone') granite(p,seed,age,start)
  else {
    for(let k=Math.floor((start-110)/21); k<=Math.floor((start+366)/21); k++) undergrowth(p,seed,age,start,k,q.kind)
    for(let k=Math.floor((start-132)/73);k<=Math.floor((start+388)/73);k++) woods(p,seed,age,start,k,q.kind)
  }
}

/** Pools where the low sun clears the trees fall across the entire stage.
 * Sample the ground in global coordinates so shadows cross plate joins. */
export function dapple(p:Plate,seed:number,age:Age,start:number) {
  if(!shelter(seed,age,start).level && !shelter(seed,age,start+255).level) return
  const beams:number[]=[]
  for(let i=0;i<p.w+124;i++) {
    const w=start+i
    const shaft=drift(seed^0x18f,w,58)
    const speckle=drift(seed^0xf32,w,11)
    beams.push(smooth((shaft*.77+speckle*.23-.37)*2.4))
  }
  for(let x=0;x<p.w;x++) {
    const q=shelter(seed,age,start+x)
    if(!q.level || q.kind==='inlet')continue
    const k=q.level*(q.kind==='stone'?.47:1)
    for(let y=0;y<312;y++) {
      const a=p.sample(x,y)
      if(!a || a&0x1000000)continue
      const beam=beams[x+Math.round((312-y)*.38)]
      const ground=smooth((y-232)/42)
      const color=beam>.38?0xff974b:0x221332
      const am=beam>.38 ? (beam-.38)*(.16+ground*.2) : (.38-beam)*(.4+ground*.93)
      p.dot(x,y,mix(a,color,k*clamp(am)))
    }
  }
}
