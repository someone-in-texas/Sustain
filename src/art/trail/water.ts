import type { Age, Ctx, Walk } from '../types'
import { STAGE } from '../../game/map'
import { sunX } from '../valley'
import { Plate, Random, INK, mix, tint } from './brush'
import { drift, smooth, trailY } from './route'
import { rock } from './earth'
import { fence, lantern } from './shelter'
import { rushes, tussock, spruce } from './flora'

const west = STAGE.station.min, east = STAGE.ridge.max
const horizon = 212

/** The lake borrows the actual geometry behind the player. Capture the
 * skyline before painting reeds or the near bluff, keeping one still horizon. */
let mirrored: Ctx | undefined
export function reflect(c:Ctx,s:Walk) {
  if(s.age!==2) return
  const x0=Math.max(0,Math.min(640,east+89-s.camera))
  const x1=Math.max(0,Math.min(640,west-89-s.camera))
  const w=x0 < 640 ? 640-x0 : x1
  if(!w) return
  const u=x0<640?x0:0
  if(!mirrored) {
    const strip=document.createElement('canvas')
    strip.width=640;strip.height=80
    mirrored=strip.getContext('2d')!
    mirrored.imageSmoothingEnabled=false
  }
  mirrored.save()
  mirrored.translate(0,80)
  mirrored.scale(1,-1)
  mirrored.drawImage(c.canvas,0,horizon-80,640,80,0,0,640,80)
  mirrored.restore()
  c.save()
  c.beginPath(); c.rect(u,horizon,w,80); c.clip()
  c.drawImage(mirrored.canvas,0,horizon)
  // Repeated scan lines break a reflection without shearing the silhouette.
  const phase=s.reduced?0:s.t
  const strength=s.reduced ? 0 : .68+s.wind*.7
  for(let j=0;j<54;j+=2) {
    const tilt=Math.round((.9*Math.sin(1.43*phase+j*.42)+.64*Math.cos(.7*phase+j*2.33))*strength)
    const dy=Math.round(1.6*Math.sin(j*4.23+phase*.7))
    if(tilt || dy) c.drawImage(mirrored.canvas,0,Math.max(0,j+dy),640,1,tilt,horizon+j,640,1)
  }
  c.globalAlpha*=.39
  c.fillStyle='#191e48'
  c.fillRect(u,horizon,w,80)
  // The moving reflection sits under the notch. The pedal holds a few
  // more strands of it above water, even on a windless evening.
  if(s.reduced){ c.restore();return }
  const x=sunX(s.camera,s.seed)
  const blue=smooth((s.night-.32)/.52)
  for(let j=0;j<30;j++) {
    const sway=Math.sin(j*4.42+phase*.67)*Math.sin(j*2.4+phase*.51)
    const v=236+j-Math.round(12*s.night)
    const q=1-Math.abs(j-13)/19
    c.globalAlpha=(.2+.49*s.sustain)*q*(.64+.36*sway)*(1-.42*s.night)*(.48+.52*s.glow)
    c.fillStyle=blue>.53 ? (j%3?'#8a89dc':'#d4e5ff') : (j%3?'#ff9d57':'#fff5a5')
    c.fillRect(x+Math.round(18*Math.cos(j*3.03)*q+7*sway)-5,v,Math.ceil(8+7*q+11*s.sustain),1)
  }
  c.restore()
}

/** Reeds throw short, broken shadows across the reflection. Near town,
 * a bank gradually rises over the water behind the last stretch of path. */
