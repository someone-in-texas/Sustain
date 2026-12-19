import { Plate, Random, INK, HONEY, FLAME, tint, mix, type Motif } from './brush'

const red=0xbf4a38, edge=0xf8ad64, ochre=0xd07945, rope=0xbd7360
const plum=0x331d35, wine=0x643149, pitch=0x23152c

// A building can span three plates. Only the plate under a light or a
// line of laundry keeps its moving part. The others paint the same wood.
export function motion(p:Plate,kind:Motif['kind'],x:number,y:number,size:number,phase:number,color=0) {
  if(Math.round(x)>=0&&Math.round(x)<p.w) p.animate(kind,x,y,size,phase,color)
}

export function chain(p:Plate,x0:number,y0:number,x1:number,y1:number,drop:number,c:number,lights=false) {
  const length=Math.abs(x1-x0)
  let last=y0
  for(let i=0;i<=length;i++){
    const t=i/length
    const y=Math.round(y0+(y1-y0)*t+4*t*(1-t)*drop)
    const x=x0+Math.sign(x1-x0)*i
    if(i>0)p.line(x-Math.sign(x1-x0),last,x,y,c)
    last=y
    if(lights && i%17===10) {
      p.rect(x-1,y+1,3,3,INK)
      p.rect(x-1,y+2,2,3,i%2?HONEY:0x1fa7844)
      p.dot(x,y+4,FLAME)
      motion(p,'light',x,y+3,7,i)
    }
  }
}

export function lamp(p:Plate,x:number,y:number,radius=16) {
  p.rect(x-4,y-4,9,10,pitch)
  p.rect(x-3,y-3,7,7,0x1894829)
  p.rect(x-2,y-3,5,6,HONEY)
  p.rect(x-1,y-2,2,5,FLAME)
  p.poly(pitch,x-6,y-4,x-2,y-8,x+3,y-8,x+7,y-4)
  p.row(x-5,y-5,10,ochre)
  p.row(x-4,y+4,8,0xa45138)
  motion(p,'light',x,y,radius,x*.01%5)
}

export function pane(p:Plate,r:Random,x:number,y:number,w:number,h:number,lit=true) {
  p.rect(x-2,y-1,w+4,h+4,INK)
  p.rect(x-1,y,w+2,h+1,lit?0xa34e32:0x6c4a50)
  p.rect(x,y,w,h,lit?0x1ff9b47:0x43364d)
  for(let i=0;i<w;++i) {
    if(r.chance(.48))p.rect(x+i,y,1,r.int(1,Math.max(1,h-3)),lit?0x1d86b39:0x31253a)
    const reach=r.int(1,Math.max(1,Math.round(h*.37)))
    p.rect(x+i,y+h-reach,1,reach,lit?0x1ce5b30:0x252138)
    if(i<2 || i>=w-2) p.rect(x+i,y,1,h,lit?0xa64c35:0x312639)
  }
  if(lit){
    p.row(x+2,y+h-4,w-3,0x1ffc657)
    p.rect(x+Math.round(w*.62),y+2,2,Math.max(1,h-5),HONEY)
    if(w>11) motion(p,'light',x+w*.46,y+h*.5,11,r.next()*6)
  }
  for(let j=7;j<w-2;j+=7)p.rect(x+j,y,1,h+1,plum)
  p.row(x,y+Math.round(h*.45),w,plum)
  p.row(x-2,y+h+1,w+4,0xa0554d)
  p.row(x-1,y+h+1,Math.floor(w*.6),0xfc9d56)
}

export function ring(p:Plate,x:number,y:number,radius=8) {
  const n=radius*2
  for(let i=-n;i<=n;i++) {
    for(let j=-n;j<=n;j++) {
      const d=i*i+j*j
      if(d>radius*radius || d<(radius-4)**2)continue
      const c=Math.abs(i)<2||Math.abs(j)<2?0xffdb95:j>2?0x9e3a31:red
      p.dot(x+i,y+j+1,0x29152a)
      p.dot(x+i,y+j,c)
    }
  }
  p.row(x-1,y-radius,3,0xffefb4)
}

