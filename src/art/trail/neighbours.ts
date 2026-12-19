/**
 * Small, quiet inhabitants. These marks are part of the bend rather than
 * encounters the player must collect. A long breath can outlast the walk.
 */
import type { Ctx, Walk } from '../types'
import type { Painting } from './compose'
import { INK, Plate, releaseImage, type Image } from './brush'
import { offsetOf, smooth, type Visit } from './route'

const chestnut=0x854136, ochre=0xc66d3f, cream=0xffcc82, velvet=0x452237
const shadow=0x291c33

function deer(p: Plate, x:number, y:number, lower:number, stag:boolean, lift:boolean) {
  const dark = stag ? 0x4c2833 : 0x622932
  const coat = stag ? 0x94523d : 0xb76743
  const rim = stag ? 0xb97951 : 0xe59657
  x -= 10
  // Far pair of legs.
  p.poly(velvet,x-16,y-30,x-9,y-24,x-14,y-13,x-15,y-2,x-18,y-2,x-17,y-13)
  p.poly(velvet,x+9,y-31,x+14,y-23,x+11,y-11,x+7,y-3,x+4,y-3,x+7,y-14)
  p.row(x-18,y-2,5,INK); p.row(x+4,y-3,6,INK)
  // A soft knee and the light inside the hock.
  p.poly(shadow,x-24,y-33,x-12,y-29,x-18,y-16,x-22,y-14,x-19,y-2,
    x-16,y+1,x-22,y+1,x-26,y-15,x-22,y-23)
  p.poly(chestnut,x-23,y-33,x-15,y-26,x-24,y-15,x-21,y-3,x-25,y-15,x-20,y-26)
  p.line(x-23,y-17,x-20,y-5,ochre)
  p.line(x-22,y-17,x-19,y-19,0xbb6850)
  p.row(x-23,y-15,2,0xe58457)
  p.line(x-15,y-14,x-16,y-5,0x96514b)
  p.line(x+9,y-16,x+6,y-6,0x794049)
  p.poly(shadow,x+11,y-29,x+20,y-29,x+17,y-17,x+16,y-3,x+20,y+1,x+13,y+1,x+12,y-17)
  p.poly(chestnut,x+12,y-31,x+19,y-28,x+16,y-16,x+15,y-3,x+13,y-19)
  p.line(x+17,y-21,x+16,y-4,rim)
  p.row(x+14,y-1,5,INK);p.row(x-22,y-1,5,INK)
  // Flank, shoulder and white underside of the tail.
  p.oval(x-2,y-32,23,9,shadow)
  p.oval(x-1,y-33,23,9,dark)
  p.oval(x-2,y-35,22,7,coat)
  p.oval(x-17,y-32,8,10,coat)
  p.oval(x+13,y-32,7,9,coat)
  p.oval(x-19,y-37,5,4,rim)
  p.poly(rim,x-22,y-41,x-10,y-41,x+11,y-39,x-1,y-37,x-14,y-38,x-17,y-33,x-20,y-34)
  p.loop(0xc57a54,x-20,y-39,x-16,y-40,x-12,y-38)
  p.loop(stag?0x79403d:0x9c4b3f,x-16,y-24,x-11,y-29,x-11,y-33)
  p.poly(stag?0x773740:0x9c4c39,x-12,y-28,x+3,y-30,x+7,y-34,x+11,y-24,x-5,y-25)
  p.loop(0xf6be79,x+8,y-23,x+4,y-24,x-5,y-24,x-13,y-26)
  p.row(x-2,y-25,6,0xde9766)
  p.line(x+9,y-26,x+12,y-31,0xbf7046)
  p.line(x+14,y-23,x+16,y-26,rim)
  p.line(x-21,y-38,x-19,y-36,0xe59e56)
  p.line(x-20,y-42,x-12,y-42,cream)
  p.line(x-10,y-41,x+12,y-40,rim)
  p.line(x+3,y-24,x-11,y-26,0xe3a46d)
  p.line(x-12,y-25,x-17,y-21,0xc48462)
  p.poly(shadow,x-23,y-39,x-28,y-37,x-28,y-29,x-24,y-33)
  p.line(x-25,y-36,x-27,y-(lift?33:30),cream)
  p.dot(x-28,y-(lift?32:29),0xffedb8)
  if (!stag) {
    for(let j=0;j<6;j++){
      p.dot(x-17+4*j,y-34+(j%2)*2,0xffce91)
      if(j%2===0)p.row(x-15+4*j,y-36,2,0xffbb74)
    }
  }
  // The poll follows a shallow arc from the withers. Let the head
  // nod a little later. The rack and the ears share the same pivot.
  const bow=Math.min(1,lower/28)
  const tilt=-1.09+1.89*bow
  const hx=x+13+Math.round(22*Math.cos(tilt))
  const hy=y-34+Math.round(22*Math.sin(tilt))
  const vx=Math.sin(tilt),vy=-Math.cos(tilt)
  p.poly(velvet,x+3,y-40,x+10,y-43,hx+vx*5,hy+vy*5,hx+4,hy+4,
    hx-5*vx,hy-5*vy,x+18,y-24,x+9,y-27)
  p.poly(stag?dark:coat,x+6,y-38,x+11,y-42,hx+vx*4,hy+vy*4,hx+3,hy+4,
    hx-4*vx,hy-4*vy,x+17,y-26,x+9,y-30)
  p.loop(rim,x+2,y-41,x+10,y-43,hx+vx*5,hy+vy*5)
  p.line(x+12,y-42,hx+vx*3,hy+vy*3,stag?0x96503d:0xe88953)
  const breast=x+18+Math.round(bow*3)
  p.line(breast-1,y-27,hx-4*vx,hy-4*vy,0xd88956)
  p.line(breast,y-26,hx-5*vx,hy-5*vy,0xffbe75)
  p.line(breast,y-26,breast-1,y-23,ochre)
  const angle=.81*smooth((bow-.03)/.97)
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const pts=(...points:number[])=>{
    for(let j=0;j<points.length;j+=2){
      const a=points[j],b=points[j+1]
      points[j]=hx+Math.round(cs*a-sn*b)
      points[j+1]=hy+Math.round(sn*a+cs*b)
    }
    return points
  }
  if(stag) {
    // The far side catches less sun. Watch the last two tips clear
    // each other as she comes up under the tree.
    for(const side of [-1,1]) {
      const s=side<0?-1.18:.91
      const gold=side<0?0xc7875c:0xffcc81
      p.loop(0x412336,...pts(s*2,-4,s*9,-13,s*10,-21,s*7,-24))
      p.loop(gold,...pts(s*3,-4,s*10,-13,s*11,-21,s*8,-24))
      p.loop(gold,...pts(s*7,-10,s*13,-14,s*14,-19))
      p.loop(gold,...pts(s*6,-9,s*5,-15))
      p.loop(gold,...pts(s*10,-16,s*6,-20))
      p.loop(cream,...pts(s*2,-4,s*5,-8))
    }
  }
  const twitch=lift?10:6
  p.poly(shadow,...pts(-3,-2,-12,-twitch,-11,2-twitch,-8,-1,-3,1))
  p.poly(ochre,...pts(-4,-1,-10,1-twitch,-3,-4))
  p.loop(cream,...pts(-4,-4,-11,-twitch))
  p.poly(shadow,...pts(0,-2,3,-11,5,-11,5,-6,2,0))
  p.loop(cream,...pts(2,-3,4,-10))
  p.oval(hx,hy,6,5,dark)
  p.oval(hx+1,hy-1,5,4,rim)
  p.poly(ochre,...pts(0,-3,5,-3,13,4,12,7,0,5))
  p.loop(cream,...pts(2,4,11,7,12,6))
  p.loop(0xffdd8b,...pts(2,-4,6,-2,11,3))
  p.loop(0x87413b,...pts(1,2,4,3,8,3))
  p.loop(INK,...pts(10,4,13,4,12,5,11,5))
  p.loop(INK,...pts(1,0,4,-1,3,0,2,0))
  p.loop(cream,...pts(3,-2,4,-2))
  p.row(hx-3,hy+1,2,0xd48046)
}

