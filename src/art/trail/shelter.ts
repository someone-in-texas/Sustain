import { HONEY, FLAME, INK, LAMP, Plate, Random, mix, tint } from './brush'
import { florets } from './flora'

const wine = 0x4d2332, rust = 0xa54b37, umber = 0x663138, hem = 0xe08249
const roofs = [
  [0x221c36,0x39293f,0x50364c,0x7a4653,0xc26752],
  [0x301534,0x5f2435,0x8f3731,0xb64230,0xe96537],
  [0x251932,0x372842,0x524155,0x835668,0xb97667],
  [0x221731,0x3c2840,0x57333b,0x885040,0xc77349],
] as const

export function timber(p:Plate,r:Random,x:number,y:number,w:number,h:number,base:number) {
  p.rect(x,y,w,h,INK)
  p.rect(x+1,y+1,w-2,h-2,base)
  p.rect(x+w-2,y+1,1,h-1,tint(base,.26))
  p.row(x+1,y+1,w-2,tint(base,.51))
  for (let k=0;k<Math.floor(w*h/21);k++) {
    const u=r.int(x+1,x+w-2),v=r.int(y+2,y+h-2)
    p.rect(u,v,w>h?Math.min(x+w-1-u,r.int(2,9)):1,h>w?Math.min(y+h-1-v,r.int(2,9)):1,
      tint(base,r.chance(.58)?-.37:.17))
  }
}
function wall(p:Plate,r:Random,x:number,y:number,w:number,h:number,base:number) {
  const rows = Math.ceil(h/8)
  p.rect(x,y,w,h,0x23132a)
  for (let i=0;i<rows;++i) {
    const v = y+i*8
    const shade = tint(base,r.next()*.16-.09)
    p.rect(x,v,w,6,shade)
    p.row(x,v,w,tint(shade,.19))
    p.row(x,v+5,w,tint(shade,-.31))
    for (let k=0;k<w/9;k++) p.row(x+r.int(0,w-13),v+r.int(1,5),r.int(2,11),tint(shade,r.next()*.36-.24))
    if (r.chance(.35)) {
      const u=x+r.int(4,w-8)
      p.rect(u,v,1,6,0x331732)
      p.dot(u-2,v+2,0x872f36)
    }
  }
}
function sash(p:Plate,r:Random,x:number,y:number,w:number,h:number,lit:boolean) {
  p.rect(x-5,y-4,w+10,h+12,0x241329)
  timber(p,r,x-4,y-3,w+8,h+8,0x84402f)
  p.rect(x-1,y-1,w+2,h+2,INK)
  for (let i=0;i<h;i++) {
    const a=i/h
    const c=lit ? mix(0xcc5528,0xffdb79,a) | LAMP : mix(0x321d46,0xd96650,a*.73)
    p.row(x,y+i,w,c)
  }
  if (lit) {
    // Filtered lamp behind pinned-back curtains.
    const k = r.int(2,Math.max(3,w-3))
    for (let i=0;i<h;i++) {
      const n=Math.round((1-Math.sin(Math.PI*i/h)) * w*.21)
      p.row(x,y+i,n+2,0x1ac422c)
      p.row(x+w-n-2,y+i,n+2,0x1bc502a)
      p.dot(x+n+1,y+i,0x1ffac3d)
      p.dot(x+w-n-2,y+i,0x1ffae40)
    }
    p.rect(x+k,y+h-7,2,7,0x652434)
    p.row(x+k-1,y+h-8,4,0x652434)
    p.rect(x+k,y+h-9,2,1,0x642336)
    p.animate('light',x+w/2,y+h*.65,w*.92,r.next()*6,0xff7922)
  } else {
    p.line(x+1,y+h*.83,x+w*.6,y+h*.35,0x9e4862)
    p.line(x+2,y+h*.83,x+w*.6+1,y+h*.35,0xb65656)
  }
  p.rect(x+Math.floor(w*.5),y,2,h,0x4f2431)
  p.rect(x,y+Math.floor(h*.5),w,2,0x532331)
  p.row(x-5,y+h+3,w+10,0xe88443)
  p.row(x-5,y+h+4,w+10,0x6f3435)
  p.row(x-5,y+h+5,w+10,0x27182d)
}
function roof(p:Plate,r:Random,x:number,y:number,w:number,h:number,palette:typeof roofs[number],inset:number) {
  const [dark,shade,mid,bright,rim] = palette
  const slope = Math.ceil(h/6)
  for (let i=0; i<slope; ++i) {
    const v=y+i*6
    const l=x+Math.round((slope-i-1)*inset/slope), width=w-2*(l-x)
    p.rect(l-1,v,width+2,7,dark)
    p.rect(l,v+1,width,4,mid)
    p.row(l-1,v,width+2,bright)
    for (let j=l+r.int(0,8);j<l+width-5;j+=r.int(7,12)) {
      const len=Math.min(l+width-j,r.int(4,8))
      if (r.chance(.44)) p.rect(j,v+1,len,4,r.chance(.37)?bright:shade)
      p.rect(j,v+1,1,5,dark)
      if (r.chance(.37)) p.row(j+1,v+1,len-1,bright)
    }
    p.row(l+width-4,v,5,rim)
    if (r.chance(.5)) p.row(l+r.int(0,width-14),v,r.int(4,11),rim)
  }
  p.row(x+inset,y,w-2*inset,rim)
  timber(p,r,x-2,y+6*slope,w+4,6,shade)
  p.row(x-1,y+6*slope,w+2,rim)
}
function chimney(p:Plate,r:Random,x:number,y:number) {
  p.rect(x,y,14,48,0x321831)
  for (let i=0;i<10;i++) {
    const v=y+i*5
    p.rect(x,v,13,4,0x6a2e36)
    p.rect(x+10,v,3,4,0xa44d39)
    p.row(x,v,13,0x924039)
    p.rect(x+3+5*(i%2),v,1,4,0x472134)
    p.dot(x+12,v+2,0xde7346)
  }
  timber(p,r,x-2,y-3,18,5,0x4b2a3e)
  p.row(x-2,y-3,18,0xee9551)
  p.animate('smoke',x+7,y-5,15,r.next()*6)
}
function clapboard(p:Plate,r:Random,cx:number,y:number,w:number,h:number) {
  for (let i=0; i<h; i++) {
    const d=Math.round(w*i/h)
    p.row(cx-d,y+i,d*2+1,i%6===0?0x271529:i%6===1?0x884030:0x592331)
  }
  for (const dir of [-1,1]) {
    for (let i=0;i<8;i++) {
      p.line(cx,y+i-5,cx+dir*(w+5),y+h+i-1,[hem,rust,umber,0x482031,0x2c1928,INK,INK,0x381a25][i])
    }
    p.line(cx,y+h-6,cx+dir*(w*.52),y+h*.61,wine)
  }
  const v = y+Math.round(h*.66)
  p.oval(cx,v,9,9,0x231229); p.oval(cx,v,7,7,0xa35138); p.oval(cx,v,6,6,HONEY)
  p.rect(cx-1,v-6,2,13,0x4c2430); p.rect(cx-6,v-1,13,2,0x4c2430)
  if(r.chance(.65)) p.animate('light',cx,v,11,r.next()*6)
}