export function wharf(p:Plate,r:Random,x:number,y:number,w:number) {
  const step=r.int(35,43)
  for(let i=0;i<=w-3;i+=step){
    const u=x+i
    const raised=r.chance(.49)?r.int(9,20):0
    p.rect(u,y-raised,8,raised+17,INK)
    p.rect(u+2,y-raised,5,raised+15,0x573148)
    p.rect(u+5,y-raised,1,raised+13,0xaf634c)
    p.row(u,y-raised,8,0xe39564)
    if(raised) {
      for(let j=0;j<3;j++) p.row(u-1,y-raised+3+j*2,10,rope)
      p.dot(u+2,y-raised+8,0xffae71)
    }
    p.row(u-3,y+16,18,0x533954)
    p.row(u-4,y+18,11,0xb56c68)
  }
  p.rect(x-3,y,w+6,8,INK)
  p.rect(x-2,y+1,w+4,5,0x73414b)
  p.row(x-3,y,w+6,0xd87c55)
  for(let i=0;i<w;i++) {
    const k=i%39
    if(k===0)p.rect(x+i,y,1,6,0x2d1c31)
    if(k===3||k===36) {
      p.dot(x+i,y+2,INK)
      p.dot(x+i,y+3,0xcc7954)
    }
    if(r.chance(.28))p.row(x+i,y+r.int(1,5),r.int(2,6),r.pick([0x94504a,0x422238,0x71354a]))
    if(r.chance(.36))p.row(x+i,y,3,edge)
  }
}

/** Both marina buildings and the little homes have several summers of
 * old paint between the trim and the weathered, grey lower boards. */
function boards(p:Plate,r:Random,x:number,y:number,w:number,h:number,paint:number) {
  p.rect(x,y,w,h,pitch)
  for(let i=1;i<w;i+=6) {
    const c=tint(paint,r.next()*.21-.08),u=x+i
    p.rect(u,y,5,h,c)
    p.rect(u,y,1,h,tint(c,.18))
    const wet=r.int(3,11)
    p.rect(u,y+h-wet,5,wet,mix(c,plum,.48))
    for(let j=0;j<6;j++){
      const a=r.int(2,h-4)
      p.rect(u+r.int(0,4),y+a,1,r.int(1,Math.min(8,h-a)),tint(c,r.chance(.5)?.38:-.55))
    }
    if(r.chance(.61))p.dot(u+2,y+h-5,INK)
  }
}

function stackedCanoes(p:Plate,x:number,y:number) {
  for(const side of [-1,1]) {
    p.rect(x+side*22,y-45,4,45,pitch)
    p.rect(x+side*22+2,y-45,1,43,ochre)
  }
  for(let i=0;i<3;i++) {
    const v=y-12-i*13
    p.rect(x-25,v+4,53,3,0x4c2535)
    const hull=[0x39868d,0xc74632,0xe09236][i]
    for(let u=-34;u<=34;u++){
      const f=(u/34)**4
      const h=Math.ceil(7*(1-f))
      const a=v-Math.round(4*f)
      p.rect(x+u,a,1,h+1,hull)
      p.dot(x+u,a,0xffb16c)
      p.dot(x+u,a+h,pitch)
    }
  }
}