export function shore(p: Plate, r: Random, seed: number, start: number) {
  const y0 = trailY(seed,2,start)
  for(let x=0;x<p.w;++x) {
    const wx=start+x, d=Math.max(west-wx,wx-east)
    const near = Math.round(smooth((d-9)/77)*(1-smooth((d-102)/124))*64)
    const cap = Math.round(horizon-5+drift(seed^0xbad1,wx,39)*4+drift(seed^0x7218,wx,8)*3)
    if (near > 0) {
      const y=268-near + Math.round(7*drift(seed^0x164e,wx,11))
      p.rect(x,y,1,272-y,0x32243f)
      p.rect(x,y,1,6,0x54344c)
      p.rect(x,y+r.int(0,5),1,4,0x75404e)
      if (r.chance(.57)) p.row(x,y-1,2,0xae615a)
      if (r.chance(.42)) p.rect(x,y-r.int(2,8),1,9,0x291f3a)
      if(d<107)continue
    }
    if(d<107)continue
    // Distant bank, reflected tree line and sparkle.
    if (cap < horizon) {
      p.rect(x,cap,1,horizon-cap+1,0x452952)
      if (r.chance(.45)) p.rect(x,cap-r.int(1,4),1,4,0x352246)
    }
    if (r.chance(.05)) {
      p.row(x,horizon-2,2,0x1ffc872)
      p.dot(x+1,horizon+1,0x1d57d57)
      p.animate('rill',x,horizon+3,r.int(2,6),r.next()*6,0xffaf55)
    }
  }
  const inlet = start===west-256 ? 166 : start===east ? 89 : undefined
  if(inlet) {
    for(let j=0;j<7;++j) {
      const x=inlet+r.int(-53,50), y=248+r.int(-2,10)
      spruce(p,r,x,y,r.int(38,108),.12)
    }
    for(let j=0;j<24;++j) {
      const x=inlet+r.int(-56,54), y=251+Math.floor(j*.64)
      rock(p,r,x,y,r.int(7,18),r.int(6,23),r.chance(.33))
    }
    for(let j=0;j<8;j++) {
      const u=inlet+r.int(-63,63)
      rock(p,r,u,265,r.int(6,14),r.int(4,13),true)
      tussock(p,r,u-5,266,r.int(12,24),r.chance(.45),true)
    }
  }
  for(let j=0;j<85;++j) {
    const x=r.int(0,255), y=r.int(horizon+2,258)
    if(Math.max(west-(start+x),start+x-east)<184)continue
    const opacity = y>239?.72:.42
    if (r.chance(opacity)) p.row(x,y,r.int(2,9),r.pick([0x553c69,0x67416d,0x432d59,0x784775]))
    if (j % 8 === 1) p.animate('rill',x,y,r.int(2,9),r.next()*6,r.pick([0xf18d82,0xe8a996,0x9981ab]))
  }
  for(let i=0;i<7;i++) {
    const x=r.int(0,255), y=y0-r.int(12,19)
    p.oval(x,y,r.int(8,23),r.int(3,6),0x342238)
  }
}

export function inlet(p:Plate,r:Random,seed:number,start:number) {
  for(let u=0;u<p.w;++u) {
    const wx=start+u
    const ref=trailY(seed,2,wx)
    const d=Math.max(west-wx,wx-east)
    const edge=ref+Math.round(24+drift(seed^0xc985,wx,49)*17+drift(seed^0x651a,wx,9)*4+64*(1-smooth((d-15)/127)))
    const blend=drift(seed^0xe3da,wx,257)
    for(let v=edge;v<360;v++) {
      const d=(v-edge)/80
      const c=mix(0x30213f,0x4e3b6c,blend*.68+d*.24)
      p.dot(u,v,c)
    }
    p.dot(u,edge,0x28152d)
    if (r.chance(.6)) p.dot(u,edge+1,0x744967)
  }
  for(let i=0; i<100;i++) {
    const x=r.int(0,255), y=r.int(318,365)
    if(Math.max(west-(start+x),start+x-east)<124)continue
    if (y<337 && p.sample(x,y)!==0x28152d && r.chance(.53)) continue
    p.row(x,y,r.int(2,14),r.pick([0x643956,0x542a4e,0x2c1d3e,0x573762]))
    if(i%18===0) p.animate('rill',x,y,r.int(3,12),r.next()*6,0xcf8491)
  }
  for(let i=0; i<7; ++i) {
    const x=r.int(0,255)
    rock(p,r,x,r.int(303,321),r.int(5,15),r.int(6,16),r.chance(.26))
  }
}

function creek(p:Plate,r:Random,y:number) {
  const near = y + 15
  for(let j=0;j<360-near;j++) {
    const x=128+Math.round(Math.sin(j*.066)*15), w=79+Math.round(j*.24)
    const c=mix(0x291e3c,0x4a3b6d,j/(360-near))
    p.row(x-w,near+j,w*2,c)
    p.row(x-w+r.int(0,15),near+j,r.int(3,12),0x231939)
    p.row(x+w-r.int(14,21),near+j,r.int(3,12),0x1d1932)
    const x0=x+r.int(-w+3,w-19)
    p.row(x0,near+j,r.int(1,15),r.pick([0x614771,0x5d4067,0x372753,0x794863]))
    if(r.chance(.62)) p.row(x+Math.round(j*.43)+r.int(-27,8),near+j,r.int(3,19),r.pick([0xad5a6b,0xc5646a,0xe76b62,0xf9a057]))
    if(j%5===2) p.animate('eddy',x+r.int(-w+5,w-16),near+j,r.int(4,11),r.next()*6)
  }
  for(let i=0;i<21;i++) {
    const x=r.int(42,211)
    const v=r.int(near+8,360)
    const w=r.int(3,11)
    p.oval(x,v+1,w+3,2,0x352650)
    p.row(x-w,v+2,w*2,0x886285)
    rock(p,r,x,v,w,r.int(3,9))
    if(r.chance(.33)) p.animate('rill',x,v+3,w*2,r.next()*6,0xffad7e)
  }
  for(const dir of [-1,1]) {
    const x=128+dir*90
    for(let i=0;i<8;i++) rock(p,r,x+r.int(-17,15),r.int(near+9,360),r.int(5,15),r.int(8,13),true)
    for(let i=0;i<5;i++) rushes(p,r,x+r.int(-13,16),r.int(y+29,362),r.int(17,33))
  }
}

