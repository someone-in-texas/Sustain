import type { Age, Place, Pose } from '../art/types'
import type { Footprint, History, Mark, Trace } from './memory'

export const MAX_TRACES = 224
export const MIN_NOTES = 8
export const KEY_PHRASE = 24
const BOUNCE_PHRASE = 7
// The camera waits for these small movements to finish on the same
// clock as the drawings. A short bounce can end at the next contact.
export const springFlight=.79
export const wire={speed:.78,start:1,length:1.62}
export const walkingLight=(m:Trace)=>Math.min(3,m.duration||1)
export const emptyHistory = (): History => ({
  traces: [], elapsed: [0,0,0,0,0,0], distances: [0,0,0,0,0,0],
  knocks: [], keys: [], lake: 0, bounces: 0, casts: 0, exchange: 'none', whistle: false,
})

/** Simplify only recorded runs. Never draw a walk between the ends of a cut.
 * Protect the first occurrence of each gesture at each age and long rests.
 * Distance and elapsed counters remain exact even when a sample is pruned. */
export function trimHistory(h: History) {
  const a = h.traces
  if (a.length <= MAX_TRACES) return
  // A long visit can outlast many rounds of pruning. Keep every event
  // needed to play the selections currently offered on the tape.
  const featured = new Set(threads(h).map(q=>q.mark))
  const walk = [...featured].find(q=>q.kind==='walk')
  if(walk)for(const sample of stepSamples(h,walk))featured.add(sample)
  const seen = new Map<string, number>()
  const candidates = a.slice(0,-16).map((m,i) => {
    const id = m.age + '/' + m.kind + '/' + m.place
    const occurrence = seen.get(id) ?? 0
    seen.set(id, occurrence + 1)
    const keep = featured.has(m) || m.kind === 'knock' ||
      (m.kind === 'play' && occurrence < (m.age===0?KEY_PHRASE:8)) ||
      (m.kind === 'bounce' && occurrence < BOUNCE_PHRASE)
    const promise = keep ? 1e9 : !occurrence ? 1e6 : 0
    const detail = (m.kind === 'walk' || m.kind === 'rest') ? 0 : 3
    return { i, weight: promise + detail + Math.log1p(m.duration) + Math.log1p(Math.abs(m.endX-m.x)/180) }
  })
  // Decimate alternate low-value records to avoid progressively erasing one era.
  candidates.sort((a,b) => a.weight - b.weight || a.i%2 - b.i%2 || a.i - b.i)
  const remove = new Set(candidates.slice(0,32).map(c => c.i))
  h.traces = a.filter((_,i)=>!remove.has(i))
}
export function record(h:History, age:Age, place:Place, kind:Mark, t:number, x:number, face:1|-1, pose:Pose, key?:number) {
  const entry: Trace = { age, place, kind, t, duration:0, x, endX:x, face, pose }
  if (key !== undefined) entry.key = key
  h.traces.push(entry)
  trimHistory(h)
  return entry
}

export function track(h:History, age:Age, place:Place, now:number, dt:number, x:number, to:number, face:1|-1, pose:Pose, step?:Footprint) {
  const kind = x === to ? 'rest' : 'walk'
  let m = h.traces.at(-1)
  if (m?.kind !== kind || m.place !== place || m.age !== age || m.face !== face ||
      Math.abs(m.endX-x) > .01 || Math.abs(m.t+m.duration-now) > .01 ||
      (kind === 'rest' && m.pose !== pose)) {
    m = record(h,age,place,kind,now,x,face,pose)
  }
  if(step && kind==='walk'){
    const heard=m.steps??=[]
    if(heard.length<2 || heard.length<4 && (heard[0].ground!==step.ground && (heard.length===2||heard[2].ground===step.ground)))heard.push(step)
  }
  m.endX = to
  m.duration += dt
  if (kind === 'rest' && place === 'lake') h.lake += dt
  h.distances[age] += Math.abs(to-x)
}

// She can look through the telescope as often as she likes. The hand
// on the wheel in the simultaneous image belongs to the young astronomer.
// Retain every visit in the record, and select her own afternoon here.
export const wheelVisit=(q:Trace)=>q.kind==='focus' && q.age===1 && q.place==='observatory'