export function lantern(p:Plate,x:number,y:number,h:number) {
  p.line(x,y,x,y+h,INK)
  p.line(x+1,y,x+1,y+h,0x753448)
  const v = y+h
  p.loop(INK,x-2,v+1,x-2,v,x,v-2,x+2,v,x+2,v+1)
  p.poly(INK,x-2,v,x+2,v,x+6,v+4,x+4,v+14,x-4,v+14,x-6,v+4)
  p.row(x-5,v+3,11,0xa24b2d)
  p.rect(x-3,v+5,7,7,0x1e45821)
  p.rect(x-2,v+5,5,7,HONEY)
  p.rect(x-1,v+7,3,4,FLAME)
  p.row(x-4,v+13,9,0xbc5f33)
  p.row(x-3,v+14,7,INK)
  p.animate('light',x,v+8,24,.14)
}

function veranda(p:Plate,r:Random,l:number,bottom:number,w:number,base:number) {
  const q = l+w-3
  for (let x=l+10; x<q-6; x+=9) {
    timber(p,r,x,bottom-19,4,21,0x5e2535)
  }
  timber(p,r,l,bottom-22,w,5,base)
  for (let x=l+5;x<q-2;x+=r.int(9,18)) {
    p.dot(x,bottom-22,0xf29c49)
    p.dot(x,bottom-20,0x8d3d36)
  }
  for (const x of [l,q-3]) {
    timber(p,r,x,bottom-25,7,27,rust)
    p.row(x-1,bottom-26,9,hem)
    p.row(x,bottom-27,7,0xefae60)
  }
}

