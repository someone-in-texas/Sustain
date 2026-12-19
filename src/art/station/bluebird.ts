import type { Ctx } from '../types'
import { ink, round } from './paint'
import type { Brush } from './paint'

const dark='#211531', blue='#35568f', wing='#284378', sky='#4b90c2', teal='#68c5cf', rim='#ffcd82'
const cap=(v:number)=>Math.max(0,Math.min(1,v))
const ease=(v:number)=>cap(v)*cap(v)*(3-2*cap(v))

// Look back over one shoulder, feel along the top slat, change footing.
function settled(b:Brush,t:number,feet:number,turn:boolean,hop:number,tuck:number,reduced:boolean) {
  const {r,p,l,path,poly}=b
  const dip=reduced?0:Math.sin(cap((t-1.4)/.45)*Math.PI)+Math.sin(cap((t-5.8)/.32)*Math.PI)
  const shift=round(tuck*2+dip-hop-(!reduced&&t%3.9>3.56?1:0))
  const tail=round(3*dip+(reduced?0:2*Math.sin(t*6)*Math.exp(-((t%4.2)*2))))
  // Feet are pinned to the rail as the breast rises.
  for(const i of [-2,1]){
    l(i,shift+1,i+1,feet-1-round(hop*2),dark)
    r(i,feet-1-round(hop*2),3,1,'#372039')
    p(i+2,feet-1-round(hop*2),rim)
  }
  poly([-5,shift-2,-16,shift+4+tail,-15,shift+6+tail,-6,shift+4,0,shift],dark)
  l(-14,shift+5+tail,-4,shift,blue)
  l(-13,shift+3+tail,-5,shift-2,teal)
  const y=shift
  poly([-8,y-1,-4,y-5,2,y-6,6,y-3,5,y+3,2,y+5,-3,y+4,-7,y+1],dark)
  poly([-6,y-2,-2,y-5,3,y-5,5,y-3,4,y+2,2,y+4,-1,y+4,-6,y],blue)
  r(1,y-1,4,4,'#ce7054')
  r(3,y-2,2,3,'#ffae63')
  r(0,y+3,4,1,'#ffc985')
  r(-1,y+2,3,1,'#aa634e')
  poly([-8,y+2,-5,y-3,-1,y-4,1,y-1,-1,y+2,-5,y+3],wing)
  path([-9,y+1,-4,y-4,-1,y-4],sky)
  path([-5,y-4,-2,y-5,1,y-4],teal)
  l(-7,y+1,-3,y-1,sky)
  l(-6,y+2,-3,y+1,dark)
  let x=turn?0:3
  const s=turn?-1:1
  x+=round(3*dip)
  const h=shift-5+round(dip*5)
  r(x-4,h-2,8,6,dark)
  r(x-2,h-4,5,2,dark)
  r(x-3,h-2,6,5,blue)
  r(x-2,h-3,5,2,sky)
  r(x-2,h-4,4,1,teal)
  r(x-1,h-4,2,1,rim)
  l(x+3*s,h+1,x+7*s,h+1+round(3*dip),dark)
  const call=(t-.77)*.91
  const sing=!reduced&&((call>=0&&call<.12)||(call>.15&&call<.22)||(call>.24&&call<.38)||(call>.5&&call<.6))
  l(x+3*s,h+2,x+5*s,h+2+round(dip)+(sing?2:0),dark)
  if(sing)p(x+4*s,h+2,'#ffd590')
  r(x-1,h,4,2,wing)
  r(x+2*s-1,h-1,2,2,dark)
  if(reduced||t%3.11<3.02)p(x+2*s,h-1,'#fff8dc')
  r(x+1,h+3,2,1,'#ffb361')
}

