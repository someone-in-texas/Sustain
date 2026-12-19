/**
 * One hand-built landmark per winding stretch. No signage asks for an
 * action here. The shoes, cup and towels suggest people just out of view.
 */
import { FLAME, HONEY, INK, Plate, Random, mix } from './brush'
import { rock } from './earth'
import { florets, tussock } from './flora'
import { fence, lantern, timber } from './shelter'
import type { District } from './route'

const timberRed=0x7e3532, dark=0x2c192e, bright=0xe89150, cream=0xffc775

function tower(p:Plate,r:Random,x:number,y:number,watch:boolean) {
  const h=r.int(90,123), v=y-h
  const brace=watch?0x5b2c3a:0x402337
  for(const dir of [-1,1]) {
    const a=x+dir*27
    for(let i=0;i<7;i++) {
      p.line(a+i-3,v,a+i+dir*9,y,i===6?0x9c5548:i<2?INK:brace)
      if(i<3) for(let k=0;k<2;k++) {
        const top=v+Math.round(h*.5*k)
        p.line(x+dir*(27+4*k)+i,top,x-dir*(31+4*k)+i,top+Math.round(h*.5),i>1?0x79403f:dark)
      }
    }
    rock(p,r,a+dir*9,y,10,8)
  }
  for(const a of [v,v+Math.floor(h*.5),y-12]) timber(p,r,x-37,a,75,6,brace)
  timber(p,r,x-52,v-6,105,8,0x6a2c32)
  p.row(x-52,v-6,105,bright)
  const ladder=x-50
  for(let i=0;i<=h;i+=6) {
    p.row(ladder,v+i,15,INK); p.row(ladder+1,v+i-1,14,0x9c5e53)
  }
  timber(p,r,ladder-1,v-17,4,h+19,brace); timber(p,r,ladder+12,v-18,4,h+20,brace)
  if(watch) {
    p.rect(x-38,v-55,77,49,0x351b32)
    for(let i=0;i<7;i++) {
      const u=x-35+10*i
      p.rect(u,v-50,8,22,0x3c263f)
      const lit=r.chance(.29)
      for(let j=0;j<22;j++) p.row(u,v-50+j,8,
        lit ? mix(0xc0522d,HONEY,j/22)|0x1000000 : mix(0x48233e,0xab4551,j/22))
      p.row(u,v-37,8,0x351b32)
      p.line(u+2,v-39,u+7,v-44,0xf6aa70)
      p.rect(u-1,v-25,9,19,0x79392e)
      p.row(u,v-25,8,0xea753f)
      p.rect(u+6,v-24,2,18,0x4a2431)
    }
    for(let i=0;i<10;i++) timber(p,r,x-47+i*10,v-19,3,14,0x4c2336)
    timber(p,r,x-49,v-20,98,4,brace)
    p.poly(dark,x-47,v-53,x-11,v-73,x+15,v-73,x+47,v-53)
    p.line(x-47,v-54,x-10,v-74,bright)
    p.line(x-10,v-74,x+15,v-74,cream)
    timber(p,r,x-48,v-55,96,6,0x68273b)
    p.rect(x+24,v-101,2,38,INK)
    p.row(x+17,v-94,16,0x3a2337);p.row(x+15,v-88,20,0x3a2337)
    p.dot(x+24,v-102,FLAME)
    p.animate('ribbon',x+25,v-99,19,r.next()*6,0xdc4c39)
    lantern(p,x+42,v-53,6)
  } else {
    // Hoop-bound water tank and swing-away iron filling spout.
    const radius=r.int(31,39), lid=v-r.int(63,82)
    const steel=r.chance(.47)
    const base=steel?0x4a4456:0x733135
    p.rect(x-radius,lid,2*radius,7,dark)
    for(let i=-radius;i<=radius;i++) {
      const u=i/radius, d=Math.round(Math.sqrt(1-u*u)*5)
      const c=mix(dark,base,.1+.89*(.5+.5*u))
      const color=i%6===0?0x2a192d:i%6===1?mix(c,bright,.18):c
      p.rect(x+i,lid+d,1,v-lid-9,color)
      for(let j=0;j<3;j++) p.rect(x+i,r.int(lid+d+3,v-17),1,r.int(2,7),mix(c,INK,r.next()*.47))
      for(let k=0;k<4;k++) {
        const a=lid+Math.round(k*(v-13-lid)/3)+d
        p.rect(x+i,a,1,4,0x211729)
        p.dot(x+i,a,.1<u&&u<.63?0xc5704c:0x76424b)
        if(i%17===0) p.dot(x+i,a+1,0xd89365)
      }
      if(u>.9) p.rect(x+i,lid+2,1,v-lid-11,0xa35239)
    }
    for(let j=0;j<17;j++) {
      const n=radius+4-Math.round((radius+4)*(j/17))
      p.row(x-n,lid-j,2*n+1,j%4===1?0x492238:0x5b293a)
      p.dot(x+n,lid-j,0xd37443)
    }
    p.row(x-7,lid-16,14,bright)
    p.rect(x+radius-1,v-29,6,88,0x22182d)
    p.rect(x+radius+2,v-28,2,86,0x7f4c50)
    p.rect(x+radius-2,v+47,51,8,INK)
    p.row(x+radius-1,v+48,48,0x935043)
    p.rect(x+radius+39,v+51,9,21,dark)
    p.rect(x+radius+40,v+53,2,16,0x653748)
    p.line(x+radius+1,v-21,x+radius+44,v+48,INK)
    p.rect(x+radius+38,v+68,11,3,0xa55c48)
    p.animate('rill',x+radius+44,y-1,7,r.next()*6,0xf5a564)
  }
}

