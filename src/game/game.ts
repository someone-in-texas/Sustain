import { codaDuration, codaKeys, melodyKeys, passage } from '../audio/score'
import type { Age, Pose } from '../art/types'
import { trailAt } from '../art/trail/route'
import { ANCHORS as A } from './map'
import { viewerEnd, viewerHold, viewerPhase } from './eyepiece'
import { canShorten, cap, ease, completed, currentTarget, focusLevel, fresh, inFocus, knockTimes, LEAVING, lensCenter, outside, placeAt, position, silent, strideLength, translate, walking, world, voiceIds, witnessedStone } from './state'
import type { Action, Axes, Destination, Mode, RoomName, State, Target } from './state'
import { defaults } from './settings'
import type { Settings } from './settings'
import type { SoundCue, Cue, SoundState } from './sound'
import type { Footprint, Mark, Trace } from './memory'
import { bounceTimes, keyTimes, recordedNotes, record, rhythm, stepTimes, threads, track, wheelVisit } from './timeline'
import { atTape, canFinish, commitTake, contacts, intervals, listenTo, notesLeft, patternSize, prepare, tapping, writingNotes, type Take } from './tape'
import { type Device, hint, pitches, quotes, voiceName } from './story'
import { drinkCues, pushTime, reachTime, sharing, sipStart, sipEnd, traySpot } from './drink'
import { Glance, collarBeat } from './glance'
import { Strings } from './strings'
import { outing } from './outings'
import { currentMemory, framing, pullback, resumeSequence, sequence, timeAtScale, type Sequence } from './sequence'