export function boathouse(p:Plate,seed:number,x:number) {
  const r=new Random(seed)
  const y=216
  const peak=r.int(74,95)
  const eave=peak+49
  const a=x-101,b=x-5,back=x+115
  const color=r.pick([0x7d3a42,0x39505a,0x6d374b,0x754741])
  const roof=r.pick([0x5d3044,0x39314e,0x663041,0x374653])
  // The old winch was pulled through this hatch when the rafters went up.
  p.rect(x+29,peak-21,35,29,pitch)
  p.rect(x+31,peak-18,32,24,color)
  for(let j=0;j<4;j++)pane(p,r,x+32+j*8,peak-16,6,11,r.chance(.71))
  p.poly(pitch,x+23,peak-19,x+34,peak-29,x+59,peak-29,x+71,peak-19)
  p.row(x+24,peak-20,46,0xeb8b58)
  p.row(x+34,peak-29,26,ochre)
  p.rect(x+44,peak-49,2,21,plum)
  p.loop(0xffae69,x+34,peak-38,x+46,peak-39,x+53,peak-43,x+56,peak-37,x+35,peak-38)
  p.dot(x+45,peak-49,HONEY)
  p.rect(back-21,peak+3,13,36,plum)
  p.rect(back-19,peak+4,6,33,0x87413f)
  p.rect(back-24,peak+1,18,5,pitch)
  p.row(back-23,peak+1,16,0xee8353)
  motion(p,'smoke',back-16,peak,10,r.next()*6)
  boards(p,r,a,eave-2,back-a,y-eave+2,color)
  p.rect(a,eave,back-a,10,plum)
  for(let i=0;i<5;i++)p.row(a,eave+10+i*3,back-a,tint(plum,.04*i))
  const mid=Math.round((a+b)/2)
  p.poly(color,a-2,eave,mid,peak,b,eave)
  for(let i=0;i<14;i++) {
    const half=4+i*3
    p.row(mid-half,peak+6+i*3,half*2,tint(color,i%4===0?-.44:-.25))
  }
  p.poly(pitch,mid-1,peak-4,mid+123,peak-4,back+10,eave+3,b-3,eave+3)
  p.poly(roof,mid,peak-2,mid+121,peak-2,back+6,eave-1,b-1,eave-1)
  for(let d=0;d<120;d+=5) {
    const u=mid+d
    const c=tint(roof,r.next()*.2-.08)
    p.line(u,peak-2,u+49,eave-1,tint(c,.24))
    p.line(u+2,peak-2,u+51,eave-1,tint(c,-.43))
    for(let k=0;k<7;k++){
      const j=r.int(4,37)
      p.line(u+j,peak+j-2,u+j+4,peak+j+2,c)
    }
  }
  for(let j=1;j<4;++j)p.row(mid+13*j,peak+j*13-2,123,tint(roof,-.28))
  p.row(mid,peak-4,123,edge)
  p.row(mid,peak-3,123,0xae634f)
  for(let i=0;i<7;i++){
    p.loop(i===0?edge:i<3?0xa45741:pitch,a-8,eave+1+i,mid,peak-5+i,b+6,eave+1+i)
  }
  p.rect(a-8,eave+1,back-a+18,5,pitch)
  p.row(a-7,eave+1,back-a+15,0xc87554)
  p.row(b,eave+2,back-b+7,0x754145)
  pane(p,r,mid-13,eave-20,26,15)
  // Half-open sliding doors, an almost black slip and the prow within.
  const top=eave+15
  p.rect(a+6,top,80,y-top,INK)
  p.rect(a+9,top+3,73,y-top-3,0x27172c)
  for(let j=0;j<6;j++) {
    p.line(mid-19+j*8,top+5,mid-16+j*8,top+8,0x683144)
    p.rect(mid-19+j*8,top+5,6,2,0x1be633c)
  }
  for(const dx of [-42,19]){
    const u=mid+dx
    boards(p,r,u,top+1,24,y-top-1,tint(color,-.11))
    for(let i=0;i<3;i++) {
      p.line(u+i,top+3,u+21+i,y-3,i===0?ochre:pitch)
      p.line(u+21+i,top+3,u+i,y-3,i===0?ochre:pitch)
    }
    p.row(u,top,24,ochre)
    p.rect(u+10,top-4,5,5,pitch)
  }
  p.rect(mid-17,y-15,34,9,pitch)
  p.poly(0x34747e,mid-16,y-14,mid+17,y-14,mid+10,y-4,mid-8,y-4)
  p.row(mid-16,y-14,33,0xffcc85)
  p.row(mid-7,y-17,15,0x8f5d55)
  p.rect(mid-1,y-14,2,11,0xb77563)
  p.rect(mid-46,top-3,94,3,pitch)
  p.row(mid-45,top-3,92,edge)
  // The amber line of windows and a workbench extend down the long wall.
  for(let i=0;i<5;i++) pane(p,r,b+6+i*21,eave+11,17,17,i!==3||r.chance(.6))
  for(const u of [a,b-3,back-7]) {
    p.rect(u,eave+4,7,y-eave-4,pitch)
    p.rect(u+3,eave+4,3,y-eave-4,0x813f3c)
    p.rect(u+5,eave+5,1,y-eave-6,0xda8654)
  }
  wharf(p,r,a-34,y,back-a+91)
  p.rect(x+33,y-19,53,4,pitch)
  p.row(x+32,y-20,54,edge)
  p.rect(x+36,y-16,4,16,pitch)
  p.rect(x+81,y-16,4,16,pitch)
  p.rect(x+58,y-27,14,7,0x48727c)
  p.row(x+57,y-28,16,0xefd99d)
  stackedCanoes(p,back+12,y-1)
  ring(p,b+17,y-21)
  p.rect(a-23,y-48,4,49,pitch)
  p.row(a-24,y-48,27,edge)
  p.rect(a-24,y-47,27,3,pitch)
  lamp(p,a-16,y-36,19)
  chain(p,a-23,y-45,a-104,y-20,10,plum,true)
  p.rect(a-106,y-27,5,44,0x402134)
  p.row(a-106,y-27,5,edge)
  p.rect(back+49,y-101,4,104,pitch)
  p.rect(back+51,y-101,1,103,ochre)
  motion(p,'ribbon',back+52,y-100,30,r.next()*6,red)
  chain(p,back+51,y-93,back+12,y-11,10,plum)
  chain(p,back+51,y-93,back+65,y-19,3,rope)
}