function bicycle(p:Plate,r:Random,x:number,y:number) {
  fence(p,r,x-77,y,145,false)
  const v=y-16
  for(const u of [x-24,x+24]) {
    for(let j=0;j<8;j++) {
      const a=Math.PI*j/8, dx=Math.cos(a)*14, dy=Math.sin(a)*14
      p.line(u-dx,v-dy,u+dx,v+dy,j%2?0x634057:0x9d625e)
    }
    for(let k=0;k<136;k++) {
      const a=k*Math.PI/68
      for(let i=14;i<17;i++) p.dot(u+Math.cos(a)*i,v+Math.sin(a)*i,
        i===14?0xce7551:i===16&&Math.cos(a)>.87?0xffba6c:INK)
    }
    p.oval(u,v,2,2,0xd08c60)
    p.dot(u,v,INK)
  }
  // Unmistakable sloping double top tube, bell, and a basket of wildflowers.
  const body=r.pick([0x35858e,0xaa3237,0x39446f])
  for(let i=0;i<3;i++) {
    const c=i===0?0xa75d52:i===1?body:INK
    p.loop(c,x-24,v+i,x-8,v-21+i,x,v+3+i,x-24,v+i)
    p.loop(c,x-7,v-18+i,x+15,v-24+i,x,v+3+i)
    p.line(x+13+i,v-29,x+24+i,v,c)
  }
  p.oval(x,v+3,5,5,INK);p.oval(x,v+3,4,4,0x82505a)
  p.line(x-4,v-2,x+5,v+10,0xce845b);p.row(x+2,v+10,7,INK)
  p.line(x-7,v-17,x-10,v-27,0xc07452)
  p.oval(x-10,v-28,7,2,0x291733)
  p.line(x+14,v-29,x+10,v-35,0xa06a64)
  p.row(x+5,v-35,13,INK);p.row(x+5,v-36,9,0xd39265)
  p.dot(x+16,v-36,FLAME)
  for(let i=0;i<4;i++)florets(p,r,x+23+i,v-26,r.pick([0,2,4]),r.int(5,11))
  p.poly(0x82413a,x+17,v-33,x+34,v-33,x+31,v-22,x+20,v-22)
  for(let i=0;i<4;i++)p.row(x+17+i,v-33+i*3,18-i*2,i?0xd07846:0xffb65c)
  p.animate('ribbon',x+31,v-29,12,r.next()*6,0xce4935)
}