function cat(p: Plate,x:number,y:number,tail:number,dip:number,lift:number,blink:boolean,turn:number) {
  p.oval(x,y-2,17,2,0x2b1527)
  const rest=x
  x-=Math.round(turn*.65)
  p.oval(x-2,y-8,10,7,shadow)
  p.oval(x,y-9,10,6,INK)
  p.oval(x-5,y-11,6,5,0x43243b)
  p.oval(x-6,y-12,5,3,0x683646)
  p.loop(0xdf7e4a,x-11,y-12,x-8,y-15,x-4,y-16,x+1,y-15)
  p.row(x-8,y-15,4,0xffbf67)
  p.line(x-5,y-16,x-1,y-16,0xffdb86)
  p.row(x-8,y-14,6,0xb3563d)
  p.line(x-7,y-13,x-4,y-11,0x814043)
  p.line(x-4,y-14,x-2,y-13,0x8d4649)
  p.row(x-6,y-6,4,0x643142)
  const chest=y-11-Math.round(lift*.23)
  p.oval(x+5,chest,6,8,shadow)
  p.oval(x+5,chest-1,5,7,INK)
  p.oval(x+7,chest+1,3,4,0xe5a060)
  p.oval(x+8,chest,2,3,0xffdc94)
  p.line(x+6,chest-1,x+6,chest-5,0xffb06b)
  p.line(x+9,chest+2,x+9,chest+4,0xffcc82)
  p.rect(x+8,y-7,2,6,shadow)
  p.line(x+9,y-8,x+9,y-4,0xa55545)
  p.row(x+9,y-2,3,cream);p.row(x,y-2,4,0xb46d50)
  // First fold the wrist, then straighten the foreleg. The weight is
  // on the darker paw, which doesn't leave the boards.
  const f=lift/16
  const px=x+5+Math.round(15*f),py=y-2-lift
  const elbow=x+5+Math.round(6*f),mid=chest+5-Math.round(4*f)
  for(let h=0;h<3;h++) {
    p.loop(INK,x+4+h,chest+1,elbow+h,mid,px+h,py)
    p.line(elbow+h,mid+1,px+h,py+1,INK)
  }
  if(f>.25) {
    p.line(elbow+1,mid-1,px+1,py-1,0xd98351)
    p.line(elbow,mid+1,px,py+2,INK)
    p.line(elbow,mid,px,py+1,0x3d223a)
    p.row(px-3,py,5,0xf9bc72)
  }
  p.row(px,py,4,cream);p.row(px,py+1,3,0xe49a61)
  p.dot(px+2,py,0xffefbc)
  const u=x+6+Math.round(f*2-turn*.35), v=chest-9+dip
  p.oval(u,v,6,5,INK)
  p.poly(INK,u-6,v,u-5,v-8,u-1,v-4,u+2,v-3,u+5,v-8,u+6,v+1)
  p.poly(0x4d293a,u-5,v-7,u-2,v-4,u+1,v-3,u-3,v+1,u-5,v)
  p.loop(0xf49a56,u-6,v-1,u-5,v-8,u-2,v-5,u+2,v-5,u+5,v-8,u+6,v-2)
  p.dot(u-5,v-8,0xffeda1)
  p.row(u-2,v-5,4,0xffd47d)
  p.row(u-4,v-4,2,0xba5747)
  p.line(u-4,v-6,u-3,v-4,0xb15d51)
  p.line(u-3,v+2,u+1,v+4,0x713a43)
  p.row(u+2,v+2,5,cream)
  p.row(u+2,v+3,3,0xffd87e)
  if(!blink){
    p.row(u+2,v-1,2,0xffe595)
    p.dot(u+3,v-2,0xfffed8)
  }
  else p.row(u+2,v,2,0xb46945)
  p.dot(u+6,v+1,0xda895b)
  p.row(u-3,v+4,8,0xe53326)
  p.row(u+2,v+4,3,0xff7031)
  p.dot(u+4,v+5,0xffc228)
  p.dot(u+4,v+6,0xffe492)
  if(turn>=3){
    p.row(u-3,v-1,2,blink?0xb85138:cream)
    p.row(u+3,v+1,4,INK)
    p.row(u+3,v+2,4,INK)
    p.row(u+2,v+3,3,INK)
    const nose=u+6-turn
    p.dot(nose,v+1,0xf67e5a)
    p.row(nose-2,v+2,4,cream)
  }
  // Let the tail come round her feet while she changes sides.
  for(let i=0;i<4;i++) {
    const ty = y-4-i
    const bend=rest-19-Math.round(tail*.27)+2*turn
    const end=bend-5+Math.round(tail*.52)+3*turn
    const tip=ty-2-tail+Math.round((4+tail)*turn/6)
    p.loop(INK,x-8,ty,bend,ty+1,bend-3,ty-(tail>>2)+turn,end,tip)
    if(i===3) {
      p.loop(0xb55a46,x-9,ty,bend,ty+1,bend-3,ty-(tail>>2)+turn,end,tip)
      p.row(end-1,tip,3,cream)
      p.row(end,tip+1,2,0xe67e53)
    }
  }
}