/** Little A-frames among the pines. Their long glass walls catch the
 * kitchen light even when the porch is in shadow. */
export function cabin(p:Plate,seed:number,x:number,y:number,scale:number) {
  const r=new Random(seed)
  const at=(u:number)=>Math.round(u*scale)
  const w=at(42), h=at(r.int(74,96)), depth=at(r.int(42,75)), top=y-h
  const color=r.pick([0x89413c,wine,0x4a4d58,0x754443])
  const roof=r.pick([0x344352,0x70414e,0x532f45,0x382a45])
  const chimney=x+depth-at(10)
  p.rect(chimney,top,9,Math.floor(h*.58),plum)
  p.rect(chimney+1,top,4,20,0xa24c3b)
  p.rect(chimney-2,top-2,13,4,pitch)
  p.row(chimney-2,top-2,13,ochre)
  if(r.chance(.47))motion(p,'smoke',chimney+6,top-6,7,r.next()*5)
  p.poly(pitch,x-w-2,y+1,x,top-5,x+depth,top-5,x+depth+w+5,y+1)
  p.poly(roof,x,top-3,x+depth,top-3,x+depth+w+3,y-4,x+w,y-4)
  for(let u=0;u<depth;u+=4) {
    p.line(x+u,top-3,x+u+w,y-5,tint(roof,r.next()*.23-.08))
    if(r.chance(.65))p.line(x+u+1,top-2,x+u+w+2,y-5,tint(roof,-.46))
  }
  for(let i=0;i<h/2;i++){
    p.row(x-Math.floor(w*(1-2*i/h)),y-i*2-2,Math.round(2*w*(1-2*i/h)),i%2?color:tint(color,-.31))
  }
  p.row(x,top-5,depth+1,edge)
  p.poly(0x23142b,x-w+4,y,x,top+5,x+w-4,y)
  for(let v=top+13;v<y-7;v++) {
    const f=(v-top-10)/(h-7)
    const radius=Math.max(1,Math.floor((w-4)*f))
    const sun=mix(0xfaad51,0xb55036,Math.min(1,f*1.4))
    p.row(x-radius,v,2*radius+1,sun|0x1000000)
    for(let j=0;j<2;j++)p.dot(x+r.int(-radius+1,radius),v,0x1f79e49)
  }
  // A bookcase and a little conical lamp, seen across the water.
  const loft=y-at(37)
  p.rect(x-w+at(14),loft,2*w-at(28),at(5),pitch)
  for(let i=-2;i<=2;i++) {
    const dx=at(i*10)
    const leg=top+7+Math.round(Math.abs(dx)/w*h)
    p.rect(x+dx-1,leg,2,y-leg,pitch)
  }
  p.rect(x-at(17),y-at(21),at(16),at(15),plum)
  p.rect(x+at(14),y-at(21),1,at(14),wine)
  p.poly(FLAME,x+at(9),y-at(21),x+at(12),y-at(27),x+at(17),y-at(27),x+at(20),y-at(21))
  for(let i=0;i<6;i++){
    const s=i===0?edge:i<2?ochre:pitch
    p.loop(s,x-w-4+i,y,x,top-6+i,x+w+4-i,y)
  }
  p.rect(x-w-4,y-at(9),2*w+9,9,pitch)
  for(let j=-w;j<w+1;j+=7)p.rect(x+j,y-at(21),2,at(18),plum)
  p.row(x-w-5,y-at(22),2*w+11,ochre)
  p.row(x-w-5,y-at(21),2*w+11,pitch)
  p.row(x-w-4,y-at(8),2*w+depth+8,tint(roof,.37))
  motion(p,'light',x,y-at(34),18,r.next()*5)
}

/** Low, single-storey houses under a weathered split-shake roof. Open
 * porches, laundry and the odd half-lit room break up the settlements. */