function camp(p:Plate,r:Random,x:number,y:number) {
  const h=r.int(44,63), top=y-h
  p.oval(x,y-1,75,5,0x271832)
  for(let i=-1;i<=1;i+=2) {
    p.line(x-28,top,x+(i<0?-89:45),y-4,0x5c3440)
    p.rect(x+(i<0?-90:45),y-8,2,9,0x251429)
  }
  const c=r.pick([0x8f3b2c,0xbf4c2d,0x52726d])
  p.poly(INK,x-68,y,x-28,top-2,x+30,top+2,x+69,y)
  p.poly(c,x-28,top,x+29,top+3,x+66,y-4,x+5,y-3)
  for(let j=0;j<3;j++) {
    const u=x-28+j*22
    p.line(u,top+2,u+34,y-4,0x6a2e35)
    p.line(u+1,top+2,u+36,y-4,0xe88640)
    p.line(u+7,top+10,u+27,y-7,mix(c,0xf39c57,.32))
  }
  p.poly(0x5f2630,x-64,y-4,x-28,top,x+5,y-3)
  p.poly(0x2a182e,x-58,y-4,x-28,top+10,x-3,y-4)
  p.line(x-60,y-5,x-28,top+3,bright)
  p.line(x-28,top+3,x+6,y-5,0xe36b31)
  p.line(x-28,top,x+28,top+3,cream)
  p.rect(x-28,top-6,3,8,dark)
  lantern(p,x-27,top+16,8)
  // A pair of hiking boots outside the flap.
  for(let i=0;i<2;i++) {
    const u=x-49+i*10
    p.rect(u,y-10,8,10,0x4b2235)
    p.rect(u-4,y-4,11,5,0x2a142b)
    p.row(u,y-10,8,0xd7673b)
    p.row(u+1,y-8,3,0xf0a850)
    p.row(u-1,y-6,4,0xda7742)
  }
  rock(p,r,x+69,y,23,16,true)
  p.rect(x+63,y-25,7,10,0x922035)
  p.row(x+62,y-25,9,cream);p.rect(x+70,y-23,3,4,0xff9258)
  p.animate('smoke',x+66,y-26,3,r.next()*6)
}

function windsock(p:Plate,r:Random,x:number,y:number) {
  const h=r.int(81,126)
  for(let i=0;i<4;i++)rock(p,r,x+r.int(-28,32),y,r.int(9,19),r.int(6,19))
  p.rect(x-2,y-h,4,h,INK)
  p.rect(x,y-h+1,1,h-4,0xb97153)
  p.oval(x,y-h,3,3,0xd78552)
  p.dot(x+1,y-h-2,cream)
  p.animate('sock',x+1,y-h+3,r.int(35,51),r.next()*6,0xd94c2c)
  for(let i=0;i<6;i++) {
    p.rect(x+5+i*3,y-2-i,7,4,0x4d2a3c)
    p.row(x+5+i*3,y-2-i,6,0x95534a)
  }
  rock(p,r,x-13,y+1,17,16,true)
}

function canoe(p:Plate,r:Random,x:number,y:number) {
  const c=r.pick([0xab312d,0x317582,0x974733])
  p.oval(x,y-13,54,4,0x44274a)
  for(let j=-64;j<=64;++j) {
    const a=(j/64)**4, h=Math.round(a*10), d=Math.round(15*(1-a))
    const v=y-24-h
    p.rect(x+j,v,1,d+1,INK)
    p.rect(x+j,v+1,1,d-2,c)
    p.dot(x+j,v,cream)
    p.dot(x+j,v+2,0x6a2633)
    p.dot(x+j,v+d,0xe58959)
    if(Math.abs(j)%17===0) p.dot(x+j,v+4,0xeca05a)
  }
  for(const off of [-33,28]) p.rect(x+off,y-27,9,3,0xbf7748)
  p.row(x-39,y-16,76,mix(c,0xffcf7c,.27))
  for(let i=0;i<3;i++) p.line(x-24,y-35+i,x+24,y-8+i,i?0x8e4841:bright)
  p.poly(0xad6640,x+17,y-12,x+34,y-9,x+34,y-3,x+28,y-1,x+14,y-9)
  p.line(x+20,y-11,x+34,y-8,cream)
  for(let j=0;j<6;j++) p.animate('rill',x+r.int(-41,41),y-r.int(6,11),r.int(7,17),r.next()*6,0xf89468)
  timber(p,r,x+75,y-49,9,50,0x694044)
  p.loop(0xffc371,x+61,y-31,x+69,y-28,x+80,y-44,x+80,y-37)
  for(let i=0;i<3;i++) p.row(x+74,y-44+i*3,11,0xb8754f)
}