function rabbit(p:Plate,x:number,y:number,pose:number,ears:number) {
  const v=y-15+pose
  p.oval(x,y-1,14,2,shadow)
  p.oval(x-2,y-7,10,7,0x5d3442)
  p.oval(x-4,y-9,7,6,0xb26c58)
  p.line(x-8,y-13,x-1,y-14,0xffab63)
  p.oval(x+3,v+5,4,5,0x814746)
  p.oval(x+5,v,5,5,0xb6735f)
  p.oval(x+8,v+2,3,2,0xffcb8a)
  p.dot(x+10,v+1,INK)
  p.dot(x+7,v,INK);p.dot(x+8,v-1,cream)
  p.oval(x-12,y-7,3,3,0xf0bb85)
  p.row(x-5,y-2,9,0xbd7757);p.row(x+5,y-2,4,cream)
  p.poly(0x774343,x+2,v,x-3-ears,v-10,x-1-ears,v-12,x+6,v)
  p.poly(0xaf6251,x+4,v-1,x+5-ears,v-14,x+8-ears,v-12,x+7,v-5)
  p.line(x+5,v-4,x+6-ears,v-13,cream)
  p.line(x+2,v-2,x-3-ears,v-10,0xf39663)
}

function perch(p:Plate,x:number,y:number,pose:number,visitor:Visit) {
  p.rect(x-5,y-32,11,33,shadow)
  p.rect(x-2,y-31,5,32,0x664049)
  p.rect(x+3,y-30,1,31,0xb16b50)
  p.row(x-5,y-32,11,0xf6af74)
  p.row(x-4,y-30,7,0x3f253e)
  p.row(x-2,y-25,2,0x251526)
  p.line(x+1,y-19,x-1,y-5,0x4b2739)
  p.oval(x,y-1,10,2,shadow)
  if(visitor==='owl') {
    p.oval(x,y-43,8,12,shadow)
    p.oval(x+1,y-43,6,10,0x865951)
    p.oval(x,y-50,8,7,0x6e4746)
    p.poly(shadow,x-7,y-51,x-8,y-59,x,y-54,x+7,y-59,x+7,y-51)
    for(const k of [-3,3]){
      p.oval(x+k,y-50,3,3,0xd89d71)
      p.oval(x+k,y-50,2,2,INK)
      if(pose!==2) p.dot(x+k+1,y-51,0xffc632)
    }
    p.row(x-1,y-48,3,ochre);p.dot(x,y-47,cream)
    p.row(x-4,y-33,3,ochre);p.row(x+2,y-33,3,ochre)
  } else {
    const jay=visitor==='jay', color=jay?0x5860a3:0x327599
    const v=y-42+(pose===1 ? 2:0)
    p.line(x-2,y-36,x-3,y-32,INK)
    p.line(x+1,y-36,x+2,y-32,INK)
    p.oval(x,y-40,6,5,INK)
    p.oval(x,y-41,6,4,color)
    p.oval(x+3,y-40,3,3,jay?0xa4a0cc:0xf38233)
    p.poly(color,x-4,y-43,x-13,y-33,x-10,y-33,x+1,y-40)
    p.oval(x+4,v-3,4,4,color)
    p.row(x+4,v-4,3,INK)
    p.dot(x+6,v-5,cream)
    p.line(x+7,v-3,x+(jay?11:15),v-2,INK)
    p.row(x-4,y-42,5,0x988cbe)
    if(jay) p.poly(color,x+3,v-3,x-2,v-10,x+5,v-6)
    p.line(x-7,y-38,x-2,y-41,0x382643)
  }
}

