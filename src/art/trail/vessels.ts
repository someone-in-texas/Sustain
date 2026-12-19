import { Plate, Random, INK, HONEY, FLAME, mix, tint } from './brush'
import { motion, chain, ring, pane } from './wharf'

const dark=0x25162e, rail=0x552d42, crimson=0xb64037, rope=0xc57b5f
const pale=0xffc780

/** On a broad reach. The spar angles across the wind. Each curved seam
 * and the shadow of the foot of the sail are stepped in single pixels. */
export function sloop(p:Plate,seed:number,x:number,y:number,h:number,dir:-1|1) {
  const r=new Random(seed)
  const u=(i:number)=>x+dir*Math.round(i)
  const width=Math.round(h*.81)
  const foot=y-Math.round(h*.22)
  const top=y-h
  const hull=r.pick([0x275571,0x963545,0x235968,0x613b60])
  const paint=r.pick([0xffdf9c,0xffc37b,0xe6906a,0xffd3a1])
  const stripe=r.pick([0xaf3a38,0x3b6773,0x904352])
  const column=(a:number,b:number,v:number,c:number)=>{
    const left=u(a),right=u(b)
    p.row(Math.min(left,right),v,Math.abs(right-left)+1,c)
  }
  p.line(u(-width*.41),y-11,x,top+4,rail)
  p.line(u(width*.54),y-8,x,top+1,dark)
  for(let j=0;j<2;j++){
    const d=j===0?-1:1
    const w=width*(j?.49:.38)
    const lo=j?foot:foot+5
    const hi=j?top+9:top+Math.round(h*.16)
    for(let v=hi;v<lo;v++) {
      const f=(v-hi)/(lo-hi)
      const a=d*(j?3:4+f*4)*Math.min(1,h/82)
      const b=a+d*w*(j?f+.16*Math.sin(Math.PI*f):f*.78)
      const lip=Math.max(1,Math.round(Math.abs(b-a)*.18))
      const band=(j && (f>.18&&f<.255 || f>.286&&f<.309 || f>.85&&f<.91))
      const c=band?stripe:mix(paint,0x773b55,Math.min(.7,(j?.05:.29)+.18*f))
      column(a,b,v,c)
      if(Math.abs(b-a)>4) {
        column(b-d*lip,b,v,mix(c,0x7b364e,.24))
        column(a,a+d*Math.round(lip*.6),v,tint(c,.32))
        if((lo-v)%17===0)column(a,b,v,tint(c,-.12))
      }
      p.dot(u(b),v,band?crimson:0xffdeb0)
      p.dot(u(a),v,mix(c,rail,.38))
    }
    p.line(u((j?.51:-.38)*width),lo-1,x,lo+2,j?dark:rail)
    if(j)p.line(u(width*.52),lo-2,x,lo+1,rope)
  }
  p.rect(x-1,top-8,2,h-4,dark)
  p.rect(x,top-7,1,h-9,rope)
  if(h>78) {
    motion(p,'ribbon',x+1,top-7,Math.min(24,Math.round(h*.12)),r.next()*6,crimson)
    p.dot(x,top-8,HONEY)
  }
  const deck=y-Math.ceil(h*.08)
  const cabin=deck-Math.round(h*.058)
  p.rect(x-width*.19,cabin,width*.3,deck-cabin,pale)
  const n=Math.round(width*.14)
  p.rect(x-n,cabin+1,n+6,Math.max(2,deck-cabin-2),dark)
  p.rect(x-1,cabin+1,2,Math.max(2,deck-cabin-2),0xc47653)
  p.row(x-width*.22,cabin-1,width*.35,rope)
  for(let j=0;j<width;j++) {
    const f=j/width-.5
    const nose=Math.floor(f**4*h*.51)
    const low=Math.round(y-h*.095*Math.max(0,Math.abs(f)*5-1.6)**2)
    const at=u(width*f)
    p.rect(at,deck-nose,1,Math.max(1,low-deck+nose),hull)
    p.dot(at,deck-nose,0xffda91)
    p.dot(at,deck-nose+1,rail)
    p.dot(at,low,dark)
    if(j%12===4)p.dot(at,deck+3,HONEY)
  }
  for(let i=0;i<8;i++)p.row(r.int(x-width*.32,x+width*.34),y+r.int(1,4),r.int(2,13),r.pick([0xd17865,0x84507a,0x482741]))
}

function funnel(p:Plate,x:number,y:number,h:number) {
  p.rect(x-10,y-h,20,h,INK)
  p.rect(x-7,y-h,15,h,0x482638)
  p.rect(x+4,y-h,3,h,0x714052)
  p.rect(x-10,y-h+12,20,23,0xa33738)
  p.rect(x+4,y-h+12,4,23,0xd35e3a)
  p.rect(x-10,y-h+16,20,4,pale)
  p.rect(x-10,y-h+27,20,3,pale)
  p.poly(dark,x-14,y-h-2,x+14,y-h-2,x+9,y-h+7,x-9,y-h+7)
  p.row(x-14,y-h-3,28,rope)
  p.row(x-13,y-h-2,26,0x743641)
  for(let k=0;k<4;k++)p.row(x-11,y-8-k*3,22,k%2?dark:rail)
  motion(p,'smoke',x,y-h-6,14,h*.01)
}

