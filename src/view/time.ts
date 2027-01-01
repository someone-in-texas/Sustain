import type { Ctx, Light } from '../art/types'
import type { Beyond, Trace } from '../game/memory'
import { attention, clamp, Stage, smooth, type Moment, type Point } from './time/model'
import { horizon, platform, guide } from './time/hall'
import { section as figure, years } from './time/figures'
import { layer } from './time/paint'
import { inscriptions, inspect } from './time/traces'
import { causeway, reflection, streamers } from './time/path'
import { outlook, firs, foothill, lamp, type Outlook } from './time/basin'
import { drawSpace } from './time/space'
import { bystanders, origins, voices, type Origins } from './time/voices'
import { ListeningMap } from './time/touch'
import type { Cadence, Pass } from './time/cadence'

const stage = new Stage()
const platformView = new Stage()
let room: Ctx | undefined
let exposure: Ctx | undefined
let skies: Ctx | undefined
let slope: Ctx | undefined

let edge: Ctx | undefined, base: Ctx | undefined
let section=''
function edges(){
  if(edge)return edge.canvas
  const b=edge=layer(896,1)
  const g=b.createLinearGradient(1,0,895,0)
  g.addColorStop(0,'#000')
  g.addColorStop(.12,'#0000')
  g.addColorStop(.88,'#0000')
  g.addColorStop(1,'#000')
  b.fillStyle=g
  b.fillRect(0,0,896,1)
  return b.canvas
}
function ground(p:Stage) {
  const key=p.angle+'/'+p.rise
  if(base&&key===section)return base.canvas
  const c=base??=layer(896,360)
  section=key
  c.clearRect(0,0,896,360)
  const g=c.createLinearGradient(448,p.plane(320,299),448-51*p.rise,p.plane(320,350))
  g.addColorStop(0,'#0000')
  g.addColorStop(1,'#000')
  c.fillStyle=g
  c.fillRect(0,0,896,360)
  return c.canvas
}

const localHands=new ListeningMap()
let backdrop:Ctx|undefined
// On a slower machine paint the timber and tree on the sky frame.
// The following frame places people on those boards. The camera sees
// only the complete scene. The posts and keyboard never move separately.
function preparePlatform(s:Moment,p:Stage) {
  const b=backdrop??=layer(896,360)
  b.clearRect(0,0,896,360)
  b.save()
  b.translate(128,0)
  platform(b,s,p)
  b.restore()
}

// Tie each light to the object that made it, including the outgoing
// light when a different gesture takes over the same patch of sky.
function origin(p:Stage,m:Trace,finger:Point){
  if(m.kind==='focus')return p.local(m.age,215,126)
  if(m.kind==='walk')return p.local(m.age,157,277)
  if(m.kind==='bounce'&&m.age===0)return p.local(m.age,132,256)
  return finger
}
let lastSites:Origins|undefined
function interior(b:Ctx,s:Moment,p:Stage,contacts?:ListeningMap,l?:Outlook,prepared?:Ctx){
  let sites=origins(s,p)
  b.clearRect(0,0,896,360)
  b.save()
  b.translate(128,0)
  if(prepared)b.drawImage(prepared.canvas,-128,0)
  else platform(b,s,p)
  const figures=years(b,s,p)
  if(contacts && figures)for(const f of figures){
    if(f.show>.54)contacts.body(f.age,f.center,f.hem,f.finger)
  }
  if (l) {
    const primary=s.voice<4 ? s.voice : s.voice-3
    const who=figures?.find(f=>f.age===primary)?.wrist ?? sites[0]
    sites=bystanders(b,s,p,who,contacts)
  } else if(s.selected) {
    const m=s.selected
    const subject=figures?.find(f=>f.age===m.age)
    if(subject)sites[0]=origin(p,m,subject.finger)
  }
  inscriptions(b,s,p)
  if (Math.abs(p.pan)>30 || l) {
    b.save()
    b.globalCompositeOperation='destination-out'
    if(!l){
      const mask=b.createLinearGradient(-127-p.pan,0,767-p.pan,0)
      mask.addColorStop(0,'#000')
      mask.addColorStop(.12,'#0000')
      mask.addColorStop(.88,'#0000')
      mask.addColorStop(1,'#000')
      b.fillStyle=mask
      b.fillRect(-128,0,896,360)
    }else{
      // At the last turn the set is fixed. Move the camera around it,
      // reusing the side feather and the same sloping line of gravel.
      b.drawImage(edges(),-128,0,896,360)
      const amount=smooth(.994,.55,l.scale)
      if(amount>0){
        b.globalAlpha=amount
        b.drawImage(ground(p),-128,0)
      }
    }
    b.restore()
  }
  b.restore()
  return sites
}

/** One finite platform. Walking past either end leaves the human years
 * behind and follows the same rail across a field of reflected starlight. */
