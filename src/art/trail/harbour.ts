import { HONEY, INK, LAMP, Plate, Random, mix } from './brush'
import { unlit, type Bay } from './bays'
import { rock } from './earth'
import { shrub, spruce } from './flora'
import { clamp, drift, hash, smooth } from './route'
import { sloop, steamer } from './vessels'
import { blueWake, boathouse, boatshed, cabin, chain, cottage, lamp, motion, wharf } from './wharf'

function point(p:Plate,seed:number,x:number,y:number,w:number,height:number) {
  if(x+w+57<0||x-w-57>p.w)return
  const r=new Random(seed)
  const lift=r.next()*.45-.21
  const top=(i:number)=>{
    const fraction=i/w
    const shape=Math.sqrt(Math.max(0,1-fraction*fraction))
    const texture=drift(seed,i,44)*.52+drift(seed^0x592,i,9)*.18
    return y-Math.floor(height*shape*(.52+texture+lift*fraction))
  }
  // The ridge of an island leans in the wind. The lower trees darken
  // separately from the lighter blue spine.
  for(let j=0;j<2;j++) {
    for(let i=-w+7;i<w-5;i+=r.int(9,24)) {
      if(i< -w+20 || i>w-20) continue
      const rise=y-top(i)
      const h=Math.max(11,Math.round(rise*(.44+r.next()*(j?1.23:1.96))))
      spruce(p,r,x+i,top(i)+5,Math.min(154,h),j?.13:.27)
    }
  }
  for(let i=-w;i<=w;i++) {
    const u=x+i, v=top(i)
    const shade=drift(seed^0x549,i,17)*.2+drift(seed^0xe,i,56)*.52
    p.rect(u,v,1,y-v+1,mix(0x231833,0x613557,shade))
    const lit=shade>.48 && r.chance(.51)
    p.rect(u,v,1,r.int(1,4),lit?0xa66355:0x492744)
    for(let k=0;k<3;k++){
      const c=r.pick([0x362039,0x452544,0x201932,0x693646])
      p.row(u,r.int(v,y),r.int(1,4),c)
    }
    p.dot(u,y,0x291935)
    if(i%3===0)p.row(u,y+1,r.int(2,7),0x93526a)
  }
  // Broken escarpment and a second belt of little wind-shaped trees.
  for(let i=-w+9;i<w-8;i+=r.int(5,13)){
    const start=top(i),range=y-start
    if(range<12)continue
    const v=start+r.int(8,range)
    if(r.chance(.43)) rock(p,r,x+i,v,r.int(6,19),Math.min(range,r.int(7,19)),r.chance(.31))
    else spruce(p,r,x+i,v,r.int(12,Math.min(51,range+13)),.08)
    if(r.chance(.6))shrub(p,r,x+i,v,Math.min(range,r.int(6,15)),false)
  }
  for(let j=0;j<Math.floor(w/7);j++) {
    const u=r.int(-w,w)
    if(height>22&&r.chance(.32))shrub(p,r,x+u,y-2,r.int(6,17),false)
    rock(p,r,x+u,y,r.int(3,18),r.int(2,15))
  }
}

/** The line crossed here before the lower valley filled. The through
 * truss, double fan of timber bents and masonry piers cross several plates. */
