import { world, type State } from './state'
import { KEY_PHRASE, MIN_NOTES, keyTimes, noteOffsets, phraseLimit, recordedNotes, rhythm, trimHistory } from './timeline'
import type { Trace } from './memory'

export type Take = 'knock'|'play'
export const atTape=(s:State)=>s.age===0&&s.mode==='piano'&&s.tape
export const tapping=(s:State)=>s.age===0&&(s.retaking==='knock'||s.taps.length<s.tapCount)
export const patternSize=(s:State)=>s.retaking==='knock'?5:s.tapCount
export const contacts=(s:State)=>s.retaking==='knock'?s.draft:s.taps
export const keysOnTape=(s:State)=>s.retaking==='play'?s.draft.length:recordedNotes(s.history)
export const canKeep=(s:State)=>s.retaking==='knock'?s.draft.length===5:s.retaking==='play'&&s.draft.length>=MIN_NOTES
export const writingNotes=(s:State)=>atTape(s)&&!tapping(s)&&(s.retaking==='play'?
  s.draft.length<KEY_PHRASE:s.history.kept===undefined&&s.history.keys.length<phraseLimit(s.history))
export const canFinish=(s:State)=>writingNotes(s)&&keysOnTape(s)>=MIN_NOTES
export function notesLeft(s:State){
  const n=MIN_NOTES-(s.retaking==='play'?s.draft.length:s.noteCount)
  return n<=0?'':n===1?'Play one more note':n===MIN_NOTES?'Play '+n+' notes':'Play '+n+' more notes'
}
export const intervals=(t:number[])=>t.slice(1).map((v,i)=>v-t[i])

export function listenTo(s:State,track:Take,previous=false):{at:number;key?:number}[] {
  if(!atTape(s))return []
  if(track==='knock') {
    const hits=previous?s.taps:contacts(s)
    return hits.length?rhythm(intervals(hits),12).map(at=>({at})):[]
  }
  if(!previous&&s.retaking==='play')return noteOffsets(s.draft).map((at,i)=>({at,key:s.draftKeys[i]}))
  const mark=s.history.traces.find(q=>q.age===0&&q.kind==='play')
  return mark?keyTimes(s.history,mark):[]
}

/** A draft occupies its own strip of tape. Going to sleep mid-take
 * cannot replace the original. The two tracks are independent. */
export function prepare(s:State,track:Take|'') {
  s.retaking=track
  s.draft=[]
  s.draftKeys=[]
}

/** Keep the actual play times, including if she held the pedal, got
 * up between takes, closed the browser or returned later that summer.
 * Only the selected track is replaced, preserving unrelated marks. */
export function commitTake(s:State) {
  if(!atTape(s)||!s.retaking||!canKeep(s))return false
  const h=s.history
  const kind=s.retaking
  const marks:Trace[]=s.draft.map((t,i)=>({
    age:0,place:'station',kind,t,duration:0,x:world(s.pos),
    endX:world(s.pos),face:1,pose:kind,
    ...(kind==='play'?{key:s.draftKeys[i]}:{})
  }))
  if(kind==='knock'){
    if(s.tapCount===3&&recordedNotes(h))h.kept=recordedNotes(h)
    s.tapCount=5
    s.taps=s.draft
    h.knocks=intervals(s.taps)
  } else {
    h.keys=s.draftKeys
    h.kept=h.keys.length
    s.noteCount+=h.kept
    s.cursor=0
  }
  h.traces=h.traces.filter(q=>q.age!==0||q.kind!==kind).concat(marks).sort((a,b)=>a.t-b.t)
  trimHistory(h)
  prepare(s,'')
  return true
}