export interface Thread { title: string; mark: Trace; detail: string }
export function threads(h: History): Thread[] {
  const result: Thread[] = []
  const pick = (title:string,detail:string,matches:(q:Trace)=>boolean,longest=false)=>{
    const a=h.traces.filter(matches)
    if(longest) a.sort((a,b)=>b.duration-a.duration)
    if(a.length) result.push({title,detail,mark:a[0]})
  }
  pick(h.knocks.length===4?'Five knocks':'Three knocks','On the side of the piano.',q=>q.kind==='knock' && q.age===0)
  pick(h.knocks.length===4?'Your tune':'First notes','On the high keys.',q=>q.kind==='play' && q.age===0)
  pick('Bedsprings','On the motel bed.',q=>q.kind==='bounce')
  pick('The cat’s bell','One paw on the rabbit.',q=>q.kind==='collar'&&q.age===0&&q.place==='trail')
  if (h.lake > 1) pick('Still water','Time by the lake.',q=>q.place==='lake' && q.kind==='rest',true)
  pick('The path','The way you walked.',q=>q.kind==='walk' && q.duration>.5,true)
  pick('Kitchen light','On the far bank.',q=>q.house===true)
  pick('The brass wheel','A spiral comes into focus.',wheelVisit)
  pick('A stone for you','A hand opens.',q=>q.kind==='offer')
  pick('The second splash','Two sets of ripples.',q=>q.kind==='reply')
  pick(h.knocks.length===4?'Her five knocks':'Her three knocks','Back at the piano.',q=>q.kind==='knock' && q.age===3)
  // This list drives both the tape and Next moment. The path, the
  // longest wait and even the first bed bounce can belong to any age.
  // Keep the underlying trace indices intact across a reload.
  return result.sort((a,b)=>a.mark.t-b.mark.t || h.traces.indexOf(a.mark)-h.traces.indexOf(b.mark))
}

/** On older tapes only the first eight performances were kept intact.
 * Do not substitute a later note where the interval has been lost. */
export const phraseLimit=(h:History)=>h.kept??(h.knocks.length===2?8:KEY_PHRASE)
export const recordedNotes=(h:History)=>Math.min(phraseLimit(h),h.keys.length)
export function noteOffsets(times:number[]) {
  // Allow an entire slow bar between visits to the keys. For longer
  // playing the room for rests grows with the take.
  return phraseTimes(times,.085,Math.max(10,times.length*1.25),3.2)
}
/** One clock shared by the keyboard, the paths overhead and the sound. */
export function keyTimes(history:History,mark:Trace) {
  const limit=mark.age===0?phraseLimit(history):8
  const keys=history.traces.filter(q=>q.kind==='play' && q.age===mark.age && q.t>=mark.t).slice(0,limit)
  const times=noteOffsets(keys.map(q=>q.t))
  return keys.map((q,i)=>({at:times[i],key:q.key}))
}

export function rhythm(gaps:readonly number[],maxSpan=gaps.length>2?5:3) {
  const times=[0]
  for(const gap of gaps)times.push(times.at(-1)!+Math.max(0,gap))
  const end=times.at(-1)!
  if(end<=maxSpan)return times
  // Very slow patterns can span hours. Leave every separate contact
  // enough room to be heard when the whole phrase fits under one hand.
  return phraseTimes(times,.085,maxSpan)
}

export function bounceTimes(history:History,mark:Trace) {
  const t=history.traces.filter(q=>q.age===mark.age&&q.kind==='bounce'&&q.t>=mark.t)
    .slice(0,BOUNCE_PHRASE).map(q=>q.t+(q.contact??0))
  return phraseTimes(t,.18,(t.length-1)*1.2)
}

/** Draw the same hesitation at a smaller scale. Multiply the entire
 * phrase by a single factor. For an exceptionally long gap, reserve the
 * minimum time for the short contacts to remain individually visible. */
function phraseTimes(t:number[],minGap:number,maxSpan:number,maxGap=Infinity) {
  if(t.length<2)return t.map(()=>0)
  const gaps=t.slice(1).map((v,i)=>Math.max(minGap,Math.min(maxGap,v-t[i])))
  const span=gaps.reduce((a,b)=>a+b,0)
  const target=Math.min(span,maxSpan)
  let scale=target/span
  const smallest=Math.min(...gaps)
  let floor=0
  if(scale*smallest<minGap){
    scale=(target-gaps.length*minGap)/(span-gaps.length*smallest)
    floor=minGap-scale*smallest
  }
  const result=[0]
  for(const gap of gaps)result.push(result.at(-1)!+gap*scale+floor)
  return result
}

/** Play a few actual contacts. A return journey may turn in another
 * direction or reach a different surface. A stationary visit contributes
 * no footsteps. Stored contact metadata is bounded at recording time. */
function stepSamples(history:History,mark:Trace) {
  const all=history.traces.filter(q=>q.age===mark.age&&q.kind==='walk'&&q.steps?.length)
  const first=mark.steps?.length?mark:all[0]
  if(!first)return []
  const surface=first.steps![0].ground
  const differs=(q:Trace)=>q!==first&&(q.face!==first.face||q.steps![0].ground!==surface)
  const other=first.steps!.length>2?undefined:all.find(q=>q.t>first.t&&differs(q))??all.find(differs)
  return other?[first,other].sort((a,b)=>a.t-b.t):[first]
}
export function stepTimes(history:History,mark:Trace) {
  const sample=stepSamples(history,mark)
  let last=-1,at=0
  return sample.flatMap(q=>q.steps!.slice(0,sample.length>1?2:4).map((hit,i)=>{
    if(last>=0) at+=Math.max(.24,Math.min(1.28,hit.at-last))
    last=hit.at
    return {at,ground:hit.ground,pan:q.face*(i%2?.23:-.23)}
  }))
}