function viaduct(p:Plate,seed:number,x:number,high:boolean) {
  const r=new Random(seed)
  const y=r.int(105,129), span=r.int(96,124), height=r.int(39,60)
  const ink=0x24172e, edge=0xa65349, iron=0x583043, gold=0xf49b56
  const left=x-4*span, right=x+4*span
  for(let j=-3;j<=3;j++) {
    const u=x+j*span, h=211-y
    if(j===0)continue
    for(let k=-1;k<=1;k++){
      const t=u+k*15
      for(let n=-3;n<=3;n++){
        p.line(u+k*9+n,y+4,t+n,211,n===3?iron:ink)
        p.line(u+k*9+n,y+4,t-k*21+n,206,n===3?iron:ink)
      }
      for(let i=1;i<4;++i){
        const reach=7+i*3
        p.rect(u-reach,y+i*h*.24,reach*2,4,ink)
        p.row(u-reach,y+i*h*.24,reach*2,iron)
      }
    }
    p.poly(0x4a263d,u-22,222,u-17,190,u+17,190,u+22,222)
    for(let i=0;i<5;i++){
      const v=191+i*6
      p.row(u-18,v,36,0x29152c)
      for(let k=0;k<4;k++){
        const a=u-17+k*9
        p.row(a,v+1,8,r.pick([0x6c4151,0x79464d,0x573448]))
        p.rect(a,v+2,1,4,0x35203b)
      }
    }
    p.rect(u-20,187,40,6,ink)
    p.row(u-20,187,40,edge)
    p.row(u-22,222,44,0x9e5f67)
  }
  const crown=(u:number)=>{
    if(!high)return y-height
    const t=(u-x)/(2*span)
    return Math.round(y-19-(y-43)*(1-t*t))
  }
  for(let j=0;j<=8*span;j+=5){
    p.rect(left+j,y-3,3,4,ink)
    p.row(left+j,y-3,3,r.chance(.42)?edge:iron)
  }
  p.rect(left,y,right-left,13,ink)
  p.rect(left,y+2,right-left,5,iron)
  p.row(left,y-4,right-left,gold)
  p.row(left,y+10,right-left,edge)
  p.row(left,y+1,right-left,edge)
  for(let i=-3;i<3;i++){
    const u=x+i*span, end=u+span
    for(let j=0;j<4;j++) {
      const a=u+j*span/4, b=a+span/4
      p.rect(a-2,y-12,3,14,ink)
      p.row(a,y-10,Math.ceil(span/4),ink)
      p.row(a,y-8,Math.ceil(span/4),iron)
      if(j%2===0) p.rect(a,y+1,3,8,ink)
      if(i>=-2&&i<2) {
        const top=crown(a),next=crown(b)
        for(let k=0;k<5;k++){
          const c=k===0?edge:ink
          p.line(a+k-2,j%2===0?y:top,b+k-2,j%2===0?next:y,c)
          p.line(a,top+k,b,next+k,k===0?gold:c)
        }
        if(high){
          p.line(a,top+10,b,next+10,ink)
          p.line(a,top+11,b,next+11,iron)
          p.line(a,top+10,(a+b)*.5,(top+next)*.5,ink)
          p.line(b,next+10,(a+b)*.5,(top+next)*.5,ink)
        }
        p.rect(a-1,top,3,y-top,ink)
        p.rect(a+1,top,1,y-top,iron)
        p.rect(a-3,y-6,7,11,ink)
        p.dot(a,y-5,edge)
        p.dot(a+1,top+3,edge)
      }
    }
    if(i>=-2&&i<2) p.rect(end-1,crown(end),3,y-crown(end),ink)
  }
  for(const s of [-1,1]){
    const u=x+s*span*2
    p.rect(u-3,y-68,5,68,ink)
    p.rect(u-6,y-74,11,17,ink)
    p.oval(u,y-68,2,3,0x1ff4e32)
    motion(p,'light',u,y-68,13,r.next()*5+1)
    point(p,hash(seed,s,19),x+s*(span*4+26),220,151,107)
  }
}

/** A shallow repeat of the actual painted structure. A few scan lines
 * take the warm window color farther across the water than the rest. */
function wake(p:Plate,start:number,left:number,right:number,base:number,seed:number) {
  for(let u=Math.max(0,left);u<Math.min(p.w,right);u++) {
    const wx=u+start
    const width=260-base
    for(let j=1;j<width;j++) {
      const v=base+j
      const code=hash(seed,Math.floor((wx+j*5)/7),j*31)
      if(code%100<24+j/width*35)continue
      const mirror=base-Math.floor(j*1.77+.81*Math.sin(j*1.83))+(code>>>16)%4-2
      const c=p.sample(u,mirror)
      if(!c)continue
      const lit=c&LAMP
      const value=mix(c,0x37254d,(lit?.22:.48)+j/width*.34)
      p.dot(u,v,lit?value|LAMP:value)
      if(lit && hash(code,wx)%29===0)motion(p,'rill',u,v,6,code%51*.12,0xff994f)
    }
  }
}

