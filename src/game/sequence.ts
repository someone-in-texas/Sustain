import type {History, Trace} from './memory'
import {ease,type State} from './state'
import {collarBeat} from './glance'
import {bounceTimes, keyTimes, rhythm, springFlight, stepTimes, threads, walkingLight, wire} from './timeline'

// Leave the player's rhythm alone. Only the space *between* phrases is
// elastic. The walking light and the toy also need time to land.
function span(h:History,m:Trace){
  if(m.kind==='play')return keyTimes(h,m).at(-1)?.at??0
  if(m.kind==='knock')return rhythm(h.knocks).at(-1)??0
  if(m.kind==='bounce')return (bounceTimes(h,m).at(-1)??0)+springFlight
  if(m.kind==='walk')return Math.max(walkingLight(m),stepTimes(h,m).at(-1)?.at??0)
  if(m.kind==='collar')return collarBeat
  if(m.house)return (wire.start+wire.length)/wire.speed
  return 0
}

const first=3.2,overlap=.66,dissolve=.96
export function sequence(h:History) {
  let at=first
  const memories=threads(h).map(({mark,title},i,all)=>{
    // The next hand can take over while the old figure is still lit.
    // Within one age, only the drawings overhead dissolve into one another.
    const breath=mark.kind==='bounce'||mark.house ? .48 : 1.14
    const hold=Math.max(mark.kind==='bounce'?2.56:3.26,span(h,mark)+breath)
    const end=at+hold+overlap
    const shot={mark,title,at,end}
    at=end+(all[i+1]?.mark.age===mark.age ? -overlap : .52)
    return shot
  })
  const stops:Stop[]=[]
  const ages=['Childhood','Youth','Midlife','Later years']
  for(const [age,name] of ages.entries()){
    const visits=memories.filter(q=>q.mark.age===age)
    for(const {title,mark} of visits)stops.push({title:name+' · '+title,mark})
    // The child at the water may never have thrown a stone. Give that
    // age a place on the slider without inventing a remembered gesture.
    if(!visits.length)stops.push({title:name,age})
  }
  const platform=stops.length
  stops.push({title:'All four ages'},...distances)
  const wide=at+1.15
  return {memories,wide,end:wide+42,stops,platform}
}
type Stop={title:string;mark?:Trace;scale?:number;age?:number}
export type Sequence=ReturnType<typeof sequence>

export function currentMemory({memories}:Sequence,t:number){
  let i=memories.length-1
  while(i>=0&&memories[i].at>t)i--
  return i
}

// A bookmark made before the change in pacing still names the gesture
// and how much has played. Fit that position to the new cut, never skip
// forward over an unheard gesture or repeat the start of the pullback.
export function resumeSequence(program:Sequence,s:State){
  if(s.mode==='wide'){
    // The pullback can start partway through the first wide frame.
    // Resolve that fraction from the saved view so a reload never
    // moves back towards the station for one frame.
    if(Math.abs(program.wide+s.modeT-s.sequenceTime)>.05){
      const end=s.modeT+1/30
      const stepped=s.scale<pullback(s.modeT,false)||s.scale>pullback(end,false)
      const elapsed=timeAtScale(s.scale,stepped)
      s.sequenceTime=program.wide+Math.max(s.modeT,Math.min(elapsed,end))
    }
    return
  }
  const {memories,wide}=program
  const i=memories.findIndex(q=>q.mark===s.history.traces[s.selected])
  if(i<0){s.sequenceTime=Math.min(s.sequenceTime,first-.001);return}
  const at=memories[i].at
  if(Math.abs(at+s.inspect-s.sequenceTime)<.001)return
  s.sequenceTime=Math.min(at+s.inspect,(memories[i+1]?.at??wide)-.001)
  s.inspect=s.sequenceTime-at
}

// The camera leaves an age while the last drawing is fading. No cut or
// pan within an age, even when the next drawing starts before the last ends.
export function framing(program:Sequence,t:number){
  const {memories,wide}=program
  if(!memories.length||t>=wide)return
  const i=Math.max(0,currentMemory(program,t))
  const q=memories[i],next=memories[i+1],last=memories[i-1]
  const age=q.mark.age
  const slide=next?ease(1-(next.at-t)/1.96):0
  const same=next?.mark.age===age
  const previous=last&&t<last.end?
    {mark:last.mark,inspect:t-last.at,opacity:ease((last.end-t)/dissolve)}:undefined
  const enter=previous?1-previous.opacity:ease((t-q.at+.115)/.38)
  return {
    age:age+((next?.mark.age??age)-age)*slide,
    amount:ease((t-.62)/(first-.62))*ease((wide-t)/2.54),
    light:same?1:ease((q.end-t)/1.04),
    opacity:same?enter*ease((q.end-t)/dissolve):enter,
    previous,
  }
}

export const distances=[
  {scale:.14,title:'The valley'},
  {scale:.326,title:'Earth'},
  {scale:.646,title:'The galaxy'},
  {scale:1,title:'Distant light'},
]

// Ease through the valley, slow at Earth and linger on the spiral before
// following the light out. Reduced motion uses the same views at rest.
export function pullback(t:number,reduced:boolean){
  if(reduced)return t<5 ? 0 : t<10 ? .14 : t<18 ? .326 : t<31 ? .646 : 1
  return .326*ease(t/12)+.32*ease((t-10)/13)+.354*ease((t-25.8)/12.2)
}

// First instant at a distance. The curve is monotone, including the
// still views between movements and the pause on the last light.
export function timeAtScale(scale:number,reduced=false){
  if(!scale)return 0
  let low=0,high=38
  for(let i=0;i<26;i++){
    const t=(low+high)/2
    if(pullback(t,reduced)<scale)low=t
    else high=t
  }
  return high
}
