import type { Age, Place, Ripple } from '../art/types'
import type { History } from './memory'
import type { Part } from './sound'
import { emptyHistory, MIN_NOTES } from './timeline'
import { ANCHORS as A, phoneLeft, phoneEdge, sodaEdge, treeReach, STAGE } from './map'
export type Mode = 'walk' | 'piano' | 'scope' | 'duet' | 'echo' | 'coda' | 'exit' | 'turn' | 'wide' | 'foot' | 'chord' | 'credits'
export type RoomName = 'motel' | 'observatory'
export type Destination = 'station' | 'motel' | 'lake' | 'ridge' | 'dome' | 'bench'
export type Target = keyof typeof A | 'friend' | 'observer' | 'notes' | 'sit' | 'end'
export type Action = 'act' | 'back' | 'assist' | 'next' | 'auto' | 'pedal' | 'lift' | 'home' | 'other' | 'hint' | 'again' | 'near' | 'far'
export interface Axes { horizontal:number; travel:number; vertical:number }
export interface Position { segment:number; local:number }
export type Moment = { at:number; text:string; until:number }
export const silent = ():Moment=>({at:-100,text:'',until:-100})
export interface State {
  version: 2
  seed: number
  t: number
  chapterT: number
  part: Part
  age: Age
  mode: Mode
  modeT: number
  pos: Position
  inside: RoomName | null
  roomT: number
  face: 1 | -1
  stride: number
  friendX: number
  friendStride: number
  friendFace: 1 | -1
  history: History
  // Only actions the player performed.
  tape: boolean
  tapeAt: number
  taps: number[]
  tapCount: 3|5
  retaking: ''|'knock'|'play'
  draft: number[]          // a new take stays separate until accepted
  draftKeys: number[]
  noteCount: number
  cursor: number
  pressed: number
  played: number
  struck: number
  spring: number
  friendSpring: number
  mounting: number
  dismount: number
  onBed: boolean
  bounceCount: number
  keyLoose: boolean
  lockAt: number
  channel: number
  rabbitAt: number
  heardA: boolean
  askedToJump: boolean
  onBench: boolean
  benchAt: number
  shadeOff: boolean
  pullAt: number
  iceAt: number
  sodaAt: number
  sharingDrink: boolean
  peachOnShelf: boolean
  phoneAt: number
  pageAt: number
  wheel: number
  focused: boolean
  arc: number
  wheelAt: number
  met: boolean
  pointed: boolean
  whistledAt: number
  thrown: number
  returned: number
  offered: number
  ripples: Ripple[]
  done: boolean
  echoPlan: number[]
  echoStart: number
  echoCount: number
  exitTrain: boolean
  angle: number
  scale: number
  voice: number
  heardMoments: number[]  // trace indices, stable once the platform is empty
  heardVoices: number[]
  selected: number
  inspect: number
  movedStar: boolean
  opened: boolean
  reached: boolean
  sequenceTime: number   // elapsed since the first full turn, -1 outside the sequence
  stopSound: boolean
  earlyPedal:boolean
  questionUntil:number
  notice: Moment
  caption: Moment
}

export function fresh(seed:number): State {
  return {
    version:2,seed:seed>>>0,t:0,chapterT:0,age:0,part:0,mode:'piano',modeT:0,
    pos:position(A.piano),inside:null,roomT:0,face:1,stride:0,friendX:A.piano-62,friendStride:0,friendFace:1,
    history:emptyHistory(),tape:false,tapeAt:-100,taps:[],tapCount:5,retaking:'',draft:[],draftKeys:[],noteCount:0,cursor:0,
    pressed:2,played:-100,struck:-100,spring:-100,friendSpring:-100,mounting:-100,dismount:-100,onBed:false,bounceCount:0,keyLoose:false,lockAt:-100,channel:0,rabbitAt:-100,benchAt:-100,onBench:false,askedToJump:false,heardA:false,shadeOff:false,pullAt:-100,iceAt:-100,sodaAt:-100,pageAt:-100,
    sharingDrink:false,peachOnShelf:false,wheel:.08,focused:false,arc:0,wheelAt:-100,met:false,pointed:false,whistledAt:-100,phoneAt:-100,
    thrown:-100,returned:-100,offered:-100,ripples:[],done:false,
    echoPlan:[],echoStart:0,echoCount:0,exitTrain:false,angle:0,scale:0,voice:0,heardMoments:[],heardVoices:[],selected:-1,inspect:0,
    movedStar:false,opened:false,reached:false,sequenceTime:-1,stopSound:false,earlyPedal:false,questionUntil:0,notice:silent(),caption:silent(),
  }
}