// Keep a single exposure per species. Reuse the backing surface when
// an ear or a paw moves and leave it alone between the actual changes.
const cache = new Map<Visit,{pose:number,aux:number,lift:number,blink:boolean,turn:number,image:Image}>()
function sprite(v:Visit,pose:number,aux:number,lift:number,blink:boolean,turn=0) {
  const frame=cache.get(v)
  if(frame){
    if(frame.pose===pose&&frame.aux===aux&&frame.lift===lift&&frame.blink===blink&&frame.turn===turn)return frame.image
    releaseImage(frame.image)
  }
  const p=new Plate(122,89)
  if(v==='deer'||v==='elk')deer(p,59,85,pose,v==='elk',blink)
  else if(v==='rabbit')rabbit(p,59,85,pose,aux)
  else if(v==='cat')cat(p,59,85,pose,aux,lift,blink,turn)
  else perch(p,59,85,pose,v)
  const image=p.expose()
  cache.set(v,{pose,aux,lift,blink,turn,image})
  return image
}

export function neighbour(c:Ctx, s:Walk, tile:Painting, offset:number) {
  const visitor=tile.scene?.visitor
  if(!visitor||!tile.scene) return
  const seed=tile.scene.seed
  const x=offset+offsetOf(tile.scene)
  if(x < -44 || x > 688) return
  const y=tile.perch+1
  const t=s.t+(seed%60)
  const a=c.globalAlpha
  if(visitor==='trout') {
    const d=(t/15)%1
    if(d>.36) return
    const u=Math.round(x+d*100),v=Math.round(y+57-Math.sin(d*3.14/.36)*3)
    c.globalAlpha=a*Math.sin(d/.36*Math.PI)*.8
    c.fillStyle='#1c193a'
    c.fillRect(u,v,14,2)
    c.fillStyle='#d88378'
    c.fillRect(u+1,v,10,1)
    c.fillStyle='#ffc995'
    c.fillRect(u+2,v-1,4,1)
    c.fillRect(u-3,v-2,3,1)
    c.fillStyle='#9b7095'
    c.fillRect(u-18,v+1,15,1);c.fillRect(u-14,v+3,12,1)
    c.globalAlpha=a
    return
  }
  const world=tile.start+offsetOf(tile.scene)
  const here=s.glance?.x===world?s.glance:undefined
  const dx=(s.walker??world+212)-world
  const attention=smooth((174-Math.abs(dx))/115)
  const since=here?.time??-20
  let pose=0,aux=0,lift=0,blink=false
  if(!s.reduced) {
    const phase=t%11
    if(visitor==='deer'||visitor==='elk') {
      // Ears first. An animal that has heard her footsteps can
      // gradually go back to grazing if she stays still.
      const alert=attention*(1-smooth((since-3.2)/2.15))
      const graze=smooth((phase-.2)/1.61)*(1-smooth((phase-5.5)/1.24))
      pose=Math.round((27+1.2*Math.sin(t*5))*graze*(1-alert))
      blink=alert>.44||phase>8&&phase<8.4
    }
    else if(visitor==='cat'){
      const flick=Math.sin(t*1.75)*.33+.46*Math.sin(t*.56)+.21*Math.cos(t*2.7)
      pose=Math.round(1+4*(1+flick)+4*(here?.paw??0))
      aux=Math.round((1-attention)*(1.5+1.5*Math.sin(t*1.4))-2.5*attention)
      blink=since>.74&&since<1.09||since>4.58&&since<4.95||(!here||since>6)&&t%8.2<.22
    }
    else if(visitor==='rabbit'){
      const graze=smooth(phase/1.13)*(1-smooth((phase-3.2)/.76))
      const tall=smooth((since-.4)/.55)*(1-smooth((since-4.55)/1.79))
      pose=Math.round(graze*5*(1-attention)-tall*4)
      aux=Math.round(5*smooth((phase-4)/.29)*(1-smooth((phase-4.48)/.41))-2*tall)
    }
    else if(visitor==='owl') pose=phase<.5?2:0
    else pose=phase>2&&phase<2.34||since>.56&&since<.93?1:0
  }
  if(visitor==='cat')lift=Math.round(16*(here?.paw??0))
  const reverse=(visitor==='cat'||visitor==='rabbit')&&dx<0
  const turn=visitor==='cat'?Math.round(6*smooth((33-Math.abs(dx))/23)):0
  paint(c,x,y,s.night,reverse,sprite(visitor,pose,aux,lift,blink,turn))
}

export function porchCat(c:Ctx,x:number,y:number,reverse:boolean,paw:number,blink:boolean) {
  paint(c,Math.round(x),Math.round(y),.03,reverse,sprite('cat',7,-2,Math.round(paw*16),blink))
}

function paint(c:Ctx,x:number,y:number,night:number,reverse:boolean,{sheet,top,height}:Image){
  if(reverse){c.save();c.translate(x*2+1,0);c.scale(-1,1)}
  const u=x-59,v=y-85+top
  c.drawImage(sheet,0,0,122,height,u,v,122,height)
  if(night>0) {
    const a=c.globalAlpha
    c.globalAlpha=a*night*.78
    c.drawImage(sheet,0,height,122,height,u,v,122,height)
    c.globalAlpha=a
  }
  if(reverse)c.restore()
}
