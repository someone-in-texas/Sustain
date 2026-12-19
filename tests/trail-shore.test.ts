import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { bay, baysFor, unlit } from '../src/art/trail/bays'
import { Plate } from '../src/art/trail/brush'
import { harbour, shallows } from '../src/art/trail/harbour'
import { spanAt } from '../src/art/trail/compose'
import { GROUND, STAGE } from '../src/game/map'
import { describe, drift, shelter, trailY, trailAt } from '../src/art/trail/route'

test('paired walks preserve the clear path, open water and two distant discoveries on each shore',()=>{
  const kinds=new Set<string>()
  for(const seed of [0,401186,0xa13ba979,0xffffffff]) for(const dir of [-1,1] as const) {
    const origin=dir<0?STAGE.station.min:STAGE.ridge.max
    let clear=0, busy=0, distant=0, end=0
    for(let i=0;i<1600;i++) {
      const b=bay(seed,dir,i)
      const before=(dir<0?b.right:b.left)
      const after=(dir<0?b.left:b.right)
      assert.ok((before-origin)*dir>end)
      assert.ok(b.landing>b.left && b.landing<b.right)
      assert.equal(shelter(seed,2,b.landing).level,0)
      end=(after-origin)*dir
      const start=spanAt(b.landing).start
      const spans=baysFor(seed,start)
      kinds.add(unlit(b)?'blue':b.kind)
      if(b.kind==='quiet') {
        clear++
        assert.equal(spans.length,0)
      } else {
        busy++
        assert.deepEqual(spans,[b])
      }
      if(b.index>20&&(b.kind==='steamer'||b.kind==='viaduct')) {
        assert.ok(Math.abs(b.landing-origin)>103000)
        distant++
      }
      // The shore is scenery. Neither its silhouette nor its width may
      // change the paired walk's original grade or surface.
      const x=b.landing
      const grade=(drift(seed^0xd124,x,411)-.5)*6+(drift(seed^0x26e0,x,187)-.5)*3
      assert.equal(trailY(seed,2,x),GROUND+Math.round(grade))
      const kind=describe(seed,2,start).kind
      const wood=(kind==='trestle'||kind==='dock') && x-start>=22 && x-start<234
      const turf=kind==='glade'||kind==='flowers'
      assert.equal(trailAt(seed,2,x).ground,wood?'wood':turf?'grass':'gravel')
    }
    assert.equal(distant,2)
    assert.ok(clear>400 && busy>900)
  }
  assert.equal(kinds.size,8)
})

test('cross-plate landmarks match a single broad painting from either approach',()=>{
  const seed=0xa13ba979
  const draw=(index:number,dir:-1|1,start:number,width:number)=>{
    const p=new Plate(width,360)
    const b=bay(seed,dir,index)
    harbour(p,start,b)
    shallows(p,start,b)
    return p
  }
  for(const dir of [-1,1] as const)for(const i of [0,1,2,4,7,14,23,33]){
    const b=bay(seed,dir,i)
    if(b.kind==='quiet')continue
    const first=spanAt(b.landing).start-3*256
    const wide=draw(i,dir,first,7*256)
    for(let k=0;k<7;k++) {
      const offset=(dir>0?k:6-k)*256
      const part=draw(i,dir,first+offset,256)
      for(let x=0;x<256;x++)for(let y=0;y<360;y++) {
        const a=wide.sample(offset+x,y)
        const c=part.sample(x,y)
        if(a!==c)assert.fail([dir,b.kind,i,offset,x,y,a.toString(16),c.toString(16)].join(' '))
      }
    }
  }
})
