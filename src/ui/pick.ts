import {ANCHORS as A, phoneLeft, phoneEdge, sodaEdge, treeReach, STAGE} from '../game/map'
import {currentTarget, world, type State, type Target} from '../game/state'
import {resident} from '../art/trail/route'

// Keyboard proximity is measured at the feet. A pointer meets the painted
// thing itself. Bounds include a few pixels of air for a finger or stylus.
type Hit = {id:Target,x:number} | {id:'animal',x:number,face:1|-1} | 'cassette'
export function walkingHit(s:State,x:number,y:number,spiral=false):Hit|undefined{
  const box=(left:number,top:number,right:number,bottom:number)=>
    x>=left&&x<=right&&y>=top&&y<=bottom
  const at=(id:keyof typeof A)=>({id,x:A[id]})
  if(s.inside==='motel'){
    if(box(574,200,630,273))return 'cassette'
    if(box(4,45,94,272))return at('door')
    if(box(91,94,171,260))return at('tv')
    if(box(171,126,228,246))return at('lamp')
    if(box(429,150,487,213))return at('ice')
    if(box(219,145,436,274))return at('bed')
    return
  }
  if(s.inside==='observatory'){
    if(box(6,60,92,279))return at('door')
    if(box(266,132,417,277)||box(275,32,459,163)&&Math.abs(y-158+(x-292)*.74)<51)return at('lens')
    if(box(440,140,598,240))return {id:'notes',x:506}
    return
  }
  if(s.age===2&&!s.met&&spiral&&currentTarget(s)==='dock')return at('dock')
  if(box(95,s.age<2?235:246,137,280)||s.age===0&&box(155,268,180,281))return 'cassette'
  if(box(phoneLeft,127,phoneEdge,265))return at('phone')
  if(box(phoneEdge,136,sodaEdge,278))return at('soda')
  if(box(129,118,266,284))return at('piano')
  if(box(A.tree-treeReach,s.age===0?157:36,A.tree+treeReach,280))return at('tree')
  if(box(452,190,580,282))return at('bench')
  const lodge=STAGE.motel.x
  if(box(lodge+213,91,lodge+348,266)||box(lodge+414,43,lodge+615,189)||
     box(lodge+493,180,lodge+532,266))return at('motel')
  if(box(A.dock-149,158,A.dock+170,292))return at('dock')
  if(box(A.overlook-63,129,A.overlook+58,281))return at('overlook')
  if(box(A.observatory-128,35,A.observatory+134,276))return at('observatory')
  if(s.age===1&&box(A.observatory-188,115,A.observatory-127,282))
    return {id:'observer',x:A.observatory-158}
  const v=resident(s.seed,s.age,x)
  if(v&&v.kind!=='trout'){
    const large=v.kind==='deer'||v.kind==='elk'
    const dx=large?43:23
    const height=large?81:v.kind==='cat'||v.kind==='rabbit'?34:61
    if(box(v.x-dx,v.y-height,v.x+dx,v.y+4)){
      const face=v.x<world(s.pos)?-1:1
      return {id:'animal',x:v.x-face*(large?88:v.kind==='cat'?52:64),face}
    }
  }
}
// The last answer is also under her shoes. Coordinates in the station,
// before the close-up crop. Only the broad brass toe and its glow respond.
export function pedalHit(x:number,y:number) {
  return x>=174&&x<=210&&y>=254&&y<=284
}