function deck(p:Plate,r:Random,x:number,y:number,w:number,h:number) {
  const top=y-h
  p.rect(x,top,w,h,0xdf9b68)
  p.rect(x,top,w,6,0x98595a)
  p.rect(x,top+5,w,3,rail)
  p.row(x,top+8,w,0xc27756)
  for(let i=6;i<w-16;i+=17){
    pane(p,r,x+i,top+10,11,h-14,r.chance(.85))
    p.rect(x+i-4,top+3,2,h-3,0xfcb576)
  }
  p.rect(x-9,y-4,w+17,6,dark)
  p.row(x-9,y-4,w+17,0xffbf78)
  for(let i=-8;i<w+7;i+=6) p.rect(x+i,y-16,1,14,rope)
  p.row(x-9,y-17,w+17,0x794246)
  p.row(x-9,y-16,w+17,0xffbc75)
  p.rect(x-6,top-2,w+12,4,dark)
  p.row(x-5,top-2,w+10,0xf69757)
}

/** An old excursion boat tied up for the night. The circular paddle box
 * is half hidden by the waterline. Steam still leaves the two funnels. */
export function steamer(p:Plate,seed:number,x:number) {
  const r=new Random(seed)
  const y=229,lower=y-23
  const main=lower-36,upper=main-34
  const fore=x-163, aft=x+166
  // Thin stays and two navigation lamps.
  p.rect(fore+24,upper-36,3,lower-upper+38,dark)
  p.rect(aft-45,upper-23,3,lower-upper+26,dark)
  chain(p,fore+24,upper-34,fore+2,lower-4,8,dark)
  chain(p,fore+24,upper-34,x-32,upper-2,14,rail,true)
  chain(p,x-42,upper-38,aft-45,upper-21,25,rail)
  chain(p,aft-45,upper-21,aft-7,lower-7,5,dark)
  motion(p,'ribbon',aft-44,upper-22,28,r.next()*6,crimson)
  for(const [u,v] of [[fore+25,upper-38],[aft-44,upper-25]]){
    p.rect(u-1,v,3,3,HONEY)
    motion(p,'light',u,v,8,.5)
  }
  for(let k=0;k<2;k++)funnel(p,x+28+k*36,upper,69-k*5)
  p.rect(x-87,upper-28,55,29,0xc48160)
  for(let j=0;j<5;j++)pane(p,r,x-85+j*10,upper-23,8,14)
  p.rect(x-92,upper-31,66,5,dark)
  p.row(x-93,upper-31,68,pale)
  p.rect(x-61,upper-60,2,29,dark)
  p.line(x-71,upper-48,x-48,upper-48,rail)
  p.dot(x-60,upper-61,FLAME)
  p.rect(x+88,upper-17,10,18,rail)
  p.rect(x+86,upper-21,15,7,dark)
  deck(p,r,x-101,main,201,34)
  deck(p,r,x-127,lower,263,36)
  // Wet black iron with a reflected red skirt. The prow lifts at the left.
  for(let i=-173;i<171;i++){
    const f=i/173
    const raise=Math.round((f<0?14:5)*f**6)
    const bottom=Math.round(y-23*Math.max(0,Math.abs(f)*5-4)**2)
    const v=lower-raise
    p.rect(x+i,v,1,bottom-v,dark)
    p.rect(x+i,v+4,1,Math.max(1,bottom-v-7),0x3a2740)
    p.rect(x+i,bottom-3,1,4,0x8c3140)
    p.dot(x+i,v,pale)
    p.dot(x+i,v+1,0xb65a43)
    p.dot(x+i,bottom,INK)
    if(bottom-v>12) {
      if(i%32===0)p.rect(x+i,v+4,1,bottom-v-6,0x291c35)
      if(i%7===0)p.dot(x+i,bottom-5,0x6f4053)
      if(r.chance(.28))p.row(x+i,v+r.int(4,10),r.int(1,5),0x522f40)
    }
    if(i%15===0 && bottom-v>13) {
      p.rect(x+i,v+8,4,4,INK)
      p.rect(x+i+1,v+9,2,2,HONEY)
    }
  }
  for(let i=0;i<=44;i++) {
    const half=Math.round(Math.sqrt(44*44-i*i))
    p.row(x+5-half,lower-i,half*2+1,dark)
  }
  // Clip the decorative sunburst along the deck instead of extending
  // the wheel into the reflection.
  for(let i=-41;i<=41;i++){
    const v=lower-Math.round(Math.sqrt(41*41-i*i))
    p.rect(x+5+i,v,1,lower-v+3,crimson)
    p.dot(x+5+i,v,pale)
  }
  for(let i=0;i<=14;i++) {
    const angle=Math.PI*i/14,dx=Math.cos(angle),dy=Math.sin(angle)
    p.line(x+5+dx*9,lower-dy*9,x+5+dx*38,lower-dy*38,0xffb165)
    p.line(x+6+dx*10,lower-dy*10,x+6+dx*38,lower-dy*38,0x7c273b)
  }
  p.oval(x+5,lower,12,12,0xffbf70)
  p.oval(x+5,lower,9,9,crimson)
  p.oval(x+5,lower,4,4,dark)
  p.rect(x-41,lower+2,93,3,0x8a3a36)
  p.row(x-41,lower+2,93,pale)
  ring(p,x-101,lower-13,6)
  ring(p,x+110,lower-13,6)
  chain(p,x+156,lower+1,x+217,y-16,11,rope)
  p.rect(x+214,y-23,7,27,dark)
  p.row(x+214,y-23,7,pale)
}
