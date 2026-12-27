import { fresh } from '../src/game/state'
import { KEY_PHRASE, MAX_TRACES } from '../src/game/timeline'

// Portable Saves 1 uses closed, bounded JSON. Keep generated schema 1
// stable across cosmetic releases. New persisted shapes need a new schema.
const str = (maxLength=64,minLength=0) => ({type:'string',minLength,maxLength})
const num = (minimum=-1e14,maximum=1e14) => ({type:'number',minimum,maximum})
const int = (maximum=Number.MAX_SAFE_INTEGER,minimum=0) => ({type:'integer',minimum,maximum})
const bool = {type:'boolean'}
const only = (v: string | number) => typeof v === 'string' ? {...str(v.length),const:v} : {...int(),const:v}
const one = (list:string[]) => ({...str(Math.max(...list.map(v => v.length))),enum:list})
const maybe = (rule:{type:string}) => ({...rule,type:[rule.type,'null']})
const arr = (items:object,maxItems:number,minItems=0) => ({type:'array',items,minItems,maxItems})
const fixed = (items:object,n:number) => arr(items,n,n)
const obj = (properties:object, required=Object.keys(properties)) => ({type:'object',additionalProperties:false,properties,required})
const fields = (keys:string[],fn:(k:string)=>object) => Object.fromEntries(keys.map(k => [k,fn(k)]))

const nat=num(0,Number.MAX_SAFE_INTEGER), unit=num(0,1), face={...int(1,-1),enum:[-1,1]}
const words=(v:string)=>one(v.split(' '))
const trace=obj({
  age:int(3),place:words('station motel lake ridge observatory trail'),
  kind:words('walk rest knock play bounce look hold listen cast reply offer turn leave focus door tape bench pull ice collar'),
  t:nat,duration:nat,x:num(),endX:num(),face,pose:words('stand walk sit play knock listen reach close throw offer bounce turn look carry whistle point pull ice')
})
Object.assign(trace.properties,{
  key:int(7),house:{type:'boolean',const:true},contact:unit,
  steps:arr(obj({at:nat,ground:words('wood carpet grass stone gravel')}),4)
})
const history=obj({
  traces:arr(trace,MAX_TRACES),elapsed:fixed(nat,6),distances:fixed(nat,6),knocks:arr(nat,4),
  keys:arr(int(7),KEY_PHRASE),lake:nat,bounces:int(),casts:int(),exchange:words('none watched joined both'),whistle:bool
})
Object.assign(history.properties,{kept:int(KEY_PHRASE,1)})
const base=fresh(1)
const overrides:Record<string,object>={
  version:only(2),seed:int(0xffffffff),age:int(3),part:int(5),
  pos:obj({segment:int(1e11,-1e11),local:num(0,256)}),inside:{...maybe(str(11)),enum:[null,'motel','observatory']},
  mode:words('walk piano scope duet echo coda exit turn wide foot chord credits'),history,
  face,friendFace:face,friendStride:unit,tapCount:{...int(5,3),enum:[3,5]},taps:arr(nat,5),
  retaking:one(['','knock','play']),draft:arr(nat,KEY_PHRASE),draftKeys:arr(int(7),KEY_PHRASE),
  noteCount:int(),cursor:int(64),pressed:int(7),channel:int(3),bounceCount:int(),
  wheel:unit,arc:unit,angle:unit,scale:unit,voice:int(5),echoCount:int(5),echoPlan:arr(nat,5),
  heardMoments:arr(int(MAX_TRACES-1),MAX_TRACES),heardVoices:arr(int(5),6),selected:int(MAX_TRACES-1,-1),
  ripples:arr(obj({at:nat,x:nat,by:words('self friend'),held:bool}),14),
  t:nat,chapterT:nat,roomT:nat,modeT:nat,stride:nat
}
const names=Object.keys(base).filter(k=>k!=='notice'&&k!=='caption')
const story=obj(fields(names,k=>{
  if(overrides[k])return overrides[k]
  const value=base[k as keyof typeof base]
  if(typeof value==='boolean')return bool
  if(typeof value==='number')return num()
  throw Error('Review portable field '+k)
}))
export const rules=JSON.stringify(obj({story,first:maybe(story)}))+'\n'
