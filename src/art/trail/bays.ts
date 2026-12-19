/** The same bends already used to grow the trees determine the scale
 * of the open water between them. Nothing here changes the footpath. */
import { STAGE } from '../../game/map'
import { hash, shelter } from './route'

export type Beach='boathouse'|'sails'|'islets'|'village'|'quiet'|'viaduct'|'steamer'
export interface Bay {
  seed:number
  index:number
  kind:Beach
  left:number
  right:number
  center:number
  landing:number
  dir:-1|1
}

const west:readonly Beach[]=['boathouse','sails','village','quiet','islets']
const east:readonly Beach[]=['islets','village','boathouse','sails','quiet']

function choose(key:number,dir:number,i:number):Beach {
  if(i<west.length) return (dir<0?west:east)[i]
  // Two outlying places only appear after the first long walk. The two
  // shores lead past them in opposite order. There is no interaction gate.
  if(i===23+hash(key,22)%3) return dir<0?'steamer':'viaduct'
  if(i===30+hash(key,27)%4) return dir<0?'viaduct':'steamer'
  const block=Math.floor(i/6)
  const n=hash(key,block,0x44b8)
  if(i===7+hash(key,2)%4) return 'viaduct'
  // Irregular runs of unoccupied lake survive at any distance. A full
  // six-cove stretch usually offers a mix of water, houses and woodland.
  const slot=(i+Math.floor(n/7))%6
  if(slot===0 || slot===3) return 'quiet'
  const sets:readonly (readonly Beach[])[]=[
    ['sails','village','islets','boathouse'],
    ['islets','boathouse','village','sails'],
    ['boathouse','sails','islets','village'],
    ['village','islets','boathouse','sails'],
  ]
  return sets[n%4][slot<3?slot-1:slot-2]
}

/** Exactly one description regardless of which end came into view first. */
export function bay(seed:number,dir:-1|1,index:number):Bay {
  const home=dir<0?STAGE.station.min:STAGE.ridge.max
  const sample=(n:number)=>shelter(seed,2,home+dir*(1060+n*4864+2432))
  const after=sample(index)
  const before=sample(index-1)
  const a=index===0 ? 575 : Math.round(before.distance+before.width)
  const b=Math.round(after.distance-after.width)
  const key=hash(seed,dir,0x912)
  const id=hash(key,index,0xf48d)
  const kind=choose(key,dir,index)
  const length=b-a
  const center=home+dir*Math.round((a+b)/2)
  const half=Math.floor(length/2)
  const main=kind==='viaduct'?460:kind==='steamer'?301:250
  const shift=Math.max(0,half-main-((id>>>8)%195))
  // A broad open arm on one side of the landing, with a second, smaller
  // headland as the bay widens. A narrow cove holds a single object.
  const arrival=index<3 || (id>>>11)%2===0
  const landing=center+dir*shift*(arrival?-1:1)
  return {seed:id,index,kind,left:center-half,right:center+half,center,landing,dir}
}

export function unlit(b:Bay):boolean {
  return b.kind==='boathouse' && b.index>0 && (b.index%2===0 || b.seed%3===2)
}

/** Locate only openings whose shore can intersect a 256px painting.
 * The overlapping cutoff leaves room for trees leaning out of the cove. */
export function baysFor(seed:number,start:number):Bay[] {
  const dir=start<STAGE.station.min?-1:1
  const home=dir<0?STAGE.station.min:STAGE.ridge.max
  const d=(start+128-home)*dir
  const near=Math.round((d-1060)/4864)
  const found:Bay[]=[]
  for(let index=Math.max(0,near-1);index<=near+1;index++) {
    const b=bay(seed,dir,index)
    if(start+255>=b.left-440 && start<=b.right+440 && b.kind!=='quiet') found.push(b)
  }
  return found
}