function neighbourhood(p:Plate,seed:number,x:number,wide:boolean) {
  const r=new Random(seed)
  const scale=wide?1:.69
  const ground=wide?218:211
  const width=wide?263:177
  point(p,hash(seed,1),x,ground,width,wide?66:39)
  for(const direction of [-1,1]) {
    const u=x+Math.round(direction*scale*r.int(61,110))
    const y=ground-Math.round(scale*r.int(31,46))
    cottage(p,hash(seed,direction,0xbb4),u,y,scale*(.64+r.next()*.25))
  }
  for(let j=0;j<4;j++) {
    const u=x+Math.round(scale*(r.side()*r.int(74,172)))
    spruce(p,r,u,ground+2,Math.round(scale*r.int(57,112)),.08)
  }
  for(let j=-1;j<2;j++) {
    const u=x+Math.round(j*scale*r.int(131,161))
    const y=ground-r.int(2,7)
    if(j===0 && (wide || r.chance(.35))) {
      cabin(p,hash(seed,j,0x8b3),u-16,y,scale*(1+r.next()*.29))
    } else {
      cottage(p,hash(seed,j,0x8b3),u,y,scale*(.87+r.next()*.19))
    }
  }
  if(wide) {
    wharf(p,r,x-164,212,384)
    for(let j=0;j<4;j++){
      const u=x-139+j*89
      p.rect(u,182,4,32,INK)
      chain(p,u+1,183,u+90,183,13,0x382037,true)
    }
    p.rect(x+217,181,4,32,INK)
  }
  wake(p,-x,x-width,x+width,ground+(wide?8:3),seed)
}

function sailAnchorage(p:Plate,seed:number,x:number,side:-1|1,large:boolean) {
  const r=new Random(seed)
  sloop(p,seed,x+side*112,215,r.int(55,92),side)
  if(large) sloop(p,hash(seed,77),x-side*142,222,r.int(88,111),side)
  wake(p,-x,x-205,x+205,223,seed)
  sloop(p,hash(seed,24),x,230,large?r.int(131,173):r.int(89,119),side)
  wake(p,-x,x-86,x+86,230,seed)
}

function beacon(p:Plate,seed:number,x:number) {
  const r=new Random(seed)
  point(p,seed,x,221,228,r.int(63,89))
  point(p,hash(seed,73),x-191,229,95,29)
  const u=x+r.int(83,172)
  p.poly(0x56323a,u-8,209,u-6,134,u+6,134,u+8,209)
  for(let i=0;i<7;i++){
    const y=144+i*9
    p.rect(u-7,y,14,8,i%2?0xd17149:0xc8a37e)
    p.rect(u-7,y,4,8,i%2?0x743446:0x84535b)
    p.rect(u+4,y,1,8,i%2?0xff995c:0xffdc97)
  }
  p.rect(u-12,139,24,6,INK)
  p.row(u-12,139,24,0xf1ac61)
  p.rect(u-9,120,18,19,INK)
  p.rect(u-6,122,12,17,HONEY)
  p.poly(0x8c3b36,u-13,119,u,106,u+13,119)
  p.row(u-15,119,30,INK)
  lamp(p,u,130,20)
  for(let i=0;i<8;i++)rock(p,r,u+r.int(-15,14),r.int(204,216),r.int(8,20),r.int(7,23))
  wake(p,-x,x-280,x+238,226,seed)
}

