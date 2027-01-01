import {Book, SAVE, ORIGINAL, restore} from '../src/game/storage'
import type {State} from '../src/game/state'
import {openManaged, saveNotice} from './managed'
import type {Managed} from './managed'

type Walk=Omit<State,'notice'|'caption'>
type Tape={story:Walk;first:Walk|null}
export function walk(input:unknown):Walk {
  const state=restore(input)
  if(!state)throw Error('Unreadable walk')
  // On-screen words expire on resume. The game clock and every recorded
  // note, tap, trace, draft and pause stay on the original timeline.
  const {notice:_notice,caption:_caption,...data}=state
  return data
}
function validate(value:unknown):Tape {
  const {story,first}=value as Tape
  const original=first===null?null:walk(first)
  if(original && original.mode!=='credits')throw Error('Incomplete first tape')
  return {story:walk(story),first:original}
}
function read(text:string) {
  if(text.length>256000)throw Error('Walk exceeds the original storage limit')
  return walk(JSON.parse(text))
}
const file=(payload:Tape)=>({label:'Cassette',payload})
export function openWalk() {
  return openManaged({
    keys:[[SAVE,ORIGINAL]],
    recover([story,first],_index,states) {
      if(states.includes('damaged'))return {status:'damaged'}
      try{
        const original=first===null?null:read(first)
        const current=story===null?original:read(story)
        return {index:story===null?1:0,...file(validate({story:current,first:original}))}
      }catch{return {status:'damaged'}}
    },
    // Stage both components under one key so finishing a walk can never
    // publish half a cassette. Neither original browser key is written.
    unpack(payload){return [JSON.stringify(validate(payload)),null]},
    pack(copies){return file(validate(JSON.parse(copies[0]!)))}
  })
}
function current(managed:Managed):Tape|null {
  const raw=managed.getItem(SAVE)
  return raw===null?null:validate(JSON.parse(raw))
}
export function walkBook(managed:Managed|null):Book {
  if(!managed)return new Book()
  const store=managed
  // The original preferences path is independent of the managed walk.
  return new class extends Book {
    override changed(){return false}
    override readStory(first=false) {
      const tape=current(store)
      return tape?restore(first?tape.first:tape.story):null
    }
    override save(s:State) {
      try {
        const story=walk(s)
        const first=current(store)?.first??(story.mode==='credits'?story:null)
        store.setItem(SAVE,JSON.stringify({story,first}))
        return true
      } catch {
        this.available=false
        saveNotice('Unable to confirm this walk. Check Save Data before leaving.')
        return false
      }
    }
  }()
}

export function windowed(){
  return !document.fullscreenElement && !(window.TeleOS as {fullscreen?:boolean}|undefined)?.fullscreen
}
export async function restartWalk(store:Managed,next:State,inPlace=false) {
  if((!inPlace&&!windowed()) || !await store.flush(0))return false
  const tape=current(store)
  // The native confirmation retires the old identity and preserves it in
  // Save History. A new performance keeps the first completed recording.
  // Two in-game confirmations replace just the walk in the existing
  // cassette. File deletion is a separate, windowed desktop operation.
  if(tape && !inPlace && !await store.erase(0))return false
  try{
    store.setItem(SAVE,JSON.stringify({story:walk(next),first:tape?.first??null}))
    return await store.flush(0)
  }catch{
    saveNotice('Could not start a new walk. Check Save History for the previous cassette.')
    return false
  }
}
