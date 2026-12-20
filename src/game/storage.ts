import { CHUNK, fresh } from './state'
import type { State } from './state'
import type { History, Trace } from './memory'
import { emptyHistory, KEY_PHRASE, MAX_TRACES } from './timeline'
import { sanitizeSettings } from './settings'
import type { Settings } from './settings'
export const SAVE='sustain.story'
export const PREFERENCES='sustain.preferences'
export const ORIGINAL='sustain.first'
const partModes=[
  ['walk','piano','scope','duet'],['walk','piano','scope','duet'],['walk','piano','scope','duet'],
  ['walk','piano','scope','duet','echo','coda','exit'],['turn'],['wide','foot','chord','credits'],
]
const marks='walk rest knock play bounce look hold listen cast reply offer turn leave focus door tape bench pull ice collar'.split(' ')
const poses='stand walk sit play knock listen reach close throw offer bounce turn look carry whistle point pull ice'.split(' ')
const places='station motel lake ridge observatory trail'.split(' ')
const object=(v:unknown):v is Record<string,unknown>=>typeof v==='object' && !!v && !Array.isArray(v)
const validNumber=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const validInt=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>validNumber(v,min,max)&&Number.isSafeInteger(v)
const numbers=(v:unknown,limit:number):v is number[]=>Array.isArray(v)&&v.length<=limit&&v.every(n=>validNumber(n))
const among=(x:unknown,values:readonly string[])=>typeof x==='string'&&values.includes(x)
function validTrace(m:unknown):m is Trace {
  if(!object(m))return false
  return validInt(m.age,0,3)&&among(m.kind,marks)&&among(m.pose,poses)&&among(m.place,places)&&
    validNumber(m.t)&&validNumber(m.duration)&&validNumber(m.x,-1e14,1e14)&&validNumber(m.endX,-1e14,1e14)&&
    (m.face===1||m.face===-1)&&(m.key===undefined||validInt(m.key,0,7))&&
    (m.house===undefined||m.house===true&&m.kind==='look'&&m.place==='ridge')&&
    (m.contact===undefined||validNumber(m.contact,0,1))&&
    (m.steps===undefined||Array.isArray(m.steps)&&m.steps.length<=4&&m.steps.every(q=>
      object(q)&&validNumber(q.at)&&among(q.ground,['wood','carpet','grass','stone','gravel'])))
}
function history(h:unknown):h is History {
  if(!object(h))return false
  return Array.isArray(h.traces)&&h.traces.length<=MAX_TRACES&&h.traces.every(validTrace)&&
    numbers(h.distances,6)&&h.distances.length===6&&numbers(h.elapsed,6)&&h.elapsed.length===6&&
    numbers(h.knocks,4)&&[0,2,4].includes(h.knocks.length)&&numbers(h.keys,KEY_PHRASE)&&h.keys.every(k=>validInt(k,0,7))&&
    (h.kept===undefined||validInt(h.kept,1,h.keys.length))&&
    validInt(h.bounces)&&validInt(h.casts)&&validNumber(h.lake)&&typeof h.whistle==='boolean'&&
    among(h.exchange,['none','joined','watched','both'])
}
/** Version one has the same game clock, but stores an unsplit coordinate. */
export function restore(input:unknown):State|null {
  if(!object(input)||(input.version!==1&&input.version!==2))return null
  if(!validInt(input.seed,0,0xffffffff)||!validInt(input.part,0,5)||!validInt(input.age,0,3))return null
  const v=fresh(input.seed)
  if(input.version===1 && validNumber(input.x,-1e14,1e14)) {
    const segment=Math.floor(input.x/CHUNK)
    input={...input,version:2,pos:{segment,local:input.x-CHUNK*segment},history:{...emptyHistory(),...(object(input.history)?input.history:{})}}
  }
  if(!object(input)||input.version!==2||!object(input.pos)||!object(input.history)||
    !validNumber(input.t)||typeof input.mode!=='string'||!Array.isArray(input.taps))return null
  for(const k of Object.keys(v) as (keyof State)[]){
    const q=input[k]
    if(q===undefined) continue
    if(k==='notice'||k==='caption')continue // let transient on-screen words expire
    if(k==='inside'){
      if(q!==null&&q!=='motel'&&q!=='observatory')return null
    } else if(typeof q!==typeof v[k])return null
    if(typeof q==='number'&&!validNumber(q,-1e14,1e14))return null
    Object.assign(v,{[k]:q})
  }
  // An existing three-knock performance, even a partial one, keeps
  // its original count. An unused recorder starts with five slots.
  if(input.tapCount===undefined&&v.taps.length>0)v.tapCount=3
  if((v.tapCount!==3&&v.tapCount!==5)||!among(v.retaking,['','knock','play'])||
    !numbers(v.draft,v.retaking==='knock'?5:KEY_PHRASE)||!numbers(v.draftKeys,KEY_PHRASE)||
    !v.draftKeys.every(k=>validInt(k,0,7))||v.draftKeys.length!==(v.retaking==='play'?v.draft.length:0)||
    !v.draft.every((a,i)=>a<=v.t+.001&&(i===0||a>=v.draft[i-1]))||
    (v.retaking?(v.mode!=='piano'||v.age!==0||!v.tape||v.retaking==='play'&&v.taps.length!==v.tapCount):v.draft.length>0))return null
  if(!object(v.pos)||!validInt(v.pos.segment,-1e11,1e11)||!validNumber(v.pos.local)||v.pos.local>=CHUNK||
    !partModes[v.part].includes(v.mode)||![1,-1].includes(v.face)||!validInt(v.pressed,0,7)||!validInt(v.voice,0,5)||
    ![1,-1].includes(v.friendFace)||!validNumber(v.friendStride,0,1)||
    !validInt(v.channel,0,3)||!validInt(v.cursor,0,64)||!validInt(v.bounceCount)||!validNumber(v.stride)||
    !numbers(v.echoPlan,v.tapCount)||![0,v.tapCount].includes(v.echoPlan.length)||v.echoPlan.some((t,i)=>i>0&&t<v.echoPlan[i-1])||
    ![v.angle,v.scale,v.wheel,v.arc].every(n=>validNumber(n,0,1))||!validInt(v.echoCount,0,v.tapCount)||!validInt(v.noteCount)||
    ![v.t,v.chapterT,v.roomT,v.modeT].every(n=>validNumber(n))||!history(v.history)||!numbers(v.taps,v.tapCount)||
    !Array.isArray(v.ripples)||v.ripples.length>14||!v.ripples.every(q=>object(q)&&validNumber(q.at)&&validNumber(q.x)&&
      among(q.by,['friend','self'])&&typeof q.held==='boolean')) return null
  if(!numbers(v.heardMoments,MAX_TRACES)||!v.heardMoments.every(i=>validInt(i,0,v.history.traces.length-1))||
    !numbers(v.heardVoices,6)||!v.heardVoices.every(i=>validInt(i,0,5)))return null
  if(v.sequenceTime!==-1&&(!validNumber(v.sequenceTime,0,v.t+.001)||v.reached||
    !v.opened||v.angle!==1||(v.mode!=='turn'&&v.mode!=='wide')))return null
  if(!validInt(v.selected,-1,v.history.traces.length-1)||(v.mode!=='coda'&&v.modeT>v.t+.001)||v.roomT>v.t+.001||
    v.chapterT>v.t+.001||(v.taps.length>0&&!v.tape)||(v.noteCount>0&&v.taps.length!==v.tapCount)||
    (v.onBed&&(v.inside!=='motel'||v.mode!=='walk'))||(v.onBench&&(v.inside!==null||v.mode!=='walk'))||
    (v.mode==='scope'&&v.inside!=='observatory')||(v.inside!==null&&v.mode!=='walk'&&v.mode!=='scope')||
    (v.part>=4&&v.inside!==null))return null
  const age=v.part===5?(v.mode==='wide'?3:0):Math.min(3,v.part)
  if(v.age!==age||!v.taps.every((a,i)=>a<=v.t+.001&&(i===0||a>=v.taps[i-1]))||
    v.history.knocks.length!==(v.taps.length===v.tapCount?v.tapCount-1:0)||(v.part>0&&(v.taps.length!==v.tapCount||v.noteCount===0)))return null
  if(v.inside&&(v.pos.segment*CHUNK+v.pos.local<24||v.pos.segment*CHUNK+v.pos.local>601))return null
  if(v.taps.length===v.tapCount&&v.history.knocks.some((d,i)=>Math.abs(v.taps[i+1]-v.taps[i]-d)>.001))return null
  if(!('friendX' in input))v.friendX=v.pos.segment*CHUNK+v.pos.local-62
  return v
}
export function saveText(s:State):string {
  return JSON.stringify(s)
}
type Store = Pick<Storage,'getItem'|'setItem'|'removeItem'>
function parse(text:string|null):unknown {
  if(!text||text.length>256000)return null
  try{return JSON.parse(text)}catch{return null}
}
export class Book {
  private store?:Store
  private memory=new Map<string,string>()
  private bookmark?:string|null
  available=true
  constructor(getStore:()=>Store=()=>localStorage) {
    try{this.store=getStore()}catch{this.available=false}
  }
  private raw(key:string){
    if(this.store){
      try{return this.store.getItem(key)}
      catch{this.stayHere()}
    }
    return this.memory.get(key)??null
  }
  private read(key:string){
    const value=this.raw(key)
    if(key===SAVE)this.bookmark=value
    if(value&&value.length<=256000)this.memory.set(key,value)
    return parse(value)
  }
  stayHere(){
    this.store=undefined
    this.available=false
  }
  // A second tab can play an older scene or restart the walk. Its game
  // clock needn't be later. Compare exactly what we read or saved, even
  // on pagehide when the storage event may still be waiting for us.
  changed(){
    if(!this.store||this.bookmark===undefined)return false
    const value=this.raw(SAVE)
    return this.available && value!==this.bookmark && !!restore(parse(value))
  }
  private write(key:string,data:string) {
    this.memory.set(key,data)
    try{this.store?.setItem(key,data)}
    catch{this.stayHere()}
  }
  readStory(first=false) {return restore(this.read(first?ORIGINAL:SAVE))}
  settings(reduced=false) {return sanitizeSettings(this.read(PREFERENCES),reduced)}
  preferences(v:Settings){this.write(PREFERENCES,JSON.stringify(v))}
  save(s:State) {
    if(this.changed())return false
    const text=saveText(s)
    if(s.mode==='credits'&&!this.readStory(true))this.write(ORIGINAL,text)
    this.write(SAVE,text)
    this.bookmark=text
    return true
  }
}