function architecture(c: Ctx,s:Moment,p:Stage,contacts?:ListeningMap,l?:Outlook,pass:Pass='both'):Origins {
  if(Math.abs(p.pan)>771 || l?.alpha===0 || l?.visible===0) {
    lastSites=undefined
    return origins(s,p)
  }
  const b=room??=layer(896,360)
  if(!l){
    lastSites=undefined
    const sites=interior(b,s,p,contacts)
    c.drawImage(b.canvas,-128,0)
    return sites
  }
  if(pass==='sky')preparePlatform(s,p)
  if(pass==='both'||pass==='room'||!lastSites){
    localHands.clear()
    lastSites=interior(b,s,p,localHands,l,pass==='room'?backdrop:undefined)
  }
  if(contacts&&l.visible>.3&&l.scale>.28){
    for(const q of localHands.people)contacts.body(q.voice,q.shoulder,q.hip,q.hand)
    contacts.project(l.map)
  }
  const k=l.scale
  c.save()
  c.globalAlpha*=l.alpha*l.visible
  // Keep the projected anchor and the extent in one coordinate system.
  // Rounding them separately can step a held wrist to the left and then
  // right again even during a perfectly smooth, one-way pullback.
  c.imageSmoothingEnabled=k<1
  c.drawImage(b.canvas,l.x-448*k,l.y-l.base*k,896*k,360*k)
  c.restore()
  return lastSites
}

function station(c:Ctx,s:Moment,p:Stage,contacts?:ListeningMap) {
  horizon(c,s,p)
  streamers(c,s,p,0)
  reflection(c,s,p,0)
  const [site]=architecture(c,s,p,contacts)
  causeway(c,s,p,0)
  guide(c,s,p)
  return site
}

function away(c:Ctx,s:Moment,p:Stage,contacts?:ListeningMap,cadence?:Cadence) {
  const update=cadence?.begin(s)??'both'
  // Keep the entire finite room in its own local space. Pan the complete
  // model after projection so scaling never exposes the stamp boundary.
  const room=platformView.set(s.angle,0,s.reduced)
  const l=outlook(s,room)
  const distant=smooth(.135,.235,s.scale)
  const wide=smooth(.04,.25,s.scale)
  if (distant>0) drawSpace(c,s)
  if (distant<1) {
    const b=skies??=layer()
    if(update!=='room')horizon(b,s,p,s.scale)
    c.save()
    c.globalAlpha=1-distant
    c.drawImage(b.canvas,0,0)
    c.restore()
  }
  streamers(c,s,p,wide)
  if (l.alpha>0) {
    // In WebKit a CPU stamp keeps the one-pixel cliff edge identical when
    // returning from a deep scale after the first canvas promotion.
    const b=slope??=layer(640,360,true)
    b.clearRect(0,0,640,360)
    foothill(b,s,{...l,alpha:1})
    c.save()
    c.globalAlpha=l.alpha
    c.drawImage(b.canvas,0,0)
    c.restore()
  }
  const sites=architecture(c,s,room,contacts,l,update)
  firs(c,l)
  lamp(c,s,l)
  reflection(c,s,p,wide)
  voices(c,s,sites,l,contacts)
  causeway(c,s,p,wide)
  cadence?.end(update==='both')
}

/** End-on is literally the last frame of the ordinary world. The new camera
 * retains that empty piano while exposing the time coordinate beside it. */
export function drawTime(ctx: Ctx, s: Beyond & Light, empty: HTMLCanvasElement,contacts?:ListeningMap,cadence?:Cadence): void {
  // Keep the handoff within one logical pixel of the original keybed.
  // A broader dissolve would show a second flower jar and empty seat.
  if(s.mode!=='wide')cadence?.reset()
  const turn = Math.max(smooth(0,.0021,s.angle),smooth(0,1,Math.abs(s.distance)))
  ctx.save()
  ctx.imageSmoothingEnabled=false
  if (turn>0) {
    stage.set(s.angle,s.distance,s.reduced)
    if(s.mode==='wide') {
      away(ctx,s,stage,contacts,cadence)
      ctx.restore()
      return
    }
    const strength=attention(s)
    if(s.selected && !strength)s={...s,selected:undefined}
    // The framing belongs to an age, independently of the inscription.
    // Keep the rail still while several keepsakes pass over the same hand.
    const age=s.camera?.age??s.selected?.age
    const emphasis=s.reduced?0:s.camera?.amount??smooth(0,1,s.inspect)*strength
    let source:Point
    let enlarge=(pt:Point)=>pt
    if (age!==undefined && emphasis>0) {
      const k=stage.keys(age)
      const offset=(k.x+s.distance-320)*.41*emphasis
      stage.set(s.angle,s.distance+offset,s.reduced)
      const b=exposure??=layer()
      const site=station(b,s,stage,contacts)
      const factor=1+emphasis*.17
      const anchor=stage.keys(age)
      const x=clamp(anchor.x,0,640)
      const y=93
      const left=x*(1-factor),top=y*(1-factor)
      ctx.drawImage(b.canvas,left,top,640*factor,360*factor)
      enlarge=(pt:Point)=>({x:left+pt.x*factor,y:top+pt.y*factor})
      contacts?.project(enlarge)
      source=enlarge(site)
    } else source=station(ctx,s,stage,contacts)
    // Only the picture lingers. Hands, sound, captions and the saved
    // position continue on a single clock with one current performance.
    const previous=s.camera?.previous
    if(previous&&!s.reduced){
      const {mark,inspect:elapsed,opacity}=previous
      const prior={...s,selected:mark,inspect:elapsed,selectionLight:opacity}
      const finger=figure(prior,stage,mark.age).finger
      inspect(ctx,prior,stage,enlarge(origin(stage,mark,finger)))
    }
    if(!s.reduced&&s.camera?.opacity!==undefined)ctx.globalAlpha*=s.camera.opacity
    inspect(ctx,s,stage,source)
  }
  if (turn<1) {
    ctx.globalAlpha *= 1-turn
    ctx.drawImage(empty,0,0)
  }
  ctx.restore()
}

export { warmTime } from './time/atlas'