export function porch(p:Plate,r:Random,cx:number,y:number) {
  const w=r.int(152,190), x=cx-Math.floor(w/2), right=x+w
  const peak = r.chance(.67)
  const upstairs = r.chance(.34)
  const roofY = y - (upstairs ? 142 : 106) - r.int(0,12)
  const palette = r.pick(roofs), wallColor = r.pick([0x632632,0x783936,0x64323d,0x4d293b])
  const door = r.chance(.5) ? x+47:right-47
  const offset = door < cx ? -1:1
  const ledge = y-10
  const eave = y-74
  p.oval(cx-7,y,w*.58,10,0x1b142c)
  // Lit attic and warm back wall recessed in a long cool veranda.
  wall(p,r,x,roofY+21,w,y-roofY-21,wallColor)
  chimney(p,r, offset===1 ? x+19 : right-34,roofY-r.int(9,24))
  roof(p,r,x-7,roofY,w+14,30,palette,r.int(4,16))
  if (peak) clapboard(p,r,door,roofY-11,35,43)
  if (upstairs) {
    const cols = r.chance(.6) ? 3 : 2
    for(let i=0;i<cols;i++) sash(p,r,x+Math.round((i+.5)*w/cols)-10,roofY+44,20,17,r.chance(.45))
  }
  // Three-quarter view of a thick front door, old brass knob, screened top.
  timber(p,r,door-15,ledge-54,31,57,0x472133)
  timber(p,r,door-12,ledge-51,25,52,r.pick([0x854233,0x2f3641,0x7a2b35]))
  p.rect(door-9,ledge-46,19,22,0x1b1325)
  p.rect(door-8,ledge-45,17,20,0x1db602b)
  p.rect(door-8,ledge-35,17,9,HONEY)
  p.rect(door,ledge-45,1,20,wine); p.rect(door-8,ledge-37,17,1,wine)
  p.rect(door-8,ledge-21,17,16,0x3e1b2b); p.rect(door-7,ledge-20,15,14,0x6d2e30)
  p.rect(door+7,ledge-25,3,5,0x451826); p.dot(door+8,ledge-24,FLAME)
  const wx = door < cx ? cx-3 : x+18
  sash(p,r,wx,ledge-42,26,24,true)
  sash(p,r,wx+40,ledge-42,23,24,r.chance(.68))
  timber(p,r,x-4,ledge,w+8,10,0x482436)
  p.row(x-3,ledge,w+6,0xe3864c)
  for (let i=0;i<3;++i) timber(p,r,door-23-i*2,ledge+i*4,46+i*4,5,0x642c35)
  if (door<cx) veranda(p,r,door+24,ledge,right-door-24,0x773734)
  else veranda(p,r,x,ledge,door-24-x,0x773734)
  const postXs = [x+3,door+offset*23,door-offset*24,right-9]
  for (const u of postXs) {
    timber(p,r,u,eave+16,7,ledge-eave-14,0x5f2930)
    p.line(u+6,eave+23,u+6,ledge-5,0xd47541)
    p.rect(u-1,eave+24,9,3,0x4c2431)
    p.rect(u-1,ledge-7,9,7,0x2d192c)
    for (const dir of [-1,1]) {
      p.line(u+3,eave+31,u+3+dir*10,eave+21,0x22162a)
      p.line(u+3,eave+30,u+3+dir*10,eave+20,0x8e4131)
    }
  }
  roof(p,r,x-10,eave-4,w+20,17,palette,9)
  lantern(p,door-offset*14,eave+18,3)
  // A wooden flower box, lean-to, laundry line, or split logs under the windows.
  if (r.chance(.48)) {
    const box = wx+15
    for (let i=0;i<6;i++) florets(p,r,box+i*5,ledge-26,r.chance(.5)?0:3,r.int(4,9))
    timber(p,r,box-4,ledge-26,36,7,0x823639)
  } else {
    for (let i=0;i<4;i++) for (let j=0;j<6-i;j++) {
      const u = wx+15+j*7+i*3, v=ledge+4-i*5
      p.oval(u,v,4,4,0x33192a)
      p.oval(u,v,3,3,0x945238)
      p.dot(u+1,v,0xf5a855)
      p.dot(u-1,v-1,0xcd7c4a)
    }
  }
  if (r.chance(.42)) {
    for(let i=0;i<3;i++) {
      const u=wx+9+i*14
      p.animate('laundry',u,eave+22,9+i*2,r.next()*6,r.pick([0xeca373,0x952644,0x558282]))
    }
  }
  // Letterbox and a small raised red flag.
  const mail = door < cx ? right-7:x+5
  timber(p,r,mail,y-29,5,31,0x592836)
  p.oval(mail+2,y-36,10,5,INK)
  p.rect(mail-8,y-36,21,7,INK)
  p.rect(mail-7,y-37,19,6,0x45304c)
  p.row(mail-5,y-39,15,0x9f5351)
  p.rect(mail,y-44,2,10,0xa52337)
  p.rect(mail+1,y-45,5,4,0xcd2533)
  p.row(mail+1,y-45,5,0xff7648)
}