function angler(p:Plate,r:Random,x:number,y:number) {
  for(const side of [-1,1]) {
    const u=x+side*14
    p.line(u,y,x-side*14,y-21,0xd1956d)
    p.line(u+1,y,x-side*14+1,y-21,INK)
    p.line(u,y-22,u+side*3,y-44,0xc17b5b)
    p.rect(u-1,y-44,4,5,0x29172c)
  }
  timber(p,r,x-15,y-21,31,5,0x5f685d)
  p.rect(x-16,y-42,33,10,0x35737b)
  p.row(x-16,y-42,33,0x83ac96)
  for(let j=0;j<3;j++)p.row(x-15,y-40+j*3,31,0x36455a)
  p.poly(0x4d3849,x+28,y-2,x+24,y-18,x+46,y-18,x+42,y-2)
  p.row(x+24,y-17,23,0xe29864)
  p.line(x+43,y-16,x+41,y-3,0xae7c62)
  p.loop(0xd39268,x+25,y-15,x+31,y-25,x+39,y-25,x+45,y-15)
  for(let i=0;i<2;i++) p.loop(i?0x995346:INK,x-18,y-3+i,x-43,y-45+i,x-64,y-60+i,x-76,y-62+i)
  p.line(x-76,y-61,x-80,y-26,0x937085)
  p.rect(x-82,y-26,4,3,0xe7442d)
  p.row(x-82,y-23,4,FLAME)
  p.animate('rill',x-89,y-22,18,r.next()*6,0xfeb983)
}

function hives(p:Plate,r:Random,x:number,y:number) {
  for(let i=0;i<3;i++) {
    const u=x-68+i*51+r.int(-5,5)
    const count=r.int(2,4), roof=y-12-count*12
    const color=r.pick([0xb8772d,0xbc7351,0x507d79,0x896066])
    p.rect(u,y-11,35,10,0x291732)
    for(let k=0;k<count;k++) {
      const v=roof+k*12
      timber(p,r,u,v,35,13,color)
      p.row(u+12,v+6,11,INK);p.row(u+13,v+5,9,0xffac56)
      p.rect(u+28,v+1,5,11,mix(color,INK,.32))
    }
    p.row(u-3,roof,41,0xe68a4c)
    p.rect(u-3,roof-4,41,4,0x321c2c);p.row(u-3,roof-4,41,0xffba66)
    rock(p,r,u+17,roof-4,7,5)
    p.animate('insect',u+10,roof-12,9,r.next()*6)
    florets(p,r,u+32,y-1,0,16)
  }
}

function orchard(p:Plate,r:Random,x:number,y:number) {
  p.rect(x-31,y-75,4,74,0x372138)
  p.line(x-29,y-74,x-29,y-2,0xb57655)
  for(let i=0;i<7;i++) {
    const u=x-89+i*17
    const c=i%2?0xbb4933:0xefae62
    p.poly(c,x-30,y-89,u,y-60,u+17,y-60)
    p.oval(u+8,y-60,9,4,mix(c,INK,.24))
  }
  p.line(x-89,y-60,x-30,y-89,cream)
  p.line(x-30,y-89,x+30,y-60,bright)
  p.oval(x-30,y-90,3,3,0x522538)
  timber(p,r,x-60,y-26,127,8,timberRed)
  timber(p,r,x-55,y-20,8,20,0x744148)
  timber(p,r,x+55,y-20,8,20,0x744148)
  for(let j=0;j<4;j++) {
    const u=x-55+j*30
    for(let k=0;k<9;k++) {
      const a=u+5+(k%4)*5+r.int(-2,2), b=y-39+Math.floor(k/4)*3+r.int(-1,1)
      p.oval(a,b,3,3,j%2?0xdf7525:0xb72934)
      p.dot(a+1,b-2,cream);p.dot(a-1,b-3,0x565339)
    }
    timber(p,r,u,y-35,28,10,0x965135)
    p.row(u+8,y-32,10,0x4e2d39)
  }
  lantern(p,x-79,y-58,4)
}

export function landmark(p:Plate,r:Random,kind:District,at:number) {
  const u=r.int(113,143)
  switch (kind) {
    case 'tank': case 'lookout': tower(p,r,u,at,kind==='lookout'); break
    case 'bicycle': bicycle(p,r,u,at); break
    case 'camp': camp(p,r,u,at); break
    case 'windsock': windsock(p,r,u,at); break
    case 'canoe': canoe(p,r,u,at); break
    case 'angler': angler(p,r,u,at); break
    case 'hives': hives(p,r,u,at); break
    case 'orchard': orchard(p,r,u,at); break
    default: return
  }
  for(const s of [-1,1]) for(let j=0;j<4;j++) {
    const x=u+s*r.int(74,96)
    tussock(p,r,x,at,r.int(7,16))
    if(j===1) florets(p,r,x,at,kind==='hives'?0:r.int(0,4),r.int(11,21))
  }
}
