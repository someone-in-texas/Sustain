import type {Game} from '../game/game'
import {canFinish, canKeep, contacts, keysOnTape, listenTo, notesLeft, patternSize, tapping, writingNotes, type Take} from '../game/tape'
import {KEY_PHRASE, keyTimes, phraseLimit, rhythm} from '../game/timeline'
import type {State} from '../game/state'

type Button=(id:string,label:string,cls?:string,extra?:string)=>string

/** A strip cut into the label of the cassette. Presses on this tape are
 * the player's, including rests. Never draw placeholder notes. */
function staff(values:ReturnType<typeof listenTo>,knocks:boolean,other?:ReturnType<typeof listenTo>) {
  const count=values.length
  // Fit both takes on one scale. Playing the second one at twice the
  // speed should visibly shorten the line, even with the sound off.
  const end=Math.max(values.at(-1)?.at??0,other?.at(-1)?.at??0)||1
  const slots=Math.max(count,other?.length??0)
  const gap=knocks?10:5
  const code=values.map(({at,key},i)=>{
    // Reserve a single glyph for each contact, then lay the remaining
    // space out in time. A close pair must still look like a pair.
    const x=count===1?103:6+gap*i+Math.round((193-gap*(slots-1))*at/end)
    return knocks?
      '<circle cx="'+x+'" cy="14" r="4"/><circle cx="'+x+'" cy="14" r="1.5" fill="currentColor"/>':
      '<rect x="'+(x-2)+'" y="'+(20-(key??3)*2.05)+'" width="5" height="4" rx=".8"/>'
  }).join('')
  return '<svg fill="var(--brass)" aria-hidden="true" viewBox="0 0 206 28">'+
      '<path stroke="currentColor" opacity=".28" d="M0 14H206"/>'+code+'</svg>'
}
function label(s:State,track:Take,which?:'new'|'old') {
  const previous=which==='old'
  const values=listenTo(s,track,previous)
  const count=values.length
  const total=previous?s.tapCount:patternSize(s)
  const text=track==='knock'?(which&&count===total?count:count+' of '+total)+' knocks':
    count+(count===1?' note':' notes')
  const other=which?listenTo(s,track,!previous):undefined
  return '<span class="record-label"><span>'+text+'</span>'+staff(values,track==='knock',other)+'</span>'
}

/** At the end of a different walk, let the two performances
 * identify themselves to the person who made them. */
export function sleeve(s:State,title:string){
  const h=s.history
  const start=h.traces.find(m=>m.kind==='play'&&m.age===0)
  const keys=start?keyTimes(h,start):[]
  const hits=rhythm(h.knocks,12).map(at=>({at}))
  const text=hits.length+' knocks · '+keys.length+(keys.length===1?' note':' notes')
  return '<span>'+title+'<small>'+text+'</small></span>'+
    '<span class="bars">'+staff(hits,true)+staff(keys,false)+'</span>'
}

export function takePanel(g:Game,button:Button) {
  const s=g.s
  const hear=(track:Take)=>button('hear/'+track,track==='play'?'Hear the tune':'Hear the knocks')
  const retry=(track:Take)=>button('retake/'+track,track==='play'?'Record a new tune':'Knock again')
  if(s.retaking){
    const tap=s.retaking==='knock'
    const full=tap?contacts(s).length===5:keysOnTape(s)===KEY_PHRASE
    const hasOld=tap?s.taps.length>0:s.history.keys.length>0
    // Each paper label plays that take on the instrument. Neither
    // button commits anything, including when the first tape has three taps.
    if(hasOld&&s.draft.length){
      return '<div class="track-intro comparison">'+
        button('hear/'+s.retaking,'Hear new take'+label(s,s.retaking,'new'))+
        button('compare','Hear old take'+label(s,s.retaking,'old'))+'</div>'+
        (canKeep(s)?button('keep',tap?'Keep new knocks':'Keep new tune','primary'):'')+
        (!full?button('dismiss',tap?'Keep tapping':notesLeft(s)||'Add notes'):'')+
        button('retake/'+s.retaking,tap?'Knock again':'Try again')+
        button('discard',tap?'Use old knocks':'Use old tune','bare')
    }
    const describe=hasOld?'You still have your old '+(tap?'rhythm':'tune')+'.':
      tap?'Try five taps on the wood.':'There’s room for 24 notes.'
    return '<p class="track-intro">'+describe+'</p>'+label(s,s.retaking)+
      (s.draft.length?hear(s.retaking):hasOld?button('compare','Hear old take'):'')+
      (canKeep(s)?button('keep',tap?'Keep these knocks':'Keep this tune','primary'):'')+
      (!full?button('dismiss',tap?'Keep tapping':notesLeft(s)||'Keep playing'):'')+
      (s.draft.length?retry(s.retaking):'')+
      button('discard',hasOld?'Use the old '+(tap?'rhythm':'tune'):'Cancel this take','bare')
  }
  const hits=contacts(s).length
  const notes=keysOnTape(s)
  const recording=writingNotes(s)
  const left=phraseLimit(s.history)-notes
  const capacity=left===1?'one more note':left+(notes?' more notes':' notes')
  const words=tapping(s)?'Take your time between taps.':
    recording?(notesLeft(s)?notesLeft(s)+' to finish the tune. ':'')+'There’s room for '+capacity+'.':
      'Your tune is on the tape. Play as long as you like.'
  const row=(track:Take)=>'<section class="track">'+label(s,track)+
    '<div class="grid">'+hear(track)+retry(track)+'</div></section>'
  return '<p class="track-intro">'+words+'</p>'+
    (hits?row('knock'):'')+(notes?row('play'):'')+
    (canFinish(s)?button('finishPhrase','Stop recording here'):'')+
    button('dismiss','Back to the piano',hits?'bare':'primary')
}

/** The counter changes in place, keeping focus and held notes intact. */
export function tapeLabel(g:Game) {
  const s=g.s,playback=g.preview
  const hits=playback?playback.track==='knock':tapping(s)
  const total=playback?.total??(hits?patternSize(s):s.retaking?KEY_PHRASE:phraseLimit(s.history))
  const n=playback?.count??(hits?contacts(s).length:keysOnTape(s))
  const recording=!playback&&(hits?n<total:writingNotes(s))
  const ready=s.retaking==='play'&&!recording&&canKeep(s)
  const title=playback?(s.retaking?(playback.previous?'Old take':'New take'):'Playing'):
    ready?'Check take':s.retaking?'New take':'My tape'
  const unit=hits?'taps':n===1&&!recording&&!playback?'note':'notes'
  const count=recording||playback?n+'/'+total:String(n)
  const a11y=title+'. '+(recording?'Recording ':'')+count.replace('/',' of ')+' '+unit+'. Listen or record again.'
  return {title,count:count+' '+unit,mode:playback?'play':recording?'rec':'saved',a11y}
}