export function cottage(p:Plate,seed:number,x:number,y:number,scale:number) {
  const r=new Random(seed)
  const w=Math.round(r.int(94,123)*scale),h=Math.round(r.int(31,43)*scale)
  const rise=Math.round(r.int(17,32)*scale)
  const left=x-Math.round(w*.5),right=left+w
  const top=y-h,ridge=top-rise
  const wood=r.pick([0x674050,0x854141,0x605267,0x4c3c50,0x403f54])
  const roof=r.pick([0x423044,0x543349,0x403952,0x342b42])
  const bayW=Math.round(w*.22),g=left+bayW
  p.rect(left,y-3,w,6,INK)
  p.row(left,y-3,w,ochre)
  for(let i=3;i<w;i+=21)p.rect(left+i,y+1,3,9,plum)
  p.rect(left,top,w,h-4,pitch)
  for(let v=top+3;v<y-5;v+=4) {
    p.rect(left,v,w,3,tint(wood,r.next()*.13-.05))
    p.row(left,v,w,tint(wood,.28))
    for(let i=0;i<w/8;i++)p.row(left+r.int(2,w-9),v+2,r.int(2,7),plum)
  }
  p.rect(left+2,top,2,h-4,0xa65249)
  p.rect(left+bayW*2,top,4,h-4,pitch)
  p.rect(right-3,top,2,h-4,0x40223d)
  const chimney=r.chance(.5)?left+8:right-29
  p.rect(chimney,ridge-8,7,rise+13,plum)
  p.rect(chimney+4,ridge-8,2,rise+9,0xaa594b)
  p.rect(chimney-1,ridge-11,10,4,pitch)
  p.row(chimney-1,ridge-11,10,edge)
  if(r.chance(.29))motion(p,'smoke',chimney+3,ridge-12,6,r.next()*6)
  const roofEnd=right-bayW+5
  p.poly(wood,left-4,top,g,ridge,roofEnd,ridge,right+3,top)
  p.poly(roof,g,ridge,roofEnd,ridge,right+4,top+1,g+bayW+5,top+1)
  for(let j=1;j<rise;j+=3) {
    const u=g+Math.floor((bayW+5)*(j/rise))
    const v=ridge+j
    p.row(u,v,roofEnd-g-2,tint(roof,-.34))
    for(let k=2;k<roofEnd-g-6;k+=r.int(3,7)){
      p.row(u+k,v+1,r.int(2,4),tint(roof,r.next()*.34))
      if(r.chance(.57))p.rect(u+k+3,v,1,3,pitch)
    }
  }
  p.row(g,ridge-1,roofEnd-g+1,0xdd8255)
  for(let j=0;j<4;j++)p.loop(j===0?0xe78d61:pitch,left-5,top+j,g,ridge-1+j,g+bayW+5,top+j)
  p.rect(left-6,top,w+12,4,pitch)
  p.row(left-6,top,w+12,0x9f5347)
  if(scale>.78)pane(p,r,g-5,top-10,10,7,r.chance(.57))
  const glass=Math.max(8,Math.round(h*.37))
  pane(p,r,g-Math.round(bayW*.55),top+7,Math.round(bayW*1.09),glass,r.chance(.76))
  const door=g+bayW+7
  p.rect(door-1,top+6,13,h-10,pitch)
  p.rect(door+1,top+8,9,h-12,0x7a433f)
  p.rect(door+2,top+10,7,5,r.chance(.55)?HONEY:0x2d1831)
  p.dot(door+7,y-11,HONEY)
  if(right-door>28)pane(p,r,door+17,top+7,right-door-22,glass,r.chance(.76))
  p.rect(left-2,y-6,w+5,4,pitch)
  p.row(left-2,y-6,w+5,0xc6704d)
  for(let u=left+2;u<right;u+=7)if(u<door||u>door+13)p.rect(u,y-14,1,10,plum)
  p.row(left,y-14,door-left,0x96544b)
  p.row(door+14,y-14,right-door-14,0x96544b)
  if(scale>.79 && r.chance(.44)) {
    p.rect(left-20,y-26,2,31,pitch)
    chain(p,left-19,y-25,left+1,y-25,2,rope)
    motion(p,'laundry',left-15,y-24,8,r.next()*6,r.pick([0x9c646a,0xb6a284]))
  }
}