export const CHUNK = 256
export function position(x:number): Position {
  const segment = Math.floor(x/CHUNK)
  return { segment,local:x-segment*CHUNK }
}
export function translate(p:Position,dx:number) {
  p.local+=dx
  const shift=Math.floor(p.local/CHUNK)
  p.local-=shift*CHUNK
  p.segment+=shift
}
export function world(p:Position) {return p.segment*CHUNK+p.local}
export function placeAt(x:number,room:RoomName|null): Place {
  if (room) return room
  if(x>=STAGE.station.min && x<STAGE.station.max) return 'station'
  if(x>=STAGE.motel.min && x<STAGE.motel.max) return 'motel'
  if(x>=STAGE.lake.min && x<STAGE.lake.max) return 'lake'
  if(x>=STAGE.ridge.min && x<STAGE.ridge.max) return 'ridge'
  return 'trail'
}
export function nearby(s:State): {id:Target;x:number;radius:number}[] {
  if(s.inside) return s.inside==='motel' ? [
    {id:'door',x:A.door,radius:40}, {id:'tv',x:A.tv,radius:45}, {id:'lamp',x:A.lamp,radius:31},
    {id:'bed',x:A.bed,radius:115}, {id:'ice',x:A.ice,radius:43},
  ] : [{id:'door',x:A.door,radius:46},{id:'lens',x:A.lens,radius:102},{id:'notes',x:506,radius:60}]
  // Adjacent ranges meet at the painted edges. Simply increasing a radius
  // would still hand the gap to whichever anchor happened to be nearer.
  const span=(id:Target,left:number,right:number)=>({id,x:(left+right)/2,radius:(right-left)/2})
  const anchors: {id:Target;x:number;radius:number}[]=[
    span('phone',phoneLeft,phoneEdge),span('soda',phoneEdge,sodaEdge),
    span('piano',sodaEdge,A.piano+68),{id:'tree',x:A.tree,radius:treeReach},
    {id:'bench',x:A.bench,radius:60},{id:'motel',x:A.motel,radius:82},
    {id:'dock',x:A.dock,radius:135},{id:'overlook',x:A.overlook,radius:72},
    {id:'observatory',x:A.observatory,radius:88},
  ]
  if(s.age===1) anchors.push({id:'observer',x:A.observatory-158,radius:65})
  return anchors
}
export function currentTarget(s:State):Target | undefined {
  const x=world(s.pos)
  return nearby(s).filter(a=>Math.abs(a.x-x)<=a.radius).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]?.id
}
export const cap=(v:number,low=0,high=1)=>Math.min(high,Math.max(low,v))
export const ease=(v:number)=>cap(v)**2*(3-2*cap(v))
/** A first movement, a rest, then the rest of the familiar turn. */
export function starTravel(t:number,reduced:boolean) {
  if(reduced)return t<.18?0:t<3.6?.64:1
  return .64*ease((t-.15)/1.88)+.36*ease((t-3.7)/1.28)
}
export const lensCenter=.68
export const focusLevel=(wheel:number)=>cap(1-Math.abs(wheel-lensCenter)*2.06)
// The current image can go soft again. s.focused remembers the first clear view.
export const inFocus=(s:State)=>focusLevel(s.wheel)>.84
export const outside=(s:State)=>s.mode==='turn'||s.mode==='wide'
export function witnessedStone(s:Pick<State,'history'>) {
  if(s.history.traces.some(q=>q.kind==='reply'))return 'reply' as const
  if(s.history.traces.some(q=>q.kind==='offer'))return 'offer' as const
}
export function voiceIds(s:State) {
  const voices=[0,1,2,3]
  if(s.history.whistle)voices.push(4)
  if(witnessedStone(s))voices.push(5)
  return voices
}
// Count playing, never playback. A visitor who stopped a shorter tape in
// an earlier version can finish playing without overwriting that take.
export const completed=(s:State)=>[s.noteCount>=MIN_NOTES,s.focused,s.met,s.done][s.age]
export const walking=(s:State)=>s.mode==='walk'||outside(s)
export function knockTimes(s:State) {
  if(s.echoPlan.length===s.tapCount)return s.echoPlan
  const times=[s.echoStart]
  for(const gap of s.history.knocks)times.push(times.at(-1)!+gap)
  return times
}
export const canShorten=(s:State)=>s.mode==='echo'&&knockTimes(s).at(-1)!-s.t>3.6
export const LEAVING = { latch:.64, stand:1.85, walk:3.4, gone:7.65, rail:10.6, after:19.6, star:24.4 }
export const strideLength=[54,76,70,54]