export function fence(p:Plate,r:Random,x:number,y:number,width:number,rope=false) {
  const count=Math.floor(width/41)
  const pitch=width/count
  for(let i=0; i<=count; ++i) {
    const u=Math.round(x+i*pitch)
    const h=r.int(24,32)
    timber(p,r,u,y-h,6,h+2,r.chance(.45)?0x422339:0x69393f)
    p.row(u-1,y-h-1,8,hem)
    p.dot(u+1,y-h+1,0xffc260)
    if(i>0 && rope) {
      for(let j=0;j<Math.ceil(pitch);j++) {
        const v=y-20+Math.round(Math.sin(j*Math.PI/pitch)*7)
        p.row(u-j,v,2,0x1c1225)
        p.row(u-j,v-1,2,0x86504a)
      }
    }
  }
  if(!rope) {
    for(const h of [10,21]) {
      timber(p,r,x-4,y-h,width+14,5,0x5c303c)
      for(let i=0;i<=count;i++) p.dot(x+i*pitch+2,y-h+2,INK)
    }
  }
}

export function telegraph(p:Plate,r:Random,x:number,y:number,h:number) {
  const top=y-h
  timber(p,r,x-5,top,10,h+6,0x4e273b)
  p.rect(x+3,top+1,1,h-1,0xab5343)
  for(let i=0;i<h;i+=11) {
    p.row(x-4,top+i,4,0x251628)
    p.row(x,top+i+1,3,0x793537)
  }
  for(const v of [top+6,top+22]) {
    timber(p,r,x-26,v,53,6,0x5b2d3e)
    p.line(x-17,v+5,x,v+18,INK); p.line(x+17,v+5,x,v+18,INK)
    for(const u of [-23,-13,13,23]) {
      p.rect(x+u-1,v-5,3,6,0x1e1227)
      p.row(x+u-2,v-4,5,0x462a46)
      p.row(x+u,v-5,2,0xb7735b)
      p.dot(x+u+1,v-6,0xfcb86b)
    }
  }
  p.rect(x-8,y-61,16,17,0x26162a)
  p.rect(x-7,y-60,14,15,0x8e514b)
  p.row(x-7,y-60,14,0xfda558)
  p.loop(INK,x+1,y-58,x-2,y-53,x+2,y-53,x-1,y-47)
  if(r.chance(.47)) {
    p.loop(INK,x+3,top+13,x+11,top+42,x+12,y-68,x+4,y-60)
    p.line(x+4,top+15,x+8,top+33,INK)
  }
  // A red tell-tale catches the wind.
  p.animate('ribbon',x+4,top+48,13,r.next()*6,0xe75033)
}
