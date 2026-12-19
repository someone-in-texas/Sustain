import type { Paint } from './paint'
import type { Arm } from './rig'
import { cross, mix, ramp, type Ink, type Point } from './raster'

import { pickUp, setDown, sipStart, sipEnd, tabTime, tasteTime } from '../../game/drink'

// The peach can in depot.ts, upright in the left-facing child's space.
// Map destination pixels back to the label so turning it never tears
// holes through the little band of sunlight or the aluminium rim.
const label = ['056650','955551','122232','124432','124432',
               '122232','122238','122232','172232','011110']
const paint = ['','#712730','#da592b','#ffd565','#fece80','#ffd686',
               '#7c4540','#f79835','#fffbb2','#d5894c']
const colors = paint.map(c=>{
  if(!c)return 0
  const v=parseInt(c.slice(1),16)
  return (0xff000000|(v&255)<<16|(v&65280)|v>>>16)>>>0
})

export function onLedge(dot:(x:number,y:number,color:string)=>void) {
  for(let j=0;j<10;j++)for(let i=0;i<6;i++) {
    const color=paint[+label[j][i]]
    if(color)dot(78-i,244+j,color)
  }
}

function labelAt(b:Ink,x:number,y:number,angle:number) {
  const c=Math.cos(angle), s=Math.sin(angle)
  for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++) {
    const u=Math.round(i*c+j*s)+2, v=Math.round(j*c-i*s)+4
    if(u<0||u>5||v<0||v>9)continue
    const swatch=+label[v][u]
    if(swatch)b.dot(colors[swatch],x+i,y+j)
  }
}

export function tasting(t:number,child:boolean,reduced:boolean) {
  const down=ramp(1.24,1.62,t)*ramp(2.12,1.67,t)
  const back=ramp(3.86,4.3,t)*ramp(sipEnd,4.37,t)
  const lip=ramp(2.68,3.05,t)*ramp(3.89,3.56,t)
  const tip=ramp(3.01,3.29,t)*ramp(3.74,3.46,t)
  const swallow=reduced?0:ramp(3.29,tasteTime,t)*ramp(3.47,tasteTime,t)
  const fizz=reduced?0:ramp(tabTime,2.55,t)*ramp(2.77,2.55,t)
  const helping=ramp(1.72,2.19,t)*ramp(3.12,2.62,t)
  const attention=ramp(sipStart,1.45,t)*ramp(sipEnd,4.48,t)
  const dip=child ? down+back : 0
  const lean=child ? dip*19+helping*2-lip*1.3 :
    attention*2.3+helping*5.2+down*1.5
  const bend=child ? dip*10.5-lip*1.1+swallow : helping*4.25+down*1.25
  const glance=ramp(3.59,3.77,t)*ramp(4.15,3.83,t)
  const angle=child ? .45+dip*.19-fizz*.29-lip*.55-tip*.27+swallow*.07-glance*.52 :
    .44+.14*down+.09*back-.15*lip
  return {t,child,reduced,dip,lean,bend,angle,attention,lip,tip,helping,
    smile:t>(child?3.56:3.22)&&t<4.2,shut:child&&(t>3.12&&t<3.62||fizz>.68)}
}

/** Work from the lip pixel, after the head's two integer roundings. */
export function share(m:ReturnType<typeof tasting>,neck:Point,tilt:number) {
  const {t,lip,tip}=m
  const up=ramp(pickUp,2.12,t), back=ramp(3.86,setDown,t)
  const angle=-Math.PI*.5*(1-ramp(1.7,2.09,t))-.69*lip-.49*tip
  const c=Math.cos(tilt), s=Math.sin(tilt)
  const mouth:Point=[Math.round(neck[0])+Math.round(12*c+7*s),
    Math.round(neck[1])+Math.round(12*s-7*c)]
  const drink:Point=[mouth[0]+Math.round(Math.cos(angle)-4*Math.sin(angle)),
    mouth[1]+Math.round(Math.sin(angle)+4*Math.cos(angle))]
  // At the shared pose the 56-pixel span is split 30/26. Neither
  // participant needs to guess the other one's exact position.
  const center:Point=[26+8*(1-up+back)-Math.sin(Math.PI*(up+back))*2,
    mix(mix(-27,-66,up),-30,back)]
  const can=cross(center,drink,lip)
  const held=m.child && t>=pickUp && t<setDown
  const tab=ramp(2.35,tabTime,t)*ramp(2.61,2.5,t)
  return {...m,can,held,angle,mouth,tab}
}
type Share=ReturnType<typeof share>

