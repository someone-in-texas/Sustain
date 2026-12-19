import type { Room } from '../types'
import { ink } from '../station/paint'
import { drawRabbit } from '../station/upright'
import { Brush, plate, round, ease, clamp } from './pixels'

const seated = plate(37,37,-18,-34)
const flying = plate(56,45,-31,-37)
const face = plate(18,15,-9,-27)
const ear = plate(10,18,-7,-3)
const shadow='#a55842', apricot='#f39c57', cream='#ffd083'
const parabola = (u:number) => 4*u*(1-u)

/** The spring sends two pulses across the quilt, from push-off and landing.
 * Match the girl's gravity (61 px in half a .52 cycle) and let the cushion
 * absorb some energy as he works his way up onto it. */
export function pillowHop(s:Room) {
  const u=s.bounce
  const last=Math.max(0,s.bounces-(u>0?1:0))
  const cushion=ease((last-.5)/3.5)
  const energy=(1-.27*cushion)*[1,.64,.34,.54][s.age]
  const height=33*energy
  const launch=.35+.034*cushion
  const duration=.52*Math.sqrt(height/61)
  const first=clamp((u-launch)/duration)
  const echo=clamp((u-.805)/(.15*Math.sqrt(energy)))
  const up=parabola(first), back=parabola(echo)
  const count=last+(s.reduced?ease((u-.18)/.64):first*.83+echo*.17)
  const nest=clamp(count/9)
  const lift=s.reduced?3*up:height*up+5*energy*back
  // The first skid crosses smooth satin and clears the dismount. The next
  // eight are shorter once his paws have caught on the pillowcase.
  const x=round(302-14*clamp(count)-35*clamp((count-1)/8))
  const y=round(209-9*ease((nest-.1)/.3)-5*ease(nest*.82))
  // The push compresses the stuffing before it lifts. A quicker squash
  // follows the paws touching down, then a last little fold of the ear.
  const press=parabola(clamp((u-launch+.093)/.093))
  const land=parabola(clamp((u-launch-duration)/.069))
  const settle=parabola(clamp((u-.805-.15*Math.sqrt(energy))/.034))
  const squash=energy*(1.8*press+3*land+1.3*settle)
  const reach=energy*(up+.34*back)
  const flop=energy*(up*ease((first-.13)/.56)+.34*back)
  return {x,y,nest,lift:round(lift),squash,reach,flop}
}

function darn(p:Brush) {
  p.stamp(-8,-15,['..b.','baba','abbb','bab.'],{a:'#f0bbb0',b:'#367583'})
  p.h(-3,-9,5,'#9d5a5a')
}

/** Preserve the button eyes and thread nose from the very first frame.
 * Fill the cheek hidden under the near ear so it can swing clear. */
function cheek(b:Brush) {
  const c=b.c
  drawRabbit(c,0,0)
  const {e}=ink(c)
  c.globalCompositeOperation='destination-out'
  e(-8,-18,4,8,cream)
  c.globalCompositeOperation='destination-over'
  e(-1,-20,6,6,apricot)
  e(-1,-20,7,7,'#612439')
}

function looseEar(b:Brush) {
  const {e,l,p}=ink(b.c)
  e(-2,6,4,8,'#7b363c')
  e(-2,6,3,7,'#e98551')
  l(-1,0,-4,8,cream,2,2)
  l(-1,3,-3,10,'#bd5c4b')
  p(1,1,'#ffebad')
}

function inFlight(b:Brush,hop:ReturnType<typeof pillowHop>,patched:boolean) {
  const {e,l,p,r}=ink(b.c)
  const {reach,flop,squash}=hop
  // He leans back into the air. The near paw trails the far one, then
  // comes forward as the heavy feet fall below the lighter head.
  const lean=round(-4*reach+flop)
  const dip=round(squash)
  const hand=round(4*reach+2*flop)
  const heel=round(2*reach)
  const toe=round(3*flop)
  const far=4+lean+round(6*flop)
  const tip=-17+dip-round(4*flop)
  e(far,tip,4,7,'#642c33')
  e(far,tip,3,6,'#e49154')
  l(far+1,tip-4,far+1,tip+2,'#bd5c4b')
  e(3,-8,7,8,'#602934')
  e(3,-8,6,7,apricot)
  e(3,-9,4,5,cream)
  e(9+toe,-4-heel,4,5,'#793436')
  e(9+toe,-4-heel,3,4,apricot)
  e(10+toe,-5-heel,2,3,cream)
  e(-2-heel,-4+heel,5,5,'#683031')
  e(-2-heel,-4+heel,4,4,apricot)
  e(-3-heel,-5+heel,3,3,cream)
  l(2-heel,-5+heel,-heel,-3+heel,shadow)
  p(-4-heel,-7+heel,'#fff1b4')
  const left=-5-hand, elbow=-7-round(4*flop)
  const right=5+hand, wrist=-9-round(5*flop)
  l(-2,-12,left-1,elbow,shadow,3,3)
  l(-2,-12,left,elbow-1,apricot,2,2)
  l(3,-12,right,wrist,shadow,2)
  if(hand>1) {
    e(left,elbow,2,2,'#793436')
    e(left,elbow,2,1,apricot)
    p(left-1,elbow-1,cream)
    e(right,wrist,2,2,'#793436')
    e(right,wrist,2,1,apricot)
    p(right+1,wrist-1,cream)
    l(-1,-11,left,elbow,apricot,2,2)
    l(5,-11,right,wrist,apricot,2,1)
  }
  b.c.translate(lean,dip)
  b.c.drawImage(face(0,cheek),-9,-27)
  l(-5,-16,3,-13,'#a32931',2,2)
  r(-2,-13,2,3,'#d93932')
  b.c.save()
  b.c.translate(-6,-24)
  b.c.rotate(.19*reach+1.39*flop+.12*squash)
  b.c.drawImage(ear(0,looseEar),-7,-3)
  b.c.restore()
  if(patched) darn(b)
}

export function quiltRabbit(p:Brush,s:Room,wobble:(x:number)=>number) {
  const hop=pillowHop(s)
  const {x,nest,lift}=hop
  const y=hop.y+wobble(x)
  p.oval(x,y-2,12-round(lift*.16),2,`rgba(50,17,40,${.55-lift*.011})`)
  p.c.save()
  p.c.translate(x,y-lift)
  if(!s.reduced) p.c.rotate(-.17*nest)
  // Assemble the moving parts on the pixel grid before tipping the whole
  // toy into the pillow. Rotating individual paint strokes softens the seams.
  if(!s.reduced && (hop.squash>.08 || hop.reach>.01)) {
    const pose=flying(`${s.age}:${s.bounces}:${s.bounce}`,t=>inFlight(t,hop,s.age>1))
    p.c.drawImage(pose,-31,-37)
  } else p.c.drawImage(seated(s.age,t=>{
    drawRabbit(t.c,0,0)
    if(s.age>1) darn(t)
  }),-18,-34)
  p.c.restore()
}