export const still=():Axes=>({horizontal:0,vertical:0,travel:0})
const fx:Partial<Record<SoundCue,string>>={
  offer:'[A stone changes hands]',knock:'[Tap on wood]',tape:'[Cassette buttons click]',stop:'[Tape stops]',bench:'[The bench creaks]',
  chord:'[A chord rings out]',clear:'[A high, clear note]',
  whistle:'[Two whistled notes, falling]',cast:'[A stone skips]',reply:'[Another stone skips]',
  bounce:'[Springs squeak]',train:'[Wheels on the rails]',close:'[Piano lid shuts]',
  door:'[The latch clicks]',key:'[The key sticks]',pedal:'[Pedal down]',release:'[Pedal lifts]',
  pull:'[The chain clicks]',ice:'[Ice rattles]',collar:'[A bell on the cat’s collar]',
  phone:'[Dial tone]',soda:'[A can tumbles]',radio:'[Music from a radio]',creek:'[Running water]',
  tab:'[The can opens with a hiss]',tray:'[The can taps the tray]',
  bird:'[A bird calls from the bench]',lamp:'[A relay clicks]',wheel:'[Brass ticks]',bell:'[A bell in the distance]',hum:'[Low hum]',
}
const sideActions = new Set<Mode>(['walk','piano','duet','scope'])
const approach:Partial<Record<Target,number>>={
  phone:-4,soda:54,piano:A.piano,bench:A.bench,motel:A.motel,tv:161,lamp:171,ice:417,bed:A.bed,notes:458,lens:A.lens,dock:A.dock,overlook:A.overlook,
}
export const walkingSpeed=[69,83,77,61]
export const jumpDelay=.285
const pullContact=.49*1.08, iceContact=.36*.88, keyContact=.30
// Sparse captions follow changes in the music, rather than every keystroke.
const cadenceCues:[number,string][]=[
  [.16,'[Piano · a clear A]'],[1.21,'[The low keys answer]'],
  [5.32,'[The tune climbs]'],[10.42,'[Slower, softer]'],[17.75,'[A chord fades]'],
]
// Cubic Hermite pullback. The first tap begins at rest. Another in
// the same direction inherits the velocity and extends the destination.
type Zoom = {from:number;to:number;at:number;duration:number;slope:number}
function zoomSpeed(z:Zoom,t:number){
  const u=cap((t-z.at)/z.duration)
  return (z.to-z.from)/z.duration*(1-u)*(6*u+z.slope*(1-3*u))
}
type Scheduled = Cue & {gain?:number; queued?:boolean; group?:string}
export class Game {
  s:State
  settings:Settings
  /** Output edges. Presentation consumes them once, tests may record them verbatim. */
  cues:Cue[]=[]
  serial=0
  cut=0
  checkpoint=0
  private strings=new Strings()
  get ringing(){return this.strings.light(this.s.t,this.s.age,this.settings.reduced)}
  pedal=false
  resonance=0
  speed=0
  friendSpeed=0
  arrivedFrom?:{age:Age;time:number}
  auto:0|1|-1=0
  aim:number|null=null
  aimTarget?:Target
  private turnTo?:1|-1
  readonly glance=new Glance()
  get bench(){return this.s.onBench}
  set bench(seated:boolean){this.s.onBench=seated}
  private plan:Scheduled[]=[]
  private memory=0
  private pattern:number[]=[]
  private replay?:{track:Take;previous:boolean;until:number;count:number;total:number;hit?:{t:number;key?:number}}
  get preview(){return this.replay}
  // A brief confirmation at the recording limit, independent of later
  // notes. A resumed visit doesn't need to announce the same stop.
  private fullAt=-Infinity
  get justFilled(){return this.s.t-this.fullAt<3.8}
  // During playback animate the keys and fingers, not the saved performance.
  // A preview must never make the child hear a note for the first time.
  get played(){return this.replay?.track==='play'?this.replay.hit?.t??this.s.played:this.s.played}
  get struck(){return this.replay?.track==='knock'?this.replay.hit?.t??this.s.struck:this.s.struck}
  get pressed(){return this.replay?.hit?.key??this.s.pressed}
  get tapsShown(){return this.replay?.track==='knock'?this.replay.count:contacts(this.s).length}
  get contacts(){return contacts(this.s)}
  get patternSize(){return this.replay?.previous&&this.replay.track==='knock'?this.s.tapCount:patternSize(this.s)}
  private echoScheduled=0
  private footIndex=0
  private trailCell=Infinity
  private lastCall=-100
  private lastStep=-100
  private strollingAt=0
  private lookAt=-Infinity
  private lowered?:{at:number;look:number}
  private replyAt=Infinity
  private offerAt=Infinity
  private observerAt=Infinity
  private answerAt=-Infinity
  get answerTime(){return this.s.t-this.answerAt+.16}
  private walkingKey=false
  private lastWheelSound=-100
  private benchChoice=false
  private instruction?:State['notice']
  private zoom?:Zoom
  // The first tap borrows the length of four bars. A real drag,
  // a sustained key or a second input belongs entirely to the player.
  private glide?:{at:number;from:number;down:boolean}
  private journey?:Sequence
  private focusedAt=0
  private get program(){return this.journey??=sequence(this.s.history)}
  get guiding(){return !!this.glide}
  get sequencing(){return this.s.sequenceTime>=0}
  get browsing(){return outside(this.s)&&this.s.reached}
  get selection(){return this.s.history.traces[this.s.selected]}
  get camera(){
    if(this.sequencing)return framing(this.program,this.s.sequenceTime)
    if(this.selection)return {age:this.selection.age,amount:ease((this.s.t-this.focusedAt)/1.25)*ease((this.s.angle-.48)/.22)*ease((128-Math.abs(this.x))/118),light:1}
  }
  private trainAt=-100
  private birdAt=Infinity
  private flightAt=Infinity
  get bluebird(){
    const elapsed=this.s.t-this.birdAt
    if(this.s.age===0&&elapsed>=0&&elapsed<=22)return {elapsed,away:this.s.t-this.flightAt}
  }
  constructor(state=fresh(1),settings=defaults()) {
    this.s=state
    this.settings=settings
    this.echoScheduled=state.echoCount
    // Reconcile an inspection saved before the lens was tied to its hand.
    // Do not trigger the chime or mark a fresh visit on restore.
    const inspecting=state.history.traces[state.selected]
    if(state.mode==='turn' && inspecting?.kind==='focus' && !wheelVisit(inspecting)){
      state.selected=state.history.traces.findIndex(wheelVisit)
      if(state.selected>=0)state.voice=1
    }
    if(this.sequencing){
      resumeSequence(this.program,state)
      if(this.selection)this.queueMoment(this.selection,true)
    }
    // Older visits saved after the turn predate the automatic journey.
    // Keep an already reached galaxy free to explore. Resume a partial
    // pullback from the closest point on the new camera path.
    if(outside(state)&&!state.reached&&!this.sequencing){
      if(state.mode==='wide'){
        state.opened=true
        state.angle=1
        const t=timeAtScale(state.scale)
        state.modeT=t
        state.sequenceTime=this.program.wide+t
      }else if(state.angle===1)this.startSequence()
      else state.opened=false
    }
    if(state.mode==='chord'){
      this.pedal=!state.stopSound
      this.resonance=this.pedal?1:0
      if(state.modeT<.125)this.plan.push({t:state.t+.125-state.modeT,type:'chord'})
    }
    if(state.mode==='piano'&&state.tape&&state.taps.length===0&&state.t-state.tapeAt<.539)
      this.plan.push({t:state.tapeAt+.539,type:'tape'})
    if(state.mode==='duet' && state.age===2) {
      if(state.thrown>state.returned && state.t-state.thrown<2.5) this.replyAt=Math.max(state.t,state.thrown+1.74)
      else if(state.offered<0 && state.history.exchange==='none') this.offerAt=state.t+Math.max(.2,5.5-state.modeT)
    }

    this.footIndex=Math.floor(state.stride*2)
  }
  get x(){return world(this.s.pos)}
  get place(){return outside(this.s)?'station':placeAt(this.x,this.s.inside)}
  get target(){return this.s.mode==='walk'?currentTarget(this.s):undefined}
  get busy(){return this.sequencing||['exit','chord','foot','credits'].includes(this.s.mode)}
  get canMove(){return this.s.mode==='walk'||this.browsing}
  get stopped(){return this.speed===0}
  get shouldConfirm(){return this.benchChoice}
  get autoPattern(){return this.pattern.length>0}
  // A note can ring under the menu. The tape and timed performances
  // must stop with their picture, including any contact already queued.
  get canPlayUnderMenu(){
    return (sideActions.has(this.s.mode)||this.s.mode==='wide'&&this.browsing)&&
      !this.preview&&!this.plan.some(q=>q.queued||q.type==='knock')&&
      !(this.s.mode==='piano'&&tapping(this.s))
  }
  get pull(){return cap((this.s.t-this.s.pullAt)/1.08)}
  get unlocking(){return cap((this.s.t-this.s.lockAt)/.98)}
  get ice(){return cap((this.s.t-this.s.iceAt)/.88)}
  get iceTime(){return this.s.t-this.s.iceAt-iceContact}
  get phone(){return cap((this.s.t-this.s.phoneAt)/3.8)}
  get soda(){return cap((this.s.t-this.s.sodaAt+pushTime)/reachTime)}
  get peachOnShelf(){return this.s.peachOnShelf}
  get sharing(){return sharing(this.s)}
  get look(){const dt=this.s.t-this.lookAt;return dt<6 ? dt : undefined}
  get viewerRelease(){
    if(!this.lowered)return
    const elapsed=this.s.t-this.lowered.at
    if(elapsed<.17)return {look:this.lowered.look,elapsed}
  }
  get titleQuiet(){return this.s.mode==='turn' && !this.s.movedStar}
  get train(){return this.s.mode==='exit' ? this.s.modeT-LEAVING.rail : this.s.t-this.trainAt}
  get wind(){const {t,seed}=this.s;return cap(.31+.19*Math.sin(.42*t)+.12*Math.cos(.83*t+seed%29)+.43*Math.pow((1+Math.sin(t*.18))/2,6))}
  get sound():SoundState{
    const s=this.s
    const mode=s.mode
    const phase=mode==='scope'?'focus':mode==='echo'?'reprise':mode==='exit'?'empty':mode==='chord'||mode==='foot'?'return':mode
    const {music,effects,mute}=this.settings
    return {phase,age:s.age,part:s.part,t:s.t,seed:s.seed,place:this.place,sustain:this.pedal,walking:this.speed!==0,wind:this.wind,
      takingKnocks:mode==='piano' && tapping(s),preview:!!this.replay,previewUntil:this.replay?.until,
      memory:mode==='turn'&&s.selected>=0?this.memory:undefined,
      waitingForStar:this.titleQuiet,sequenceT:this.sequencing?(mode==='wide'?s.sequenceTime-this.program.wide:s.sequenceTime):undefined,
      angle:s.angle,scale:s.scale,voice:s.voice,observer:s.history.whistle,stone:outside(s)?witnessedStone(s):undefined,
      focus:focusLevel(s.wheel),music,effects,mute,roomT:s.inside?s.roomT:undefined,lookT:this.look,codaT:s.mode==='coda'?s.modeT:undefined}
  }
  drain(){const a=this.cues;this.cues=[];return a}
  say(text:string,duration=4.6) {
    const s=this.s
    s.notice={at:s.t,text,until:s.t+duration}
  }
  private caption(type:SoundCue,key?:number) {
    const s=this.s
    // Another fine turn still sounds. Leave time to read what happened
    // when the spiral cleared, especially the observer's falling whistle.
    if(type==='wheel'&&s.t<s.caption.until&&(s.caption.text===fx.clear||s.caption.text===fx.whistle))return
    const age=s.mode==='turn'&&s.voice<4?s.voice:s.age
    const text=type==='whistle'&&key===1?'[Two notes whistle back, rising]':
      type==='ice'&&this.pedal?'[Ice rattles and rings]':
      type==='soda'&&age===0?'[Two cans tumble out]':
      type==='radio'&&key!==undefined?'[Channel switch clicks]':
      type==='note'&&key===2&&age<3?'[Piano · A wavers]':
      type==='note'?'[Piano · '+pitches[key??2]+']':fx[type]
    if(text) s.caption={at:s.t,text,until:s.t+(type==='train'?5.2:type==='knock'?.68:1.9)}
  }
  private soundNow(type:SoundCue,options:Partial<Cue>={}) {
    this.cues.push({t:this.s.t,type,...options})
    this.caption(type,options.key)
  }
  private mark(kind:Mark,pose:Pose='stand',key?:number,at=this.s.t) {
    return record(this.s.history,this.s.age,this.place,kind,at,this.x,this.s.face,pose,key)
  }
  private switch(mode:Mode,cut=false) {
    this.fullAt=-Infinity
    const s=this.s
    this.stopPreview()
    this.strings.reset()
    s.mode=mode
    s.modeT=0
    this.zoom=undefined
    this.glide=undefined
    s.notice=silent()
    if(cut || mode==='foot'||mode==='turn')s.caption=silent()
    this.clearMotion()
    this.glance.reset()
    this.bench=false
    this.benchChoice=false
    this.serial++
    if(cut)this.cut++
    this.checkpoint++
  }
  private clearMotion() {
    this.aim=null
    this.aimTarget=undefined
    this.turnTo=undefined
    this.auto=0
    this.speed=0
    this.walkingKey=false
  }
  stopAuto(){this.clearMotion()}
  private release(silent=false) {
    if(!this.pedal)return
    this.pedal=false
    this.strings.dampers(false,this.s.t)
    if(!silent)this.soundNow('release')
  }
  private moveTo(x:number,inside:RoomName|null=null) {
    const s=this.s
    this.switch('walk',true)
    this.observerAt=Infinity
    this.answerAt=-Infinity
    this.lookAt=-Infinity
    this.lowered=undefined
    this.replyAt=this.offerAt=Infinity
    this.birdAt=this.flightAt=Infinity
    this.arrivedFrom=undefined
    s.friendX=Math.abs(x-A.dock)<260?x+66:x-62
    s.friendFace=1
    this.friendSpeed=0
    this.pattern=[]
    this.plan=[]
    s.pos=position(x)
    s.face=1
    s.inside=inside
    s.roomT=0
    s.rabbitAt=-100
    s.pageAt=-100
    s.phoneAt=-100
    s.sodaAt=-100
    s.sharingDrink=false
    s.peachOnShelf=false
    s.pullAt=s.iceAt=s.lockAt=-100
    s.spring=s.friendSpring=-100
    s.mounting=s.dismount=-100
    s.onBed=false
    s.ripples=[]
    s.stride=0
    s.tapeAt=-100
    this.footIndex=0
    this.release(true)
    this.resonance=0
  }
  /** Cut within this afternoon only. Manual or hands-free walking never calls this. */
  visit(destination:Destination) {
    if(this.s.retaking||!sideActions.has(this.s.mode))return
    const anchors={station:A.piano,motel:A.motel,lake:A.dock,ridge:A.overlook,dome:A.observatory,bench:A.bench}
    this.moveTo(anchors[destination])
    if(this.s.age===1 && destination==='dome')this.whistle()
  }
  linger(){
    const s=this.s,trip=outing(s)
    if(!trip)return
    if(trip.where==='motel'&&s.inside==='motel'){
      this.walkTo(A.bed)
      return
    }
    if(trip.where==='lake'){
      if(s.mode!=='duet'){
        this.visit('lake')
        this.switch('duet')
        // Wait for the offer or the answer to her earlier throw.
        // Never cast a stone on the visitor's behalf.
        if(s.history.exchange==='none')this.offerAt=s.t+3.3
        else this.replyAt=s.t+1.74
      }
      return
    }
    this.visit(trip.where)
    if(trip.where==='ridge')this.interact('overlook')
  }
  openRoom(room:RoomName) {
    const s=this.s
    if(s.mode!=='walk')return
    this.mark('door')
    this.moveTo(room==='motel'?179:this.lensSpot,room)
    this.soundNow('door')
    if(room==='motel' && s.age===0 && s.bounceCount===0) this.say('“He gets the pillow.”')
  }
  private leaveRoom() {
    if(!this.s.inside)return
    this.moveTo(this.s.inside==='motel'?A.motel:A.observatory)
    this.soundNow('door')
  }
  private sit() {
    const s=this.s
    s.pos=position(A.piano)
    s.face=1
    this.soundNow('bench')
    if(s.age===3&&!s.done) {
      s.echoPlan=[]
      s.echoStart=s.t+1.35
      s.echoCount=this.echoScheduled=0
      this.switch('echo')
    } else this.switch('piano')
  }
  private recordTape() {
    const s=this.s
    s.tape=true
    s.tapeAt=s.t
    this.plan.push({t:s.t+.539,type:'tape'})
    this.mark('tape','reach')
    this.checkpoint++
  }
  stopPreview() {
    if(!this.replay)return
    this.plan=this.plan.filter(q=>!q.preview)
    this.replay=undefined
    this.s.caption=silent()
  }
  playTape(track:Take,previous=false) {
    const s=this.s
    if(this.autoPattern||s.retaking&&s.retaking!==track||previous&&!s.retaking)return
    const notes=listenTo(s,track,previous)
    if(!notes.length)return
    this.fullAt=-Infinity
    this.stopPreview()
    const at=s.t+.22,total=notes.length
    this.replay={track,previous,until:at+notes.at(-1)!.at+.84,count:0,total}
    this.plan.push(...notes.map((n,i)=>({
      type:track==='play'?'note' as const:'knock' as const,t:at+n.at,key:n.key,preview:true,
      ...(track==='play'?{firstNote:i===0}:{knockIndex:i,knockTotal:total})
    })))
    s.notice=silent()
  }
  retake(track:Take|'') {
    const s=this.s
    if(!atTape(s)||this.autoPattern||track==='play'&&s.taps.length<s.tapCount)return
    this.stopPreview()
    this.fullAt=-Infinity
    prepare(s,track)
    s.caption=s.notice=silent()
    this.strings.reset()
    this.checkpoint++
    this.serial++
  }
  keepTake(){
    if(!commitTake(this.s))return
    this.stopPreview()
    this.checkpoint++
    this.serial++
  }
  finishPhrase() {
    const s=this.s
    if(!canFinish(s)||s.retaking||this.preview)return
    s.history.kept=recordedNotes(s.history)
    this.fullAt=s.t
    this.checkpoint++
  }
  private knock(at:number,played=false) {
    const s=this.s,hits=contacts(s),total=patternSize(s)
    if(hits.length>=total)return
    if(!played) this.soundNow('knock',{t:at,knockIndex:hits.length,knockTotal:total})
    else this.caption('knock')
    s.struck=at
    if(!s.retaking)this.mark('knock','knock',undefined,at)
    hits.push(at)
    if(hits.length===total) {
      if(!s.retaking)s.history.knocks=intervals(hits)
      this.pattern=[]
    }
    this.checkpoint++
  }
  private autoKnock() {
    const s=this.s
    if(!s.tape)this.recordTape()
    const count=contacts(s).length,total=patternSize(s)
    if(count===total||this.autoPattern)return
    this.stopPreview()
    const first=Math.max(s.t+.16,s.tapeAt+1.16)
    const taps=total===5?[0,.25,.87,1.09,1.39]:[0,.21,.83]
    this.pattern=taps.slice(count).map(offset=>first+(offset-taps[count]))
    this.pattern.forEach((t,i)=>this.plan.push({t,type:'knock',group:'assist',knockIndex:count+i,knockTotal:total}))
  }
  key(key?:number) {
    const s=this.s
    if(s.mode!=='piano')return
    this.stopPreview()
    if(s.age===0 && !s.tape){this.recordTape();return}
    if(tapping(s)) {
      if(!this.autoPattern){
        if(s.t-s.tapeAt<.535) {
          const pending=this.plan.find(q=>q.type==='tape')
          if(pending&&!pending.queued){
            this.plan=this.plan.filter(q=>q!==pending)
            this.soundNow('tape',{strength:.3})
          }
        }
        this.knock(this.s.t)
      }
      return
    }
    const trial=s.retaking==='play'
    const note=key??melodyKeys[(trial?s.draft.length:s.cursor)%melodyKeys.length]
    if(!Number.isInteger(note)||note<0||note>7)return
    if(!trial)s.cursor=(s.cursor+1)%melodyKeys.length
    this.strings.strike(note,s.t,this.pedal)
    s.pressed=note
    s.played=s.t
    this.soundNow('note',{key:note})
    if(trial) {
      if(writingNotes(s)){
        s.draft.push(s.t)
        s.draftKeys.push(note)
      }
    } else {
      s.noteCount++
      this.mark('play','play',note)
      if(writingNotes(s)){
        s.history.keys.push(note)
        if(!writingNotes(s))this.fullAt=s.t
      }
    }
    this.checkpoint++
  }
  // Leave the low step to the younger visitor. The adult shows where
  // to point, the child turns the wheel.
  private get lensSpot() {return this.s.age===2?A.besideLens:A.lens}
  private focus() {
    this.s.pos=position(this.lensSpot)
    this.s.face=1
    this.switch('scope')
  }
  private whistle(answer=false) {
    const s=this.s
    const eye=A.observatory-158
    if(answer) {
      if(s.t-this.answerAt<1.28)return
      s.face=this.x<eye?1:-1
      this.answerAt=Math.max(s.t+.16,s.whistledAt+1.33)
      this.plan.push({t:this.answerAt,type:'whistle',key:1,pan:-s.face*.12,group:'answer'})
      this.observerAt=this.answerAt+1.71
    } else {
      s.whistledAt=s.t+.16
      this.plan.push({t:s.whistledAt,type:'whistle',pan:this.x<eye?.21:-.21,group:'observer'})
      this.observerAt=s.t+24+((s.seed+Math.floor(s.t))%19)
    }
  }
  private startDuet() {
    const s=this.s
    this.switch('duet')
    s.pos=position(A.dock)
    s.face=1
    if(s.age===2 && !s.met) {
      s.met=true
      s.pointed=true
      this.say('“See that smudge?”',2.4)
      this.mark('look','look')
      this.offerAt=s.t+5.5
    } else this.cast()
  }
  private cast(other=false) {
    const s=this.s
    if(!other&&(s.t-s.thrown<1.35 || s.t-s.returned<.82))return
    const x=(other?485:452)+((s.seed%901+Math.floor(s.t*10))%(other?41:59))
    const start=s.t+.78
    s.ripples.push({x,at:start,by:other?'friend':'self',held:this.pedal})
    if(s.ripples.length>14)s.ripples.shift()
    this.plan.push({t:start,type:other?'reply':'cast',pan:other?.47:.29})
    if(other) {
      s.returned=s.t
      this.mark('reply','throw')
      this.replyAt=Infinity
    } else {
      s.thrown=s.t
      this.mark('cast','throw')
      s.history.casts++
      if(s.age===2) {
        this.offerAt=Infinity
        this.replyAt=s.t+1.74
        s.history.exchange=['watched','both'].includes(s.history.exchange)?'both':'joined'
      }
    }
    this.checkpoint++
  }
  private stopBy(target:Target) {
    const eye=A.observatory-158
    if(target==='lens')return this.lensSpot
    if(target==='observer')return eye+(this.x<eye?-55:55)
    if(target==='tree')return A.tree+(this.x<=A.tree?-38:38)
    return approach[target]
  }
  private interact(target=this.target) {
    const s=this.s
    this.clearMotion()
    if (this.bench){this.bench=false;return}
    if(target!==undefined) {
      const spot=this.stopBy(target)
      if(spot!==undefined&&Math.abs(this.x-spot)>2){
        this.walkTo(spot,target)
        return
      }
    }
    switch(target) {
      case 'piano': this.sit();break
      case 'phone':
        if(this.phone<1)return
        if(Math.abs(this.x+4)>.01){this.walkTo(-4,'phone');return}
        s.face=1
        s.phoneAt=s.t
        this.plan.push({t:s.t+.59,type:'phone',group:'phone'})
        break
      case 'soda':
        if(this.soda<1||s.sharingDrink)return
        if(Math.abs(this.x-54)>.01){this.walkTo(54,'soda');return}
        s.face=1
        s.sodaAt=s.t+pushTime
        s.sharingDrink=s.age===2
        break
      case 'tree':s.face=this.x<A.tree?1:-1;this.say(quotes.tree[s.age]);this.mark('look','look');break
      case 'bench':
        this.soundNow('bench')
        this.mark('bench','sit')
        s.pos=position(A.bench)
        this.bench=true
        s.benchAt=s.t
        if(completed(s)) this.benchChoice=true
        else this.say(s.age===0&&!tapping(s)?notesLeft(s)+' at the piano before the train.':quotes.wait[s.age])
        break
      case 'motel':
        if(!s.keyLoose) {
          s.pos=position(A.motel)
          s.face=1
          s.lockAt=s.t
          s.keyLoose=true
        } else {
          // A second tap can finish the turn before the hand animation.
          if(s.t<s.lockAt+keyContact)this.soundNow('key')
          this.openRoom('motel')
        }
        break
      case 'observatory':this.openRoom('observatory');break
      case 'observer':this.whistle(true);break
      case 'lens':this.focus();break
      case 'door':this.leaveRoom();break
      case 'notes':
        if(s.t-s.pageAt<1.25)return
        s.pos=position(458)
        s.face=1
        s.pageAt=s.t
        this.say('M31  ·  Look a little to the side of it.')
        this.plan.push({t:s.t+.28,type:'page'})
        break
      case 'tv':
        if(s.t-s.pageAt<.45)return
        s.pos=position(161)
        s.face=-1
        s.pageAt=s.t
        s.channel=(s.channel+1)%4
        this.plan.push({t:s.t+.2,type:'radio',key:s.channel})
        break
      case 'lamp':
      case 'ice':
        if(this.pull<1||this.ice<1)return
        s.pos=position(approach[target]!)
        s.face=1
        if(target==='lamp')s.pullAt=s.t
        else s.iceAt=s.t
        break
      case 'bed':
        if(s.roomT-s.spring<.86 || s.roomT-s.dismount<.36)return
        const transfer=s.onBed?0:.36
        if(!s.onBed)s.mounting=s.roomT
        s.pos=position(A.bed)
        if(s.age===2)s.face=1
        s.spring=s.roomT+transfer
        s.onBed=true
        s.bounceCount++
        s.history.bounces++
        this.mark('bounce','bounce').contact=transfer
        this.plan.push({t:s.t+transfer,type:'bounce',pan:s.age===2?-.15:0})
        if(s.age===2)this.plan.push({t:s.t+transfer+jumpDelay,type:'bounce',pan:.38,gain:.67})
        if(s.bounceCount===1)this.say(quotes.bed[s.age],2.3)
        break
      case 'dock':this.startDuet();break
      case 'overlook':
        if(Math.abs(this.x-A.overlook)>.01){this.walkTo(A.overlook,'overlook');return}
        s.pos=position(A.overlook)
        s.face=1
        // A second look buys time at the glass. Keep the eyecup at
        // her eye if it is already there.
        this.lookAt=s.t-viewerPhase(this.look??0)
        this.lowered=undefined
        const again=s.age===3&&s.history.traces.some(q=>q.age===0&&q.house)
        this.say(again?'“Little red socks again.”':quotes.ridge[s.age])
        this.mark('look','look').house=true
        break
      default:this.mark('rest','listen');break
    }
    this.checkpoint++
  }
  dismissChoice(){this.benchChoice=false}
  private nextAge() {
    const s=this.s
    if(!completed(s)||s.part>=4||!sideActions.has(s.mode))return
    this.mark('leave')
    this.moveTo(A.piano)
    if(s.age===3){this.switch('exit');return}
    this.arrivedFrom={age:s.age,time:s.chapterT}
    s.age=(s.age+1) as Age
    s.part=s.age
    s.chapterT=0
    s.keyLoose=false
    s.shadeOff=false
    s.bounceCount=0
    s.cursor=0
    s.arc=0
    s.focused=false
    s.wheel=.08
    s.pos=position(s.age===3?238:A.piano)
    if(s.age===3)s.face=-1
    this.trainAt=-100
    this.say(quotes.start[s.age],7.3)
    s.notice.at+=this.settings.reduced?.22:1.52
  }
  private toTask() {
    const s=this.s
    if(s.mode==='turn') {
      this.recenter()
      this.widen()
    } else if(s.mode==='wide') {
      this.recenter()
      s.angle=1
      s.scale=1
      s.age=0
      s.pos=position(A.piano)
      s.face=1
      s.inside=null
      this.plan=[]
      this.release(true)
      s.stopSound=s.earlyPedal=false
      s.questionUntil=s.t+3.55
      this.switch('foot',true)
      this.resonance=0
    } else if(s.mode==='coda') {
      // The accessible last-chord shortcut seeks on the same transport.
      s.modeT=Math.max(s.modeT,codaDuration-3.75)
    } else if(s.mode==='echo') {
      if(canShorten(s)) {
        // A contact in Web Audio's short lookahead has already been promised.
        // Keep it and compress only the part the player hasn't heard yet.
        const all=knockTimes(s)
        const fixed=all.slice(0,this.echoScheduled)
        const rest=all.slice(this.echoScheduled)
        const gaps=rest.map((t,i)=>t-(rest[i-1]??s.t))
        const times=rhythm(gaps,3).slice(1)
        s.echoPlan=fixed.concat(times.map(t=>s.t+.2+t))
      }
    } else if (sideActions.has(s.mode)) {
      if(completed(s)){this.nextAge();return}
      if(s.age===1){
        this.moveTo(A.lens,'observatory')
        this.focus()
      } else if(s.age===2){
        this.visit('lake')
        this.startDuet()
      } else {
        this.visit('station')
        this.sit()
      }
    }
  }
  private widen() {
    const s=this.s
    this.plan=[]
    s.angle=1
    s.scale=0
    s.voice=voiceIds(s)[4]??3
    s.part=5
    s.chapterT=0
    s.selected=-1
    this.switch('wide')
    this.voiceCue()
  }
  private recenter() {
    this.s.pos=position(0)
    this.clearMotion()
    this.cut++
  }
  private voiceCue() {
    const s=this.s
    if(s.mode==='wide'&&!s.heardVoices.includes(s.voice))s.heardVoices.push(s.voice)
    s.caption=silent()
    if(s.voice===4)this.soundNow('whistle',{pan:-.36})
    else if(s.voice===5)this.soundNow(witnessedStone(s)??'trace',{pan:.38})
    else this.soundNow('trace',{key:[2,4,3,0][s.voice],strength:.55})
    if(s.voice<4)s.caption={at:s.t,until:s.t+2.2,text:'['+voiceName(s,s.voice)+']'}
    s.inspect=0
  }
  listen(voice:number) {
    const s=this.s
    if(!this.browsing||!voiceIds(s).includes(voice))return
    this.glide=undefined
    if(s.selected>=0)this.cut++
    // Once a listener acts on the hint, make room for the line they chose.
    s.notice=silent()
    s.voice=voice
    s.selected=-1
    this.plan=[]
    this.voiceCue()
    this.checkpoint++
  }
  private nextVoice(){
    const voices=voiceIds(this.s)
    this.listen(voices[(voices.indexOf(this.s.voice)+1)%voices.length])
  }
  /** Direct touch and the cassette read the same visit. Start with the
   * gesture she's making, then let a second touch recall another one. */
  remember(age:number) {
    const s=this.s
    if(!this.browsing||s.mode!=='turn'||s.angle<.5||age<0||age>3)return
    const priority=['knock','focus',witnessedStone(s)??'rest','knock'][age]
    const seen=threads(s.history).map(q=>q.mark).filter(q=>q.age===age)
    if(!seen.length){this.listen(age);return}
    seen.sort((a,b)=>Number(b.kind===priority)-Number(a.kind===priority))
    this.follow(seen[(seen.indexOf(s.history.traces[s.selected])+1)%seen.length])
  }
  follow(mark:Trace) {
    if(!this.browsing)return
    this.glide=undefined
    this.playMoment(mark)
  }
  private playMoment(mark:Trace,elapsed=0){
    const s=this.s
    if(s.mode!=='turn')return
    const index=s.history.traces.indexOf(mark)
    if(index<0)return
    if(!this.sequencing&&this.selection?.age!==mark.age){
      this.focusedAt=s.t
      if(s.selected>=0)this.cut++
    }
    if(Math.abs(this.x)>5)this.recenter()
    s.notice=silent()
    this.memory++
    s.selected=index
    if(!s.heardMoments.includes(index))s.heardMoments.push(index)
    s.caption=silent()
    s.voice=mark.age
    s.angle=Math.max(.72,s.angle)
    s.movedStar=s.opened=true
    s.inspect=elapsed
    this.plan=[]
    this.queueMoment(mark,false)
    this.checkpoint++
  }
  private queueMoment(mark:Trace,resuming:boolean){
    const s=this.s, start=s.t-s.inspect
    // An interrupted playback keeps its place. A saved attack has already
    // sounded, but any later notes in this phrase are still to come.
    const cue=(type:SoundCue,options:Partial<Cue>={})=>{
      if(!resuming)this.soundNow(type,{...options,t:start})
    }
    if(mark.kind==='knock'){
      const beats=rhythm(s.history.knocks)
      cue('knock',{knockIndex:0,knockTotal:beats.length})
      for(let i=1;i<beats.length;i++)this.plan.push({t:start+beats[i],type:'knock',knockIndex:i,knockTotal:beats.length})
    } else if(mark.kind==='play') {
      keyTimes(s.history,mark).forEach((q,i)=>this.plan.push({t:start+q.at,type:'note',key:q.key,firstNote:i===0}))
    } else if(mark.kind==='bounce') {
      for(const at of bounceTimes(s.history,mark))this.plan.push({t:start+at,type:'bounce',gain:.72})
    } else if(mark.kind==='collar') {
      this.plan.push({t:start+collarBeat,type:'collar',pan:mark.face*.29})
    } else if(mark.kind==='reply'||mark.kind==='offer') {
      cue(mark.kind)
    } else if(mark.kind==='focus')cue('clear')
    else if(mark.kind==='walk') {
      const contacts=stepTimes(s.history,mark)
      for(const step of contacts)this.plan.push({t:start+step.at,type:'step',ground:step.ground,pan:step.pan,gain:.81,group:'path'})
      // A v1 or early v2 save knows its surface, but no individual times.
      if(!contacts.length)cue('step',{ground:mark.place==='motel'?'carpet':trailAt(s.seed,mark.age,mark.x).ground})
    }
    else cue('trace',{strength:.42})
    if(resuming)this.plan=this.plan.filter(q=>q.t>s.t)
  }
  get stops(){return this.browsing?this.program.stops:[]}
  get currentStop(){
    if(!this.browsing)return -1
    const {platform,stops}=this.program
    if(this.s.mode==='wide'){
      let closest=platform
      for(let i=platform+1;i<stops.length;i++){
        if(Math.abs(stops[i].scale!-this.s.scale)<Math.abs((stops[closest].scale??0)-this.s.scale))closest=i
      }
      return closest
    }
    const active=stops.findIndex(q=>q.mark?this.selection===q.mark:!this.selection&&q.age===this.s.voice)
    return active<0?platform:active
  }
  seek(index:number){
    const s=this.s,q=this.stops[index]
    if(!q)return
    this.clearMotion()
    this.zoom=undefined
    s.pos=position(0)
    s.notice=silent()
    s.angle=1
    if(q.scale!==undefined){
      if(s.mode==='turn')this.widen()
      this.cut++
      this.setScale(q.scale)
      this.checkpoint++
      return
    }
    if(s.mode==='wide')this.back()
    if(q.mark)this.follow(q.mark)
    else if(q.age!==undefined)this.listen(q.age)
    else {
      // A voice without a gesture also has a stop. Leave that voice
      // when the thumb returns to the whole platform.
      if(s.selected>=0)this.back()
      s.voice=this.program.memories.at(-1)?.mark.age??3
      s.caption=silent()
      this.checkpoint++
    }
  }
  replayTurn(){
    if(!this.browsing)return
    const s=this.s
    this.plan=[]
    this.release(true)
    s.pos=position(0)
    s.part=4
    s.chapterT=s.scale=s.angle=0
    s.voice=3
    s.movedStar=s.opened=s.reached=false
    s.selected=-1
    this.switch('turn',true)
  }
  private thread() {
    const s=this.s
    const items=threads(s.history)
    if(!items.length)return
    const previous=items.findIndex(a=>a.mark===s.history.traces[s.selected])
    this.follow(items[(previous+1)%items.length].mark)
  }
  private lastPress() {
    const s=this.s
    if(s.mode!=='foot')return
    // A quick tap during the change of frame is still an answer. Let the
    // question arrive and stay readable, with no second press required.
    if(s.modeT<1.2){
      s.earlyPedal=true
      this.checkpoint++
      return
    }
    s.earlyPedal=false
    this.switch('chord')
    this.pedal=true
    this.soundNow('pedal')
    this.plan.push({t:s.t+.125,type:'chord'})
  }
  private back() {
    const s=this.s
    if(s.retaking)return
    if(s.mode==='turn' || s.mode==='wide') {
      s.caption=silent()
      if(s.selected>=0){s.selected=-1;this.plan=[];this.cut++;return}
      if(s.mode==='wide'){s.part=4;s.scale=0;s.angle=1;s.voice=3;this.switch('turn',true)}
      this.recenter()
      return
    }
    if(s.mode==='walk'){
      if(this.bench){this.bench=false;this.benchChoice=false}
      else if(s.inside)this.leaveRoom()
      return
    }
    if(s.mode==='piano'||s.mode==='duet'||s.mode==='scope'){
      this.plan=this.plan.filter(q=>q.group!=='assist')
      this.pattern=[]
      if(s.age===0&&s.mode==='piano')s.rabbitAt=s.t
      this.switch('walk')
      this.release()
      if(s.age===0 && this.x===A.piano && s.noteCount>0 && !s.askedToJump && !s.bounceCount){
        s.askedToJump=true
        this.birdAt=s.t
        this.say('“Can I jump on the motel bed? Just once?”',4.8)
      }
    }
  }
  helpText(device:Device){
    if(this.sequencing)return 'Your moments are playing in order. When the view settles, you can go back to any of them.'
    return this.guiding?'Let the sky turn, or drag to turn it yourself.':
      hint(this.s,this.settings.toggle,device)
  }
  showHint(device:Device='keyboard'){
    if(this.sequencing)return
    this.say(this.helpText(device),8)
    this.instruction=this.s.notice
  }
  // Retire only the requested help. The character may have spoken since.
  refreshHint(device:Device='keyboard'){
    if(this.instruction!==this.s.notice||this.s.t>=this.s.notice.until)return
    if(this.helpText(device)!==this.s.notice.text)this.s.notice=silent()
  }
  action(a:Action) {
    const s=this.s
    if(this.sequencing)return
    if(a==='lift'){if(s.mode!=='chord' && !this.settings.toggle)this.release();return}
    if(a==='hint'){this.showHint();return}
    if((a==='again'||a==='act') && s.mode==='credits') {
      this.moveTo(0)
      s.part=4;s.age=3;s.angle=1;s.scale=0;s.voice=0;s.selected=-1
      this.switch('turn')
      return
    }
    if(s.mode==='foot' && (a==='pedal'||a==='assist')){this.lastPress();return}
    if(this.busy)return
    if(s.mode==='turn'&&!s.reached&&a!=='act'&&a!=='near'&&a!=='far')return
    if(this.glide&&a!=='pedal'){
      this.glide=undefined
      if(a==='act')return
    }
    if(a==='pedal'){
      if(this.pedal && this.settings.toggle){this.release();return}
      if(!this.pedal){
        this.pedal=true
        this.strings.dampers(true,s.t)
        this.soundNow('pedal',{strength:outside(s)?.2:.67})
        if(!outside(s))this.mark('hold',s.mode==='piano'?'play':'stand')
      }
      return
    }
    if(s.retaking&&(a==='back'||a==='next'||a==='home'||a==='auto'))return
    if(a==='back'){this.back();return}
    if(a==='home'){
      if(outside(s)){
        if(s.selected>=0){s.selected=-1;this.plan=[]}
        this.recenter()
      }else this.visit('station')
      return
    }
    if(a==='next'){this.toTask();return}
    if(a==='auto'){
      if(this.auto){this.clearMotion();return}
      if(s.inside){this.leaveRoom()}
      if(!walking(s))this.back()
      if(!walking(s))return
      this.bench=false
      this.aim=null
      this.strollingAt=s.t
      this.auto=s.face
      return
    }
    if(a==='assist' && s.mode==='piano' && tapping(s)){this.autoKnock();return}
    if(a==='near'||a==='far'){this.rotate((a==='near'?-1:1)*.2);return}
    if(a==='other' && outside(s)){this.nextVoice();return}
    switch(s.mode) {
      case 'piano': this.key();break
      case 'scope': {
        // A thumb often lands once more as the spiral clears. Rock the
        // fine adjustment against the stop. Step back leaves the eyepiece.
        const gap=lensCenter-s.wheel
        this.rotate(a==='assist'?gap:Math.abs(gap)<.001?-.045:cap(gap,-.14,.14))
        break
      }
      case 'duet':this.cast();break
      case 'walk':this.interact();break
      case 'turn':
        if(!s.reached&&!this.settings.reduced)this.beginTurn(false)
        else if(!s.reached||s.angle<.5)this.rotate(.25)
        else this.thread()
        break
      case 'wide':this.nextVoice();break
    }
  }
  private beginTurn(down:boolean){
    const s=this.s
    this.clearMotion()
    s.notice=silent()
    this.orient(Math.max(.018,s.angle))
    this.glide={at:s.t,from:s.angle,down}
    this.checkpoint++
  }
  private openYears(dt:number,axes:Axes){
    const {s,glide}=this
    if(!glide)return false
    const held=axes.horizontal
    if(this.settings.reduced||axes.travel||axes.vertical||held&&(!glide.down||held<0||s.t-glide.at>.36)){
      this.glide=undefined
      return false
    }
    if(held){
      // Match direct control while there is still a finger on the key.
      this.orient(s.angle+held*dt*.158)
      glide.from=s.angle
      return true
    }
    glide.down=false
    const t=s.t-glide.at
    this.orient(glide.from+(1-glide.from)*ease(t/passage.bars[4]))
    return true
  }
  private startSequence(){
    const s=this.s
    this.glide=undefined
    this.clearMotion()
    this.release(true)
    this.plan=[]
    s.pos=position(0)
    s.angle=1
    s.opened=s.movedStar=true
    s.selected=-1
    s.notice=silent()
    s.caption=silent()
    s.sequenceTime=0
    this.serial++
    this.checkpoint++
  }
  private advanceSequence(dt:number){
    const s=this.s,{memories,wide,end}=this.program
    const t=s.sequenceTime+=dt
    if(t<wide){
      const q=memories[currentMemory(this.program,t)]
      if(q&&q.mark!==this.selection)this.playMoment(q.mark,t-q.at)
      return
    }
    if(s.mode==='turn')this.widen()
    const scale=pullback(t-wide,this.settings.reduced)
    if(this.settings.reduced&&scale!==s.scale)this.cut++
    s.scale=scale
    if(t>=end){
      s.scale=1
      s.reached=true
      s.sequenceTime=-1
      this.serial++
      this.checkpoint++
    }
  }
  private orient(angle:number){
    const s=this.s
    s.movedStar=true
    if(angle<.48&&s.selected>=0){
      s.selected=-1
      s.caption=silent()
      this.plan=[]
    }
    s.angle=cap(angle)
    if(!s.reached&&s.angle===1)this.startSequence()
    if(s.selected<0)s.voice=cap(Math.floor((1-s.angle)*4),0,3)
  }
  firstTurn(direction:number,magnifier=false) {
    if(this.sequencing)return
    if(this.titleQuiet&&direction>0&&!this.settings.reduced){this.beginTurn(true);return}
    // A tap of a magnifier visits the next scale. Holding the button
    // continues the journey. A drag or the stick can still stop between.
    if(magnifier&&this.s.mode==='wide'&&!this.settings.reduced){
      const from=this.s.scale
      const motion=this.zoom&&(this.zoom.to-from)*direction>0?this.zoom:undefined
      const to=cap((motion?.to??from)+direction*.2)
      if(to===motion?.to)return
      const duration=Math.max(.25,Math.abs(to-from)*5.5)
      // 1.5 is the peak slope of a single tap. Keep the speed bounded
      // even when the last fraction of the view is very short.
      const slope=motion?cap(zoomSpeed(motion,this.s.t)*duration/(to-from),0,1.5):0
      this.zoom=to===from?undefined:{from,to,at:this.s.t,duration,slope}
    }else if(this.settings.reduced){
      this.walkingKey=true
      this.rotate(direction*(this.s.mode==='scope'?.14:.2))
    }else this.rotate(direction*.018)
  }
  rotate(amount:number) {
    const s=this.s
    if(this.sequencing||!Number.isFinite(amount)||amount===0)return
    if(s.mode==='scope'){
      const before=s.wheel
      s.wheel=cap(s.wheel+amount)
      s.wheelAt=s.t
      if(s.t-this.lastWheelSound>.14 && Math.abs(s.wheel-before)>0){
        this.soundNow('wheel',{strength:.36});this.lastWheelSound=s.t
      }
      if(inFocus(s) && !s.focused) {
        s.focused=true
        if(s.age===1)this.whistle()
        this.mark('focus',s.age===2?'point':'turn')
        this.soundNow('clear')
        this.checkpoint++
      }
      if(this.pedal&&s.focused)s.arc=cap(s.arc+Math.abs(s.wheel-before)*3.5)
    } else if(s.mode==='turn'){
      this.glide=undefined
      this.orient(s.angle+amount)
    } else if(s.mode==='wide'){
      this.zoom=undefined
      this.setScale(s.scale+amount)
    }
  }
  private setScale(value:number){
    const s=this.s
    s.scale=cap(value)
  }
  walkTo(x:number,id?:Target,turnTo?:1|-1) {
    if(this.s.retaking||!Number.isFinite(x)||!(sideActions.has(this.s.mode)||this.browsing))return
    if(this.s.mode!=='walk'&&!outside(this.s))this.back()
    this.glide=undefined
    this.auto=0
    this.bench=false
    this.aim=(id&&this.stopBy(id))??x
    this.aimTarget=id
    this.turnTo=turnTo
  }
  private move(dt:number,axes:Axes) {
    const s=this.s
    const late=outside(s)
    const axis=cap(late?axes.travel+axes.vertical:axes.travel+axes.horizontal,-1,1)
    const manual=Math.abs(axis)>.001 && !this.aimTarget && !s.retaking
    if(manual) {
      this.aim=null
      this.auto=0
      this.bench=false
      if(s.mode==='piano'||s.mode==='duet')this.back()
    }
    const before=this.x
    let footprint:Footprint|undefined
    let delta=0
    if(walking(s)){
      const diff=this.aim===null?0:this.aim-before
      const direction=manual?axis:this.auto||Math.sign(diff)
      if(direction) {
        // Small changes of pace in longer hands-free stretches. Manual
        // motion stays exact. The soles, cloth and footsteps all use delta.
        const way=this.auto&&!late ? 1+.046*Math.sin(s.t*.183+s.age)+.037*Math.cos(s.t*.39+s.seed%13)
          +.056*Math.sin(s.stride*Math.PI*2)*Math.sin(s.t*.26) : 1
        const px=(late?58:walkingSpeed[s.age])*(this.auto ? this.settings.speed*.8*way:1)
        delta=direction*dt*px
        if(this.aim!==null && Math.abs(diff)<Math.abs(delta))delta=diff
        if(s.inside)delta=cap(before+delta,24,601)-before
        if(s.onBed) {
          if(s.roomT-s.spring<.74)delta=0
          else {s.onBed=false;s.dismount=s.roomT;this.plan.push({t:s.t+.35,type:'step',gain:.58})}
        }
        if(delta)s.face=delta<0?-1:1
      }
    }
    this.speed=dt?delta/dt:0
    if(delta) {
      const look=s.t-dt-this.lookAt
      if(look>=0&&look<viewerEnd)this.lowered={at:s.t-dt,look}
      this.lookAt=-Infinity
      if(s.t<this.answerAt-.1) {
        this.plan=this.plan.filter(q=>q.group!=='answer')
        this.answerAt=-Infinity
        this.observerAt=s.t+25
      }
      if(s.t-s.pullAt<pullContact)s.pullAt=-100
      if(this.iceTime<0)s.iceAt=-100
      if(s.t-dt<s.lockAt+keyContact)s.keyLoose=false
      s.lockAt=-100
      if(this.phone<1){
        s.phoneAt=-100
        this.plan=this.plan.filter(q=>q.group!=='phone')
      }
      if(s.sodaAt>s.t-dt){
        s.sodaAt=-100
        s.sharingDrink=false
      }
      if(s.sharingDrink && s.t-dt-s.sodaAt<sipStart)s.sharingDrink=false
      translate(s.pos,delta)
      if(late){
        if(s.mode==='turn')s.movedStar=true
        s.history.distances[s.part]+=Math.abs(delta)
        if(s.selected>=0&&Math.abs(this.x)>=130) {
          s.selected=-1
          s.caption=silent()
          this.plan=[]
        }
      }
      const stride=Math.abs(delta)/strideLength[s.age]
      s.stride+=stride
      if(Math.floor(s.stride*2)!==this.footIndex){
        this.footIndex=Math.floor(s.stride*2)
        if(!late && s.t-this.lastStep>.17){
          this.lastStep=s.t
          const ground=s.inside==='motel'?'carpet':s.inside?'wood':trailAt(s.seed,s.age,this.x).ground
          footprint={at:s.t,ground}
          const soft=this.auto?1-ease((s.t-this.strollingAt)/32)*(.23+.07*Math.sin(s.t*.217)):1
          this.soundNow('step',{ground,strength:soft*(.52+.15*Math.sin(this.footIndex*8+s.seed))})
        }
      }
      if(!late && this.place==='trail' && this.trailCell!==s.pos.segment) {
        this.trailCell=s.pos.segment
        const cue=trailAt(s.seed,s.age,this.x).cue
        if(cue&&s.t-this.lastCall>9){this.lastCall=s.t;this.soundNow(cue,{pan:s.face*.36,strength:.52})}
      }
    }
    if(s.part<4 && s.mode!=='exit') {
      const lensPose=s.age!==2?'turn':s.modeT<2.2?'point':'stand'
      const pose=delta?'walk':this.bench?'sit':s.mode==='scope'?lensPose:s.mode==='walk'||s.mode==='duet'?'stand':'sit'
      track(s.history,s.age,this.place,s.t-dt,dt,before,this.x,s.face,pose,footprint)
    }
    if(this.aim!==null && Math.abs(this.x-this.aim)<.01){
      const target=this.aimTarget
      if(this.turnTo)s.face=this.turnTo
      this.clearMotion()
      if(target)this.interact(target)
    }
  }
  /** The child knows the way onto the dock. Elsewhere, wait for the walker
   * to get a little way ahead, even after a reversal. */
  private shareDrink(previous:number){
    const s=this.s
    // An old save can have a much more distant walking companion.
    // They have to reach the tray before they can take the drink.
    if(s.friendX!==traySpot){s.sharingDrink=false;return}
    if(previous<s.sodaAt+sipStart)this.say(quotes.soda[2],2.65)
    const pan=cap((traySpot-this.x)/300-.18,-.7,.7)
    for(const [type,at] of drinkCues) {
      const t=s.sodaAt+at
      if(previous<t&&s.t>=t) {
        if(type==='tray')s.peachOnShelf=true
        this.soundNow(type,{t,pan})
      }
    }
  }
  private accompany(dt:number){
    const s=this.s
    if(s.age!==2||s.inside)return
    const x=this.x
    const lead=s.mode==='duet'||Math.abs(x-A.dock)<510
    let target=s.friendX
    // Leave space in front of the slot. Once the child reaches for
    // their drink the player can leave them to finish on their own.
    const waiting=s.sharingDrink || (this.aimTarget==='soda' && Math.abs(x-54)<128)
    if(waiting)target=traySpot
    else if(lead)target=x+66
    else if(Math.abs(x-s.friendX)>60)target=x+Math.sign(s.friendX-x)*60
    else {
      // Leave room for two people when a short return walk ends right
      // beside the child. Step over early if we can see where it will end.
      const to=this.aim
      const settle=to!==null&&Math.abs(to-x)<48&&(to-s.friendX)*(x-s.friendX)>=0
      const end=settle?to:x
      const gap=s.friendX-end
      if((settle||!this.speed)&&Math.abs(gap)<48)
        target=end+(Math.sign(gap)||s.face)*48
    }
    // If they arrive from the dome the child stops on the far side
    // of the viewer, clear of her hand on the brass wheel. Coming up
    // the hill, there's room just behind her. Slow down ahead of the
    // post and drift back into step if she walks straight through.
    const dxGlass=x-A.overlook
    const approaching=this.aimTarget==='overlook'
    const watching=approaching||Math.abs(dxGlass)<.01
    if(watching){
      const right=approaching?s.friendX>x:s.friendX>A.overlook+18
      target=A.overlook+(right?100:-60)
    }else if(dxGlass>-48&&dxGlass<62&&s.friendX>x){
      target=Math.max(target,A.overlook+100+Math.min(dxGlass,0)*2)
    }
    const error=target-s.friendX
    if(waiting && Math.abs(error)<.45 && Math.abs(this.friendSpeed)<5) {
      s.friendX=traySpot
      s.friendFace=-1
      this.friendSpeed=0
      return
    }
    // Leave enough boardwalk to brake before the hand meets the tray.
    // A reversal can start with the child travelling at full speed.
    const close=waiting||watching
    const accel=close?760:390
    const stop=close?Math.sqrt(2*accel*Math.abs(error)+(accel*dt*.5)**2)-accel*dt*.5:127
    const limit=Math.min(close?142:127,stop)
    const desired=cap(error*(close?15:8),-limit,limit)
    this.friendSpeed+=cap(desired-this.friendSpeed,-dt*accel,dt*accel)
    if(Math.abs(error)<.25&&Math.abs(this.friendSpeed)<1.6)this.friendSpeed=0
    const dx=this.friendSpeed*dt
    s.friendX+=dx
    s.friendStride=(s.friendStride+Math.abs(dx)/58)%1
    if(Math.abs(this.friendSpeed)>6)s.friendFace=this.friendSpeed>0?1:-1
    else if(s.mode==='duet'||s.mode==='piano')s.friendFace=1
    else s.friendFace=s.friendX<x?1:-1
  }
  private returning(dt:number) {
    const s=this.s
    if(s.mode==='echo'){
      const times=knockTimes(s)
      while(this.echoScheduled<times.length && s.t+.1>=times[this.echoScheduled]){
        const i=this.echoScheduled++
        this.cues.push({type:'knock',t:times[i],knockIndex:i,knockTotal:times.length})
      }
      while(s.echoCount<times.length && s.t>=times[s.echoCount]){
        const t=times[s.echoCount++]
        s.struck=t
        this.caption('knock')
        this.mark('knock','knock',undefined,t)
      }
      if(s.echoCount===times.length && s.t>=s.struck+.66) {
        this.switch('coda')
        this.soundNow('coda')
      }
    } else if(s.mode==='coda'){
      for(const note of codaKeys) if(s.modeT>=note.at && s.modeT-dt<note.at) {
        s.played=s.t+note.at-s.modeT
        s.pressed=note.key
      }
      for(const [at,text] of cadenceCues)if(s.modeT>=at&&s.modeT-dt<at){
        s.caption={at:s.t,text,until:s.t+(at<1?1:2.15)}
      }
      if(s.modeT>1.7&&s.modeT-dt<=1.7)this.say('“They did.”',2)
      if(s.modeT>=codaDuration){
        s.done=true
        this.switch('piano')
      }
    } else if (s.mode==='exit'){
      if(s.modeT>=LEAVING.latch && s.modeT-dt<LEAVING.latch)this.soundNow('close')
      if(s.modeT>=LEAVING.stand && s.modeT-dt<LEAVING.stand)this.soundNow('bench')
      if(s.modeT>LEAVING.walk&&s.modeT<LEAVING.gone&&s.t-this.lastStep>.48){
        this.lastStep=s.t
        this.soundNow('step',{ground:'wood',strength:.41,pan:-.1-.15*(s.modeT-LEAVING.walk)})
      }
      if(s.modeT>=LEAVING.rail && !s.exitTrain){s.exitTrain=true;this.soundNow('train')}
      if(s.modeT>=LEAVING.star){
        s.part=4
        s.voice=3
        s.chapterT=0
        s.pos=position(0)
        s.angle=0
        s.scale=0
        this.switch('turn')
      }
    } else if(s.mode==='foot'&&s.earlyPedal&&s.modeT>=1.2){
      this.lastPress()
    } else if(s.mode==='chord'){
      if(s.modeT>=6.5&&!s.stopSound){
        this.release(true)
        s.stopSound=true
        this.soundNow('stop')
      }
      if(s.modeT>=9.5)this.switch('credits')
    }
  }
  private clock(dt:number,axes:Axes) {
    const s=this.s, previous=s.t
    s.t+=dt
    s.modeT+=dt
    s.chapterT+=dt
    if(s.inside)s.roomT+=dt
    // Freeze only the descending eyecup. The wind, water, swing and
    // light in the kitchen continue on the valley clock.
    // Catch a pedal pressed up to the very last fully open frame.
    if(this.pedal&&previous-this.lookAt<=viewerHold&&s.t-this.lookAt>3.95)this.lookAt=s.t-3.95
    if(s.part<4||outside(s))s.history.elapsed[s.part]+=dt
    this.resonance+=((this.pedal?1:0)-this.resonance)*(1-Math.exp(-dt*(this.pedal?14:1.6)))
    const playingSequence=this.sequencing
    if(outside(s))s.inspect+=dt
    if(playingSequence)this.advanceSequence(dt)
    else if(s.mode==='scope' || outside(s)){
      const turn=axes.horizontal
      const zoom=this.zoom
      if(this.titleQuiet&&turn>0&&!this.settings.reduced)this.beginTurn(true)
      const playing=s.mode==='turn'&&this.openYears(dt,axes)
      if(zoom&&turn*(zoom.to-zoom.from)>=0){
        const u=this.settings.reduced?1:cap((s.t-zoom.at)/zoom.duration)
        const progress=ease(u)+zoom.slope*u*(1-u)*(1-u)
        this.setScale(u===1?zoom.to:zoom.from+(zoom.to-zoom.from)*progress)
        if(u===1)this.zoom=undefined
      }else if(turn!==0&&!playing){
        if(!this.settings.reduced)this.rotate(turn*dt*(s.mode==='scope'?.42:s.mode==='wide'?.092:.158))
        else if(!this.walkingKey)this.rotate(Math.sign(turn)*(s.mode==='scope'?.14:.2))
      }
      this.walkingKey=turn!==0
    }
    if(sideActions.has(s.mode)||this.browsing&&!playingSequence)this.move(dt,axes)
    else if (s.part<4 && s.mode!=='exit')track(s.history,s.age,'station',s.t-dt,dt,this.x,this.x,1,'sit')
    if(s.mode==='walk'&&this.place==='trail'){
      // A page reload at her post is the same visit. Let the two of
      // them settle there until she has gone for another walk.
      const previous=s.history.traces.at(-2)
      const seen=previous?.kind==='collar' && previous.x===this.x && previous.age===s.age
      if(this.glance.frame(s.seed,s.age,this.x,s.face,this.speed!==0,s.t,this.settings.reduced,seen)){
        this.soundNow('collar',{pan:s.face*.29})
        this.mark('collar')
        this.checkpoint++
      }
    } else this.glance.reset()
    if(this.arrivedFrom&&(s.mode!=='walk'||this.speed||s.chapterT>=2.12))this.arrivedFrom=undefined
    const keyAt=s.lockAt+keyContact
    if(!s.inside&&s.mode==='walk'&&s.t>=keyAt&&previous<keyAt){
      this.soundNow('key',{t:keyAt})
      const line=quotes.lock[s.age]
      if(line)this.say(line)
      this.checkpoint++
    }
    if(s.inside==='motel'){
      // A hand that turns away before touching the object leaves it alone.
      // Record the contact itself so a save mid-reach can finish it once.
      const click=s.pullAt+pullContact, tap=s.iceAt+iceContact
      if(s.t>=click&&previous<click){
        s.shadeOff=!s.shadeOff
        this.soundNow('pull',{pan:-.31,t:click})
        this.mark('pull','pull',s.shadeOff?0:1,click)
        this.checkpoint++
      }
      if(s.t>=tap&&previous<tap){
        this.soundNow('ice',{pan:.34,t:tap})
        this.mark('ice','ice',undefined,tap)
        this.checkpoint++
      }
    }
    if(s.t>=s.sodaAt&&previous<s.sodaAt){
      s.peachOnShelf=false
      this.soundNow('soda',{t:s.sodaAt,pan:-.32})
    }
    if(s.part===2) {
      if(s.peachOnShelf&&Math.abs(this.x-traySpot)>580)s.peachOnShelf=false
      if(s.sharingDrink && s.t-s.sodaAt>=sipEnd)s.sharingDrink=false
      this.accompany(dt)
      if(this.sharing)this.shareDrink(previous)
      if(s.inside==='motel'&&s.spring>=0&&s.roomT>=s.spring+jumpDelay)s.friendSpring=s.spring+jumpDelay
    }
    if(s.mode==='piano'&&this.pattern.length) {
      while(this.pattern.length && s.t>=this.pattern[0])this.knock(this.pattern.shift()!,true)
    }
    if(s.age===1 && s.mode==='walk' && !s.inside && Math.abs(this.x-(A.observatory-158))<148) {
      if(this.observerAt===Infinity || s.t>=this.observerAt)this.whistle()
    }
    // Give her time to hear the two strings beat against each other.
    // A passing A in a tune doesn't interrupt the player.
    const held=s.t-s.played
    if(!this.replay&&!s.heardA&&s.age===0&&s.mode==='piano'&&s.pressed===2&&held>=1.12&&previous-s.played<1.12&&
      s.notice.until<s.t){
      s.heardA=true
      this.say('“How come the A wiggles?”',2.9)
    }
    if(s.mode==='duet' && s.age===2){
      if(s.modeT>=2.5&&s.modeT-dt<2.5&&s.pointed&&s.t-s.thrown>2.6){
        this.say('“Is that one flat enough?”',2.8)
        s.pointed=false
      }
      if(s.t>=this.replyAt)this.cast(true)
      if(s.t>=this.offerAt) {
        this.offerAt=Infinity
        s.offered=s.t
        s.history.exchange='watched'
        this.mark('offer','offer')
        this.soundNow('offer')
        this.say('“Here. This one’s yours.”',3.3)
        this.checkpoint++
      }
    }
    if(this.pedal&&s.mode==='duet') for(const r of s.ripples)if(s.t-r.at<2)r.held=true
    const phone=s.t-s.phoneAt
    if(phone>=1.05&&phone-dt<1.05&&(s.notice!==this.instruction||s.notice.at<s.phoneAt))
      this.say(quotes.phone[s.age],s.age===3?1.1:2.85)
    // Give the person at the other end time to speak. Walking away
    // puts the receiver down, and a newer line takes precedence.
    if(s.age===3&&phone>=2.64&&phone-dt<2.64&&s.notice.text===quotes.phone[3])
      this.say('“Oh. Wrong number.”',2.25)
    if(s.age!==2 && s.t-s.sodaAt>=.52 && s.t-s.sodaAt-dt<.52)this.say(quotes.soda[s.age],3.15)
    if(s.mode==='scope'&&!this.pedal)s.arc=Math.max(0,s.arc-dt*.047)
    if(this.birdAt<Infinity&&this.flightAt===Infinity){
      const elapsed=s.t-this.birdAt
      if(elapsed>2.57&&this.x>A.bench-83)this.flightAt=s.t
      else if(s.mode==='walk'&&elapsed>=3.06&&elapsed-dt<3.06&&this.x>64)
        this.soundNow('bird',{t:this.birdAt+3.06,pan:.37})
    }
    if(this.place==='station'&&s.mode==='walk' && s.chapterT>77 && s.t-this.trainAt>125) {
      this.trainAt=s.t
      this.soundNow('train',{strength:.38})
    }
    this.returning(dt)
    if(this.replay&&s.t>=this.replay.until)this.stopPreview()
    for(const q of this.plan) {
      if(!q.queued && q.t<=s.t+.1){
        q.queued=true
        const {queued:_,gain,group,...event}=q
        this.cues.push({...event,strength:gain,recalled:group==='path'||undefined})
      }
      if(q.t<=s.t){
        this.caption(q.type,q.key)
        if(q.preview&&this.replay){
          this.replay.count++
          this.replay.hit={t:q.t,key:q.key}
          if(q.type==='note'&&q.key!==undefined)this.strings.strike(q.key,q.t,this.pedal)
        }
        if(q.group==='path'&&q.ground){
          const floor={wood:'boards',gravel:'gravel',stone:'stone',grass:'grass',carpet:'carpet'}
          s.caption={at:s.t,text:'[Steps on '+floor[q.ground]+']',until:s.t+1.6}
        }
        if(q.group==='observer'){
          s.history.whistle=true
          this.mark('listen','listen',undefined,q.t)
        }
      }
    }
    if(this.plan.length)this.plan=this.plan.filter(q=>q.t>s.t)
  }
  advance(dt:number,axes:Axes=still()) {
    if(!Number.isFinite(dt)||dt<=0)return
    const id=this.serial
    // Input edges are timestamped independently of the rendering rate.
    while(dt>1e-9){
      const step=Math.min(1/30,dt)
      this.clock(step,id===this.serial?axes:still())
      dt-=step
    }
  }
}