const moon=0x80ccff
/** Shut up for the season, except for a cool window above the slip. */
export function boatshed(p:Plate,seed:number,x:number) {
  const r=new Random(seed)
  const left=x-122,right=x+109,eave=r.int(134,151),ridge=eave-r.int(43,54)
  const peak=x+27
  const paint=r.pick([0x403248,0x3f3e4f,0x592c40])
  const corrugated=r.pick([0x3d3450,0x392b49,0x503749])
  const hi=0xcc8360
  // Slender pilings are visible between the water and the large doors.
  for(let u=left;u<right;u+=26){
    p.rect(u,195,9,39,INK)
    p.rect(u+4,195,3,39,0x593546)
    p.row(u-2,233,13,0x85546a)
    p.line(u+2,202,u+21,226,plum)
  }
  boards(p,r,left,eave,right-left,211-eave,paint)
  p.poly(paint,left-6,eave,left+82,ridge,peak,ridge,right+8,eave)
  for(let j=0;j<(eave-ridge-8)/2;j++) {
    const half=Math.min(71,7+j*3)
    p.row(peak-half,ridge+7+j*2,half*2,tint(paint,-.21))
  }
  p.poly(corrugated,left-11,eave+1,left+76,ridge-2,peak,ridge-2,x-55,eave)
  for(let i=0;i<peak-left-77;i+=4){
    const u=left+76+i
    p.line(u,ridge-1,u-84,eave,tint(corrugated,r.next()*.3-.11))
    p.line(u+1,ridge,u-83,eave+1,tint(corrugated,-.38))
  }
  p.row(left+76,ridge-2,peak-left-74,hi)
  p.rect(left-10,eave,248,7,INK)
  p.row(left-10,eave,248,0x985649)
  for(let i=0;i<7;++i)p.loop(i===0?hi:i===1?0x864344:pitch,x-64,eave+i,peak,ridge-4+i,right+9,eave+i)
  p.rect(x-57,eave+5,7,62,pitch)
  p.rect(right-4,eave+5,5,60,pitch)
  p.rect(left+3,eave+5,4,60,pitch)
  for(const u of [x-42,x+32]) {
    const y=eave+14
    p.rect(u-3,y-3,69,212-y,INK)
    p.rect(u,y,63,207-y,0x25182c)
    for(let i=0;i<7;i++){
      p.rect(u+i*9,y,8,206-y,i%2?0x44223a:0x41253a)
      p.row(u+i*9+1,y+6,7,r.chance(.7)?0x322336:0x644554)
    }
    for(let i=0;i<4;i++)p.line(u+i,y+1,u+57+i,205,i===0?0x795050:pitch)
    p.row(u-1,y-2,64,0x794044)
    p.row(u,206,64,0x6d434d)
    p.rect(u+28,196,6,4,INK)
  }
  const top=eave-27
  p.rect(peak-21,top-3,42,27,INK)
  p.rect(peak-18,top,36,21,0x194c7df)
  for(let i=0;i<19;i++) {
    p.row(peak-18,top+i,36,mix(0x588ce1,0xc9fbfa,i/21)|0x1000000)
    if(i%3===0)p.row(peak-17,top+i,21,0x1669fca)
  }
  p.rect(peak-18,top,4,20,0x3c4665)
  p.rect(peak-3,top,2,20,pitch)
  p.rect(peak+12,top,5,20,0x3b4972)
  p.row(peak-16,top+8,30,0x2a243e)
  p.rect(peak-14,top+14,9,6,0x354365)
  p.poly(0x342945,peak+19,top-1,peak+28,top+2,peak+28,top+17,peak+19,top+21)
  p.line(peak+19,top,peak+28,top+3,0x6487ad)
  motion(p,'light',peak+5,top+12,21,r.next()*6,moon)
  p.rect(left-51,181,5,53,pitch)
  p.rect(left-51,181,1,53,0xcd785c)
  p.row(left-52,181,7,hi)
  chain(p,left-48,188,left+19,159,11,rope)
  wharf(p,r,left-46,211,277)
  for(let j=0;j<6;j++){
    p.row(x+97,211+j*4,13,0xbc7457)
    p.rect(x+96,211+j*4,2,4,pitch)
    p.rect(x+109,211+j*4,2,4,pitch)
  }
  ring(p,left+31,189,7)
  p.rect(right+17,189,8,43,pitch)
  p.row(right+17,189,8,hi)
  chain(p,right+20,197,right+82,222,4,rope)
}

export function blueWake(p:Plate,x:number,seed:number) {
  const r=new Random(seed)
  for(let j=0;j<27;j++) {
    const v=232+j,u=x+32+r.int(-13,12)
    const w=r.int(4,20)
    p.row(u-w/2,v,w,mix(0x568fd2,0x492d60,r.next()*.44+j/57)|0x1000000)
    if(j%5===1)motion(p,'rill',u,v,w,r.next()*6,0xacdcff)
  }
}