// Eight wing positions. Primaries follow the wrist through the upstroke
// and fan at the turn. The body never scales or rotates the perched sprite.
function flight(b:Brush,t:number,landing:number,rising:boolean) {
  const {r,p,l,path,poly}=b
  const j=Math.floor(t*47)%8
  // Brake with a raised wrist, then fold both wings above the wood.
  const brake=ease((landing-.69)/.24),fold=ease((landing-.91)/.09)
  const tip=round([-16,-14,-9,3,12,8,-1,-12][j]*(1-brake)+brake*(-13+14*fold))
  const wrist=round([-9,-8,-7,-2,6,5,-2,-7][j]*(1-brake)+brake*(-7+4*fold))
  const x=round([-6,-9,-14,-14,-7,-6,-8,-8][j]*(1-brake)+brake*(-6-6*fold))
  const lift=rising?-2:round(-2*landing)
  // Far wing.
  poly([-4,0,2,wrist-2,x+10,tip-1,x+6,tip+2,-1,3],dark)
  l(1,wrist-1,x+10,tip-1,teal)
  const ty=rising?6:round(4*landing)
  poly([-17,ty-1,-4,-1,1,3,-17,ty+2],dark)
  l(-16,ty,-7,0,blue)
  l(-9,0,-2,-3,sky)
  poly([-10,0,-2,-4,5,-3+lift,8,lift,4,4,0,5,-7,3],dark)
  r(-6,-1,11,4,blue)
  r(-2,2,7,2,'#b75d4b')
  r(2,lift,5,3,'#e6884e')
  r(1,3,3,1,'#ffbe73')
  const h=lift-3
  r(3,h-2,7,6,dark)
  r(4,h-3,5,2,dark)
  r(3,h-1,7,4,blue)
  r(4,h-2,5,2,sky)
  r(5,h-3,4,1,teal)
  r(4,h-3,2,1,rim)
  r(7,h,2,2,dark)
  p(8,h,'#fffcda')
  r(10,h+2,4,1,dark)
  r(10,h+1,2,1,dark)
  // Spread primaries, including a hairline of sun on the outermost one.
  poly([0,-1,-1,wrist,x,tip,x-3,tip+1,x-1,wrist+3,-5,3],dark)
  poly([-2,-2,-2,wrist,x,tip+1,x+2,wrist+1,-6,1],wing)
  path([0,-2,-1,wrist,x,tip],sky)
  l(-2,wrist,x,tip,teal)
  l(-3,wrist+2,x-2,tip+3,blue)
  l(-4,wrist+3,x-2,tip+6,blue)
  p(x,tip,rim)
  if(landing>.5){
    l(2,4,5,7,dark)
    r(4,7,4,1,dark)
    p(7,7,rim)
  }
}

export function drawBluebird(c:Ctx,elapsed:number,away:number,reduced:boolean) {
  if(!Number.isFinite(elapsed)||elapsed<.32||away>=2.3||elapsed>23)return
  const b=ink(c)
  const t=elapsed-.32
  const perch=t-1.97
  const lift=Math.min(t-Math.max(0,away),19)
  const sinceLift=t-lift
  let x=492,y=207
  let hop=0
  const jump=(start:number,len:number,distance:number)=>{
    const u=cap((Math.min(t,lift)-1.97-start)/len)
    x+=round(distance*u)
    hop+=Math.sin(u*Math.PI)
  }
  jump(2.49,.24,11)
  jump(2.95,.21,9)
  jump(8.06,.25,12)
  c.save()
  if(reduced){
    c.globalAlpha*=ease(t/.23)*(1-ease(sinceLift/.32))
    c.translate(492,207)
    settled(b,0,7,false,0,0,true)
  }else if(perch<0 || sinceLift>0) {
    const takeoff=sinceLift>0
    const u=takeoff?cap(sinceLift/2.3):cap(t/1.97)
    const v=takeoff?u:t
    // The glide settles into braking beats near the edge of the slat.
    const beat=Math.sin(v*(takeoff?82:36))
    if(!takeoff){
      x=round(277+210*u+29*u*(1-u)+5*u)
      y=round(121+86*u+Math.sin(u*Math.PI)*18-Math.sin(u*Math.PI*3)*12+beat*2*ease((1-u)*8))
    }else{
      x+=round(u*(176+224*u))
      y=round(207-142*Math.sin(u*2.1)+14*Math.sin(5*Math.PI*u)+beat*2.4)
    }
    if(takeoff&&u>.6)c.globalAlpha*=1-ease((u-.6)/.36)
    c.translate(x,y)
    flight(b,v*(takeoff?2.3:1),takeoff?0:ease((u-.81)/.19),takeoff||u<.18)
  }else {
    const shift=round(6*hop)
    c.globalAlpha*=1-hop*.54
    b.r(x-6,214,12,1,'#2a1525bb')
    c.globalAlpha=1
    c.translate(x,y-shift)
    const tuck=(1-ease(perch/.18))+ease((perch-2.36)/.11)*(1-ease((perch-2.47)/.1))
    const turn=perch>.65&&perch<2.2||perch>3.85&&perch<5.03||perch>10.6&&perch<14
    settled(b,perch,7,turn,hop,tuck,false)
  }
  c.restore()
}