export function harbour(p:Plate,start:number,b:Bay) {
  const {kind,landing,seed}=b
  const x=landing-start
  const limit=kind==='viaduct'?736:332
  // Several small fingers of land reach out on the approaches. They are
  // anchored in world pixels and lean over the joins between the paintings.
  const spacing=kind==='sails'?414:326
  const from=Math.max(0,Math.floor((start-b.left-352)/spacing))
  const to=Math.floor((start+p.w-b.left+352)/spacing)
  for(let j=from;j<=to;j++){
    const id=hash(seed,j,0x338)
    const at=b.left+j*spacing+id%107
    if(at>b.right+106 || Math.abs(at-landing)<limit+105)continue
    const u=at-start
    if((kind==='village'&&j%2===0)||(kind==='boathouse'&&id%5===0)) {
      neighbourhood(p,id,u,false)
    } else if(kind==='sails'&&j%2===0) {
      sailAnchorage(p,id,u,b.dir,false)
    } else {
      const h=kind==='islets'?69:kind==='sails'?23:54
      point(p,id,u,217,153,h+id%23)
      wake(p,start,u-170,u+169,218,id)
    }
  }
  if(x< -limit || x>=p.w+limit)return
  const r=new Random(seed)
  if(kind==='village')neighbourhood(p,seed,x,true)
  if(kind==='sails')sailAnchorage(p,seed,x,b.dir,true)
  if(kind==='islets')beacon(p,seed,x)
  if(kind==='boathouse') {
    point(p,seed,x-117,212,118,57)
    const blue=unlit(b)
    if(blue)boatshed(p,seed,x)
    else boathouse(p,seed,x)
    wake(p,start,x-206,x+183,232,seed)
    if(blue)blueWake(p,x,seed)
  }
  if(kind==='steamer') {
    wharf(p,r,x-298,212,267)
    steamer(p,seed,x)
    wake(p,start,x-287,x+223,230,seed)
  }
  if(kind==='viaduct') {
    viaduct(p,seed,x,b.index>=23)
    wake(p,start,x-644,x+644,223,seed)
  }
}

/** A sheltered inlet has slower, mossy water and bands of water lilies.
 * Below the houses the same shallows carry long pools of window light. */
export function shallows(p:Plate,start:number,b:Bay) {
  const {seed,kind}=b
  const cool=unlit(b)
  const warm=kind==='boathouse'||kind==='village'||kind==='steamer'
  for(let u=0;u<p.w;u++){
    const wx=start+u
    const fade=smooth(Math.min(wx-b.left+166,b.right-wx+166)/230)
    if(!fade)continue
    const pool=drift(seed^0x49b,wx,64)
    const light=drift(seed^0xab,wx,211)
    const amount=fade*clamp(pool*1.47+light*.67-.74)
    const r=new Random(hash(seed,wx,0x848))
    if(amount<.05)continue
    const color=cool?0x4785a7:warm?0xc7685c:kind==='islets'?0x426064:0x966483
    for(let j=0;j<34;j++) {
      const c=hash(seed,Math.floor((wx+j*17)/(3+j%6)),j)
      if(c%8>3)continue
      const y=327+j
      const a=p.sample(u,y)
      const strength=(c>>>12)%256/255
      p.dot(u,y,mix(a,color,(strength*.74+.26*r.next())*amount*(warm?.55:.79)))
    }
    if(warm && amount>.5 && r.chance(.081))motion(p,'rill',u,r.int(335,358),r.int(7,16),r.next()*6,cool?0x8cc7ff:0xffaf5f)
  }
  if(kind!=='islets' && kind!=='sails')return
  for(let i=Math.floor((start-71)/146);i<=Math.floor((start+p.w+71)/146);i++) {
    const r=new Random(hash(seed,i,0xc2))
    const wx=i*146+r.int(18,128)
    if(wx<b.left || wx>b.right || !r.chance(kind==='islets'?.93:.53))continue
    const x=wx-start,v=r.int(328,351)
    for(let j=0;j<32;j++){
      const u=x+r.int(-56,56),y=v+r.int(-10,15),w=r.int(3,12)
      p.oval(u,y+1,w+2,3,0x1a1930)
      p.oval(u,y,w,2,r.pick([0x325057,0x466060,0x414457,0x65504e]))
      p.row(u-w+2,y-2,w,0x967460)
      p.row(u,y,w*.72,0x352244)
      if(r.chance(.11)) {
        p.oval(u,y-3,4,2,0xa55c78)
        p.line(u-3,y-4,u-4,y-6,0xe68f8b)
        p.line(u+1,y-4,u+4,y-7,0xeb9597)
        p.rect(u-1,y-8,3,5,0xffc592)
        p.row(u-1,y-5,3,0xff8f46)
      }
    }
  }
}
