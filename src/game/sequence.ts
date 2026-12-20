import type {History, Trace} from './memory'
import {ease} from './state'
import {bounceTimes, keyTimes, rhythm, stepTimes, threads} from './timeline'

// Use exactly the same contact times as the hands and the audio. A slow
// performance gets more time, including a rest after its last contact.
function span(h:History,m:Trace){
  if(m.kind==='play')return keyTimes(h,m).at(-1)?.at??0
  if(m.kind==='knock')return rhythm(h.knocks).at(-1)??0
  if(m.kind==='bounce')return bounceTimes(h,m).at(-1)??0
  if(m.kind==='walk')return stepTimes(h,m).at(-1)?.at??0
  return 0
}

export function sequence(h:History) {
  let at=4.2
  const memories=threads(h).map(({mark,title},i,all)=>{
    const end=at+Math.max(5.2,span(h,mark)+2.55)
    const shot={mark,title,at,end}
    at=end+(all[i+1]?.mark.age===mark.age ? .28 : 2.35)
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
  const wide=at+.9
  return {memories,wide,end:wide+42,stops,platform}
}
type Stop={title:string;mark?:Trace;scale?:number;age?:number}
export type Sequence=ReturnType<typeof sequence>

export function currentMemory({memories}:Sequence,t:number){
  let i=memories.length-1
  while(i>=0&&memories[i].at>t)i--
  return i
}

// Stay on the same hand through consecutive moments. Between ages the
// camera moves along the rail while the old inscription is dark.
export function framing(program:Sequence,t:number){
  const {memories,wide}=program
  if(!memories.length||t>=wide)return
  const i=Math.max(0,currentMemory(program,t))
  const q=memories[i],next=memories[i+1]
  const age=q.mark.age
  const slide=next?ease((t-q.end)/(next.at-q.end)):0
  return {
    age:age+((next?.mark.age??age)-age)*slide,
    amount:ease((t-1.45)/2.75)*ease((wide-.65-t)/2.6),
    light:ease((q.end-t)/.85),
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
