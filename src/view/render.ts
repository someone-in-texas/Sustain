import { drawValley } from '../art/valley'
import { spiralCenter } from '../art/valley/starlight'
import { drawStation, drawStationFront, prepareStation } from '../art/station'
import { prepareIronwork } from '../art/station/ironwork'
import { preparePlatform } from '../art/station/deck'
import { drawActor, drawGettingUp, drawCollect } from '../art/character'
import { drawExterior, drawInterior, drawLens, prepareExterior, bounceFeet, otherFeet, bedTransfer, BED_TRANSFER } from '../art/places'
import { drawTrail, drawTrailFront, trailY } from '../art/trail'
import { drawTime } from './time'
import { Cadence } from './time/cadence'
import { ListeningMap } from './time/touch'
import { lastStar } from './star'
import { ANCHORS as A, GROUND, HEIGHT, STAGE, WIDTH } from '../game/map'
import { cap, ease, focusLevel, LEAVING, outside, starTravel } from '../game/state'
import type { Actor, Age, Ctx, Light, Room, Sky, Station } from '../art/types'
import { tapping, writingNotes } from '../game/tape'
import { jumpDelay, type Game } from '../game/game'

const surfaces = () => {
  const c=document.createElement('canvas')
  c.width=WIDTH;c.height=HEIGHT
  const g=c.getContext('2d',{alpha:false})!
  g.imageSmoothingEnabled=false
  return g
}
const edge=(ctx:Ctx,x:number,y:number,w:number,h:number,alpha=.33)=>{
  ctx.save()
  ctx.globalAlpha=alpha
  ctx.fillStyle='#180c25'
  for(let j=-h;j<=h;j++){
    const r=Math.round(w*Math.sqrt(1-(j/(h+.5))**2))
    ctx.fillRect(Math.round(x)-r,Math.round(y)+j,r*2+1,1)
  }
  ctx.restore()
}
export function cameraFor(x:number){
  // Fixed composition while at the upright, then a low-speed handoff to the path.
  const right=x-296
  const left=x-118
  if(left<0)return Math.round(left*(.8+ease(-left/420)*.2)-152*ease(-left/600))
  if(right>0)return Math.round(right*ease(right/152)-28*ease(right/1024)+20*ease((right-1312)/512))
  return 0
}
function lamplight(age:Age,t:number,seed:number) {
  return [0,.23,.4,.27][age] + (.09+Math.sin(seed)*.04)*(1-Math.exp(-t/159))
}
export function lightFor(g:Game):Light {
  const s=g.s, place=g.place
  let night=lamplight(s.age,s.chapterT,s.seed)
  const x=g.x
  if(!s.inside){
    night+=.22*ease((x-1740)/411)*(1-ease((x-2550)/550))+.32*ease((x-2550)/550)*(1-ease((x-4100)/728))
  } else if(place==='observatory')night+=.55
  if(s.mode==='exit')night+=(1-night)*ease((s.modeT-4.5)/13.4)
  if(outside(s))night=1
  if(s.part===5&&!outside(s))night=0
  return {age:s.age,t:s.inside?s.roomT:s.t,seed:s.seed,night:cap(night),wind:g.wind,sustain:g.resonance,glow:g.settings.dim?.22:1,reduced:g.settings.reduced}
}
export interface Crop { x:number; y:number; zoom:number }
export class Renderer {
  readonly canvas:HTMLCanvasElement
  readonly listeners=new ListeningMap()
  private readonly out:Ctx
  private readonly sky=surfaces()
  private readonly stage=surfaces()
  private readonly previous=surfaces()
  private readonly threshold=surfaces()
  private cut=-1
  private since=-20
  private game?:Game
  private indoors=false
  private doorway=false
  private cropId=0
  camera=0
  crop:Crop={x:0,y:0,zoom:1}
  private readonly cadence?:Cadence
  constructor(canvas:HTMLCanvasElement,live=false){
    if(live)this.cadence=new Cadence()
    this.canvas=canvas
    canvas.width=WIDTH
    canvas.height=HEIGHT
    this.out=canvas.getContext('2d',{alpha:false})!
    this.out.imageSmoothingEnabled=false
  }
  screen(x:number,y:number) {
    return { x:(x-this.camera-this.crop.x)*this.crop.zoom, y:(y-this.crop.y)*this.crop.zoom }
  }
  stagePoint(x:number,y:number){
    return { x:x/this.crop.zoom+this.camera+this.crop.x, y:y/this.crop.zoom+this.crop.y }
  }
  onSpiral(x:number,y:number,reduced:boolean){
    const center=spiralCenter(this.camera,reduced)
    return Math.hypot(x-center.x,(y-center.y)*1.18)<36
  }
  private framing(g:Game){
    const s=g.s
    this.camera=s.inside||outside(s)||s.mode==='exit'||s.part===5?0:cameraFor(g.x)
    const end=s.mode==='foot'||s.mode==='chord'||s.mode==='credits'
    const close=(s.mode==='piano' && (s.age!==0||s.tape)) || s.mode==='echo'||s.mode==='coda'
    const kind=end?2:close?1:0
    if(this.game!==g||this.cut!==g.cut||this.cropId!==kind){
      this.doorway=this.game===g&&!!s.inside!==this.indoors
      this.indoors=!!s.inside
      if(this.game===g){
        this.previous.drawImage(this.canvas,0,0)
        this.since=s.t
      }else this.since=-20
      this.game=g
      this.cut=g.cut
      this.cropId=kind
    }
    this.crop=kind===1?{x:61,y:84,zoom:2}:kind===2?{x:41,y:127,zoom:2}:{x:0,y:0,zoom:1}
  }
  draw(g:Game){
    const {s}=g
    const first=this.cut<0
    const previous=this.camera
    const continuous=this.game===g&&this.cut===g.cut
    this.framing(g)
    const frame=this.stage
    const light=lightFor(g)
    // Only the first sliver of angle still contains the old, empty platform.
    if(!outside(s) || s.angle<.003 && Math.abs(g.x)<1)this.ordinary(g,light,continuous?this.camera-previous:0)
    const out=this.out
    this.listeners.clear()
    if(outside(s)){
      const camera=g.camera
      const scene={...light,history:s.history,angle:s.angle,scale:s.scale,distance:g.x,travel:g.speed,voice:s.voice,selected:g.selection,camera,selectionLight:camera?.light,inspect:s.inspect,mode:s.mode==='wide'?'wide':'turn'} as const
      // A distant bookmark can turn straight back. In this tab none of
      // the terrain or station plates has ever been made. Paint the
      // approach into the spare canvas before Continue accepts input.
      if(first&&this.cadence&&(scene.scale>=.234||Math.abs(scene.distance)>436)){
        // The first step back may expose a different wind phase on the
        // vines and platform. Finish their three cels along with the set.
        for(const _ of preparePlatform()) {}
        for(const _ of prepareIronwork(3)) {}
        drawTime(this.threshold,{...scene,mode:'wide',angle:1,distance:0,scale:.08},frame.canvas)
      }
      drawTime(out,scene,frame.canvas,this.listeners,this.cadence)
    }else{
      const {x,y,zoom}=this.crop
      out.drawImage(frame.canvas,x,y,WIDTH/zoom,HEIGHT/zoom,0,0,WIDTH,HEIGHT)
    }
    // The fixed canopy, notch and bench return in the light of the day
    // just left. The new station replaces the same shapes in the same shot.
    if(g.arrivedFrom&&s.chapterT<1.65&&!g.settings.reduced&&s.mode==='walk') {
      const {age,time}=g.arrivedFrom
      const old={...light,age,night:lamplight(age,time,s.seed),sustain:0}
      const station:Station={...old,returned:false,lamp:.74,tape:0,fallboard:0,pedal:0,key:0,strike:0,luggage:false,rabbit:false,train:-1}
      drawValley(this.threshold,{...old,camera:0,place:'station',focus:1,trail:0,shift:0})
      drawStation(this.threshold,station)
      drawStationFront(this.threshold,station)
      out.globalAlpha=1-ease((s.chapterT-.98)/.67)
      out.drawImage(this.threshold.canvas,0,0)
      out.globalAlpha=1
    }
    const duration=g.settings.reduced?.15:g.arrivedFrom?.44:this.doorway?1.12:s.mode==='walk'&&s.t-s.rabbitAt<.75?.35:.65
    const mix=ease((s.t-this.since)/duration)
    if(mix<1){
      out.globalAlpha=1-mix
      out.drawImage(this.previous.canvas,0,0)
      out.globalAlpha=1
    }
  }
  private ordinary(g:Game,light:Light,travel:number){
    const ctx=this.stage,{s}=g,camera=this.camera
    const place=g.place
    const end=s.part===5 && !outside(s)
    const empty=outside(s)
    const bounce=s.inside==='motel'?cap((s.roomT-s.spring)/.87):0
    const other=cap((s.roomT-s.friendSpring)/.77)
    const otherOnBed=s.age===2 && (s.onBed?s.roomT-s.mounting>=jumpDelay+BED_TRANSFER:s.roomT-s.dismount<jumpDelay)
    const room:Room={...light,shadeOff:s.shadeOff,pull:g.pull,ice:g.iceTime,look:g.look,otherOnBed,otherBounce:other===1?0:other,onBed:s.onBed,page:s.t-s.pageAt,focus:focusLevel(s.wheel),wheel:s.wheel,trail:s.arc,bounce:bounce===1?0:bounce,bounces:s.bounceCount-(s.roomT<=s.spring?1:0),ripples:s.ripples,channel:s.channel}
    if(s.inside){
      drawInterior(ctx,room,s.inside)
      // Window and tube still catch the high planes of both faces.
      const dim=s.inside==='motel'&&s.shadeOff
      this.actors(g,dim?{...light,night:cap(light.night+.38)}:light,room)
      if(s.mode==='scope')drawLens(ctx,room)
      return
    }
    const sky:Sky={...light,camera,place,focus:1,trail:s.arc,shift:empty?starTravel(s.modeT,light.reduced):0}
    drawValley(this.sky,sky)
    ctx.drawImage(this.sky.canvas,0,0)
    if(g.titleQuiet)lastStar(ctx,s.modeT,s.history.knocks,light.reduced,light.glow)
    const walking={...light,camera,place,travel:g.speed,walker:g.x,glance:g.glance.current}
    const home=camera<STAGE.station.max && camera+WIDTH>STAGE.station.min
    const paths=camera<STAGE.station.min || camera+WIDTH>STAGE.station.max
    if(paths)drawTrail(ctx,walking)
    // Only a moving camera has a lead-in. A new cut, pause or hidden
    // tab never starts work on the next stop. No extra loop or timer.
    const approaching=paths && s.mode==='walk' && travel*g.speed>0 && !document.hidden
    if(!home&&approaching){
      const distance=travel>0?STAGE.station.min-camera-WIDTH:camera-STAGE.station.max
      if(distance>=0&&distance<=256)prepareStation(s.age)
    }
    if(paths)for(const key of ['motel','lake','ridge'] as const){
      const p=STAGE[key]
      if(camera+WIDTH<=p.min||camera>=p.max) {
        if(approaching) {
          const distance=travel>0?p.min-camera-WIDTH:camera-p.max
          if(distance>=0 && distance<=256)prepareExterior(key,s.age)
        }
        continue
      }
      ctx.save()
      ctx.translate(p.x-camera,0)
      drawExterior(ctx,room,key,p.x-camera,this.sky.canvas)
      ctx.restore()
    }
    let station:Station|undefined
    if(home){
      const depart=s.mode==='exit'
      station={...light,bluebird:g.bluebird,walker:s.mode==='walk'?g.x:undefined,phone:g.phone,rabbit:end||s.mode==='piano',returned:end,departing:depart,
        lamp:empty?1:depart?.64+.36*ease((s.modeT-10)/6):s.age===0&&!s.tape?.7:.76+light.night*.2,
        tape:s.age===0&&s.tape&&s.t-s.tapeAt>.53&&!s.stopSound&&
          (end||g.preview||writingNotes(s)||s.mode==='piano'&&tapping(s)&&g.contacts.length<g.patternSize)?1:0,
        playback:!!g.preview,
        fallboard:empty?1:depart?ease((s.modeT-.08)/.59):0,
        pedal:end?(s.mode==='chord'?ease(s.modeT/.12):0):g.resonance,
        ringing:s.mode==='piano'?g.ringing:undefined,
        strike:s.mode==='chord'?(s.modeT<.125?0:cap(1-(s.modeT-.125)/1.4)):Math.max(0,1-(s.t-g.played)/.34),
        soda:s.t-s.sodaAt,sharing:g.sharing,peachOnShelf:g.peachOnShelf,
        knock:Math.max(0,1-(s.t-g.struck)/.23),
        key:end?4:g.pressed,luggage:!empty && (!depart||s.modeT<3.0352),
        train:g.train>=0&&g.train<=9?g.train/9:-1}
      ctx.save()
      ctx.translate(-camera,0)
      drawStation(ctx,station)
      ctx.restore()
    }
    if(!empty)this.actors(g,light,room)
    if(station){
      ctx.save()
      ctx.translate(-camera,0)
      drawStationFront(ctx,station)
      ctx.restore()
    }
    if(paths)drawTrailFront(ctx,walking)
  }
  private actors(g:Game,light:Light,room:Room){
    const s=g.s,ctx=this.stage
    const x=g.x
    const localX=x-this.camera
    const floor=s.inside?GROUND:trailY(s.seed,s.age,x)
    const actor:Actor={...light,pedal:g.resonance,rabbitLift:cap((s.t-s.rabbitAt)/.58),rabbit:s.age===0&&s.part===0&&s.mode!=='piano'&&s.inside!=='motel',x:localX,y:floor,phase:s.stride%1,face:s.face,pose:g.speed?'walk':'stand',key:g.pressed}
    if(!s.inside&&s.mode==='walk'){
      actor.glance=g.glance.current
      if(Math.abs(x-A.overlook)<20)actor.viewer=room.look===undefined
        ? g.viewerRelease : {look:room.look,elapsed:0}
    }
    if(s.mode==='exit') {
      if(s.modeT>=LEAVING.gone)return
      const elapsed=s.modeT
      if(elapsed<LEAVING.stand){actor.pose='close';actor.phase=ease((elapsed-.08)/.59);actor.face=1}
      else if(elapsed<LEAVING.walk){
        if(elapsed<2.64)drawGettingUp(ctx,{...actor,x:152,face:1},(elapsed-LEAVING.stand)/(2.64-LEAVING.stand))
        else drawCollect(ctx,{...actor,x:140,face:-1},(elapsed-2.64)/(LEAVING.walk-2.64))
        return
      } else {
        const seconds=elapsed-LEAVING.walk
        actor.x=140-seconds*54
        actor.pose='carry'
        actor.phase=seconds%1
        actor.face=-1
      }
    } else if(s.mode==='foot'||s.mode==='chord'||s.mode==='credits'){
      actor.pose=s.mode==='foot'?'look':s.mode==='chord'&&s.modeT<1.3?'play':'listen'
      actor.returning=true
      actor.phase=cap(s.modeT/(actor.pose==='play'?1.2:2.4))
      actor.key=4
    } else if(['piano','echo','coda'].includes(s.mode)){
      const d=s.t-g.struck,k=s.t-g.played,t=s.t-s.tapeAt
      actor.face=1
      if(d<.32&&d<=k){actor.pose='knock';actor.phase=d/.32}
      else if(k<.46){actor.pose='play';actor.phase=k/.46}
      else if(t<1 && s.age===0 && s.taps.length===0){actor.pose='reach';actor.phase=t}
      else if((s.tape && tapping(s))||(s.mode==='echo'&&s.echoCount<s.tapCount)){actor.pose='knock';actor.phase=1}
      else {
        actor.pose=(s.mode==='piano' && !s.tape)?'listen':'sit'
        actor.sustain=Math.max(g.resonance,ease((k-.53)/.35)*ease((3.72-k)/.49))
        actor.phase=1
      }
    } else if(s.mode==='scope') {
      if(s.age===2){
        // Stand clear of the eyepiece while the child has a turn.
        actor.x=A.besideLens
        actor.pose=s.modeT<2.2?'point':'stand'
        actor.phase=cap(s.modeT/2.2)
      }else{
        actor.pose='turn'
        actor.phase=s.wheel
        if(s.age===0)actor.y=255
      }
    }
    else if(s.inside==='motel' && (s.onBed||s.roomT-s.dismount<BED_TRANSFER)){
      const transfer=s.roomT-(s.onBed?s.mounting:s.dismount)
      actor.pose=transfer<BED_TRANSFER||room.bounce>0?'bounce':'stand'
      actor.phase=transfer<BED_TRANSFER?cap(transfer/BED_TRANSFER):room.bounce
      actor.y=transfer<BED_TRANSFER?bedTransfer(actor.phase,s.onBed,light.reduced):bounceFeet(room)
    }
    else if(s.mode==='duet'){
      // A first-frame throw ends the question, even after a save or
      // an immediate return to the dock while the stone is skipping.
      const question=s.age===2&&s.pointed
      const cast=s.t-s.thrown, before=s.modeT-cast
      const showStar=question&&s.modeT<2.16&&s.history.exchange==='none'
      actor.pose=cast<.8?'throw':showStar?'point':'stand'
      actor.phase=actor.pose==='point'?cap(s.modeT/2.16):cap(cast/.8)
      // Reconstruct the interrupted pose from the same two clocks on
      // reload. A second stone or a later visit starts with empty hands.
      if(question&&cast<.3&&before>0&&before<2.16&&s.ripples.length===1)
        actor.fromPoint=before/2.16
    } else if(s.inside==='observatory'&&s.t-s.pageAt<1.25&&Math.abs(x-458)<.2){
      actor.pose='soda';actor.phase=cap((s.t-s.pageAt)/1.25);actor.face=1
    } else if(s.inside==='motel'&&g.pull<1&&g.stopped&&Math.abs(x-171)<.1){
      actor.pose='pull';actor.phase=g.pull;actor.face=1
    } else if(s.inside==='motel'&&g.ice<1&&g.stopped&&Math.abs(x-417)<.1){
      actor.pose='ice';actor.phase=g.ice;actor.face=1
    } else if(s.inside==='motel'&&s.t-s.pageAt<.87&&Math.abs(x-161)<.2){
      actor.pose='soda';actor.phase=cap((s.t-s.pageAt)/.87);actor.face=-1
    } else if(s.age===1&&!g.speed&&g.answerTime>=0&&g.answerTime<1.22) {
      actor.pose='whistle';actor.phase=cap(g.answerTime/1.2)
    } else if(g.phone<1){actor.pose='phone';actor.phase=g.phone;actor.face=1}
    else if(g.soda<1&&Math.abs(x-54)<.1){actor.pose='soda';actor.phase=g.soda;actor.face=1}
    else if(!s.inside&&s.mode==='walk'&&g.unlocking<1&&g.stopped&&Math.abs(x-A.motel)<.1){
      actor.pose='unlock';actor.phase=g.unlocking;actor.face=1
    }
    else if(g.bench){actor.pose='rest';actor.face=1}
    const offer=s.mode==='duet'&&s.offered>s.thrown&&s.t-s.offered<3.8
    if(offer){actor.pose='offer';actor.phase=cap((s.t-s.offered)/3.8)}
    if(!s.inside&&s.age===1 && Math.abs(A.observatory-158-this.camera-320)<394){
      const eye=A.observatory-158
      const elapsed=s.t-s.whistledAt+.16
      const observer:Actor={...light,x:eye-this.camera,y:GROUND-6,role:'observer',phase:cap(elapsed/1.2),pose:elapsed>=0&&elapsed<1.2?'whistle':'stand',face:x>eye&&x<eye+155?1:-1}
      edge(ctx,observer.x,observer.y,19,3)
      drawActor(ctx,observer)
    }
    if(s.inside&&s.age===2){
      const motel=s.inside==='motel'
      const other:Actor={...light,x:motel?469:A.lens,y:motel?GROUND:255,face:motel?-1:1,role:'companion',pose:'stand',phase:0}
      if(motel) {
        // They try the far end just after her. One jump counts once
        // in the player's history, even when both pairs of feet lift.
        const step=s.roomT-(s.onBed?s.mounting:s.dismount)-jumpDelay
        const flight=step>=0 && step<BED_TRANSFER
        const q=cap(step/BED_TRANSFER)
        other.x=469-Math.round(61*ease(s.onBed?q:1-q))
        if(flight){
          other.pose='bounce'
          other.y=bedTransfer(q,s.onBed,room.reduced)
          other.phase=q
        }else if(room.otherOnBed){
          other.y=otherFeet(room)
          if(room.otherBounce){
            other.pose='bounce'
            other.phase=room.otherBounce
          }
        }else other.face=localX>other.x?1:-1
      } else if(s.mode==='scope') {
        other.pose='turn'
        other.phase=s.wheel
      } else {
        other.face=localX<A.lens-25&&s.roomT%12<2.12?-1:1
      }
      if(other.y===GROUND)edge(ctx,other.x,GROUND,18,3)
      drawActor(ctx,other)
    }
    if(!s.inside&&s.age===2) {
      const diff=s.t-s.returned
      const stoop=s.mode==='duet'&&s.t-s.thrown<1.35&&diff>=.8
      const companionX=s.friendX
      const companion:Actor={...light,x:companionX-this.camera,y:trailY(s.seed,s.age,companionX),role:'companion',
        phase:diff<.8?diff/.8:stoop?(s.t-s.thrown)/1.35:offer?cap((s.t-s.offered)/3.8):s.friendStride,
        pose:diff<.8?'throw':stoop?'stoop':offer?'offer':Math.abs(g.friendSpeed)>1?'walk':'stand',face:offer?-1:s.friendFace}
      // Only the settled child at the dock follows this gesture.
      if(s.mode==='duet'&&actor.pose==='point'&&companion.pose==='stand'){
        companion.pose='point'
        companion.phase=actor.phase
      }
      if(stoop&&actor.fromPoint!==undefined)companion.fromPoint=actor.fromPoint
      if(g.sharing) {
        // The child can finish alone if the player walks away.
        const t=s.t-s.sodaAt
        if(Math.abs(companionX-110)<.5) {
          companion.pose='stand'
          companion.face=-1
          companion.sip=t
        }
        if(actor.pose==='stand'&&Math.abs(x-54)<.1&&s.mode==='walk') {
          actor.face=1
          actor.sip=t
          actor.glance=undefined
        }
      }
      edge(ctx,companion.x,companion.y,18,3)
      drawActor(ctx,companion)
    }
    if(actor.pose!=='bounce')edge(ctx,actor.x,actor.y,20,3)
    drawActor(ctx,actor)
    if(s.mode==='piano'&&s.tape&&(tapping(s)||g.preview?.track==='knock'))this.knocks(ctx,g)
  }
  private knocks(ctx:Ctx,g:Game){
    ctx.save()
    const count=g.tapsShown
    const x=g.patternSize===5?181:186,y=189
    for(let n=0;n<g.patternSize;n++){
      const cx=x+n*6
      ctx.fillStyle='#371a29'
      ctx.fillRect(cx-1,y-2,3,5);ctx.fillRect(cx-2,y-1,5,3)
      ctx.fillStyle=n<count?'#fff6b1':'#c68d67'
      ctx.fillRect(cx-1,y-1,3,3)
      if(n>=count){ctx.fillStyle='#48203a';ctx.fillRect(cx,y,1,1)}
    }
    ctx.restore()
  }
}