function boards(p:Plate,r:Random,seed:number,age:Age,start:number) {
  // Boards follow the true grade, with sawn ends and a curved line of nails.
  let wood=0x7c3e41, remaining=0, plank=0
  for(let u=22; u<234; ++u) {
    const y=trailY(seed,age,start+u)
    if(!remaining) {
      remaining=r.int(13,18); plank=0
      wood=r.pick([0xa4503f,0xb05944,0xb76448,0xa26458,0x90454a])
    }
    const tone=tint(wood,r.next()*.13-.1+Math.cos(u*.038)*.13)
    p.rect(u,y-13,1,38,INK)
    p.rect(u,y-13,1,29,plank===0?0x27142a:tone)
    p.dot(u,y-12,r.chance(.44)?0xfda15c:0xd47d5a)
    p.rect(u,y-8,1,3,tint(tone,.1))
    p.rect(u,y+9,1,6,tint(tone,-.18))
    if(plank===1) p.rect(u,y-11,1,26,0xcd794f)
    if(plank===0 && u>128) p.line(u-1,y-10,u,y+14,0x422339)
    p.rect(u,y+16,1,6,plank===0?INK:0x492334)
    p.dot(u,y+16,plank===0?0x4b2437:0xe48143)
    for(let j=0;j<3;++j) {
      p.rect(u,y+r.int(-10,12),1,r.int(1,4),tint(tone,r.chance(.5)?.12:-.22))
    }
    if(plank===3||remaining===3) {
      p.dot(u,y-9,INK); p.dot(u,y+12,INK)
      p.dot(u+1,y+13,0xd68454)
    }
    --remaining; ++plank
  }
}
export function crossing(p:Plate,r:Random,seed:number,age:Age,start:number,isDock:boolean) {
  const y=trailY(seed,age,start+128)
  creek(p,r,y)
  for(const x of [36,82,172,216]) {
    p.rect(x,y+15,12,46,INK)
    p.rect(x+2,y+16,8,38,0x442339)
    p.rect(x+9,y+16,2,36,0x9f4d43)
    for(let j=0;j<7;j++) {
      p.row(x+r.int(1,6),y+r.int(21,54),r.int(1,4),0x663541)
    }
    p.row(x-4,y+54,21,0x693c64)
    p.row(x-8,y+56,15,0xb75864)
  }
  boards(p,r,seed,age,start)
  if(isDock) {
    for(const x of [35,215]) {
      p.rect(x,y-40,9,29,INK)
      p.rect(x+2,y-39,5,27,0x6f3633)
      p.row(x,y-40,8,0xf08a52)
      for(let i=0;i<4;i++) p.row(x-1,y-35+i*2,11,0xb77855)
      p.line(x+4,y-30,x+25,y-12,0x572839)
    }
    p.animate('bell',218,y-39,6,r.next()*6)
  } else {
    fence(p,r,26,y-12,194,r.chance(.31))
    if(r.chance(.4)) {
      p.rect(49,y-77,6,44,0x4c2839)
      p.rect(48,y-79,31,4,0x261428)
      p.row(48,y-79,31,0xb5734d)
      p.line(53,y-65,65,y-76,0x281729)
      lantern(p,73,y-77,6)
    }
  }
}
export function shoreGrasses(p:Plate,r:Random,seed:number,start:number) {
  const count = r.int(2,5)
  for(let i=0;i<count;++i) {
    const x=r.int(14,242), y=trailY(seed,2,x+start)+26
    rushes(p,r,x,y,r.int(16,31))
    for(let j=0;j<4;j++) tussock(p,r,x+r.int(-16,16),y+r.int(-5,4),r.int(4,19),r.chance(.48),true)
  }
}