export function sipHand(m:Share,near:boolean,start:Point,length:number):Pick<Arm,'wrist'|'tip'|'fingers'> {
  const {t,child,dip,lip,tip,helping,angle,tab,can:[x,y]}=m
  const a=near?.06:-.06
  const rest:Point=[start[0]+Math.sin(a)*length,start[1]+Math.cos(a)*length]
  const idle:Point=[rest[0]+1+Math.sin(.05)*6,rest[1]+Math.cos(.05)*6]
  if(!child) {
    // She holds her palm under the cold metal. The small hand gets
    // the satisfaction of opening the tab for itself.
    const amount=near?helping:0
    const wrist=cross(rest,[22,-62],amount)
    const end=cross(idle,[30,-60],amount)
    const curve=Math.sin(Math.PI*amount)
    wrist[0]-=curve*3
    end[0]-=curve*4
    end[1]+=curve
    return {wrist,tip:end,fingers:amount>.47?'palm':'relax'}
  }
  if(near) {
    const grasp=ramp(1.31,pickUp,t)*ramp(4.68,4.36,t)
    const down=-Math.sin(angle)*(1-lip)
    const wrist=cross(rest,[x-7+down,y+3+lip*2-down*7],grasp)
    wrist[0]+=Math.sin(Math.PI*grasp)*3
    wrist[1]-=Math.sin(Math.PI*grasp)*3
    const end=cross(idle,[x-1,y+2-down*2],grasp)
    return {wrist,tip:end,fingers:grasp>.93?'can':'relax'}
  }
  // Far hand on the knee, then the tab. The fingers release the tab
  // before cupping the base while the nearer hand tilts the can.
  const reach=ramp(1.81,2.31,t)*ramp(3.96,3.72,t)
  const under=ramp(2.5,2.84,t)
  const grip:Point=[x+1+tip*2,y+4-tip*4]
  const end=cross([x+1,y-4-tab*3],grip,under)
  const back=cross(rest,[12,-25],dip**2.5)
  const wrist=cross(back,[end[0]-6,end[1]+2+tip*3],reach)
  return {wrist,tip:cross(cross(idle,[17,-21],dip**2.5),end,reach),
    fingers:reach>.72&&under<.37?'index':'relax'}
}

export function sipFingers(b:Ink,p:Paint,arm:Arm,m:Share) {
  const {face:s,ink:k}=p
  const [u,v]=arm.tip,[x,y]=arm.wrist
  if(arm.fingers==='palm') {
    b.fill(k[0],x-2,y-2,x+3,y-3,u+3,v-1,u+3,v+1,u-1,v+3,x-2,y+2)
    b.fill(s[3],x-1,y-1,x+3,y-2,u-3,v-1,u+2,v,u-1,v+2,x-1,y+1)
    b.band(s[3],[x-2,y-3],[x+1,y],1.4,1.8)
    b.line(s[5],x-1,y-2,u-4,v,u+2,v)
    b.line(s[1],u-2,v+2,u+1,v+1)
    b.dot(s[6],u+1,v)
    return
  }
  const [cx,cy]=m.can
  if(m.held) {
    if(cy<-32) {
      b.at(cx,cy,m.angle)
      b.fill(k[0],-3,-4,-1,-5,2,-5,4,-4,4,5,2,6,-1,6,-3,5)
      b.at()
    }
    labelAt(b,cx,cy,m.angle)
    if(m.tab>0) {
      b.line(p.brass[5],cx,cy-4,cx+1,cy-4-3*m.tab)
      b.dot(p.brass[6],cx+1,cy-4-3*m.tab)
    }
    if(!m.reduced && m.t>tabTime && m.t<2.74) {
      const dt=(m.t-tabTime)/.27
      b.dot(p.brass[6],cx+3+dt*3,cy-6-7*dt)
      if(dt<.63)b.dot(p.brass[5],cx+1-dt*3,cy-6-3*dt)
    }
  }
  const grip:Point=[u-2,v+2*m.lip]
  b.band(k[0],arm.wrist,grip,3.2,2.6)
  b.band(s[3],arm.wrist,grip,2.2,1.6)
  b.line(s[5],x-1,y-1,grip[0],grip[1]-1)
  // Let the gold stripe show above and below the curled fingers.
  b.at(cx,cy,m.angle)
  b.line(k[0],-3,0,-1,1,1,1,1,3,-2,4,-3,3)
  b.line(s[3],-3,0,-2,1,0,1)
  b.line(s[4],-3,1,-2,2,0,2)
  b.line(s[2],-3,2,-2,3,0,3)
  b.dot(s[6],0,1,-1,2)
  b.at()
}
