import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STAGE, GROUND } from '../src/game/map'
import { CHUNK, position, translate, world } from '../src/game/state'
import { spanAt } from '../src/art/trail/compose'
import { describe, GAPS, railY, shelter, STRIP, trailAt, trailY } from '../src/art/trail/route'

const ages = [0,1,2,3] as const
const seed = 0x8765cdef

test('ordinary route covers each authored interval and all three short connectors', () => {
  let cursor:number=STAGE.station.min
  while(cursor<STAGE.ridge.max) {
    const span=spanAt(cursor)
    assert.equal(span.start,cursor)
    assert.deepEqual(spanAt(cursor+span.w-.125),span)
    assert.equal(span.town,Object.values(STAGE).some(t=>t.min<=cursor && cursor<t.max))
    for(const age of ages) {
      assert.equal(trailY(seed,age,cursor),GROUND)
      assert.equal(trailY(seed,age,cursor+span.w-1),GROUND)
    }
    cursor+=span.w
  }
  assert.equal(cursor,STAGE.ridge.max)
  for(const age of ages) {
    assert.equal(railY(seed,age,STAGE.station.min-1),327)
    for(let i=0;i<=212;i++)assert.equal(railY(seed,age,STAGE.station.max+i),327)
    assert.equal(trailAt(seed,age,GAPS[1]+128).ground,'wood')
    assert.equal(trailAt(seed,age,GAPS[1]+128).cue,'creek')
    assert.equal(trailAt(seed,age,GAPS[2]+128).cue,'wind')
  }
})

test('10,000 signed strips per age revisit the same bend across origin rebases and reversals', () => {
  assert.equal(CHUNK,STRIP)
  for (const age of ages) {
    const habitats=new Set<string>()
    let visitors=0, highest=GROUND, lowest=GROUND
    for (const sign of [-1,1]) {
      const center = sign<0?STAGE.station.min-128:STAGE.ridge.max+128
      const pos=position(center+.375)
      const fingerprints:number[]=[]
      let lastVisitor=-10
      for(let i=0;i<5000;i++) {
        const x=world(pos)
        const {start,w,town}=spanAt(x)
        assert.equal(w,STRIP)
        assert.equal(start,center-128+sign*i*STRIP)
        assert.equal(pos.local,.375)
        assert.equal(town,false)
        const scene=describe(seed,age,start)
        const surface=trailAt(seed,age,x)
        if(scene.visitor) {
          assert.ok(i-lastVisitor>=3)
          lastVisitor=i
          visitors++
        }
        habitats.add(scene.kind)
        assert.ok(Number.isFinite(scene.depth) && scene.depth>=0 && scene.depth<=1)
        if(scene.kind==='porch') assert.equal(surface.cue,'radio')
        if(scene.kind==='trestle') assert.equal(surface.cue,'creek')
        // Every pixel along the strip, including its join to the next one.
        let y=trailY(seed,age,start-1)
        for(let j=0;j<STRIP;j++) {
          const next=trailY(seed,age,start+j)
          if(!Number.isFinite(next)||Math.abs(next-y)>1) assert.fail('broken seam at '+(start+j))
          highest=Math.min(highest,next)
          lowest=Math.max(lowest,next)
          y=next
        }
        const diff=railY(seed,age,start)-railY(seed,age,start-1)
        assert.ok(Math.abs(diff)<=2)
        fingerprints.push(scene.seed)
        translate(pos,sign*(STRIP-.375))
        translate(pos,sign*.375)
      }
      for(let i=4999;i>=0;i--) {
        translate(pos,-sign*STRIP)
        const x=world(pos)
        assert.equal(x,center+.375+sign*i*STRIP)
        assert.ok(pos.local>=0&&pos.local<CHUNK)
        const again=describe(seed,age,spanAt(x).start)
        assert.equal(again.seed,fingerprints[i])
      }
      assert.equal(world(pos),center+.375)
    }
    assert.ok(habitats.size>=7)
    assert.ok(visitors>150&&visitors<2100)
    assert.ok(lowest>GROUND && highest<GROUND)
  }
})

test('no short repeat at a signed 32-bit wrap, and reloading does not change an approach',()=>{
  const xs=[STAGE.station.min-STRIP,STAGE.ridge.max,STAGE.ridge.max+STRIP*98431]
  for(const start of xs) {
    const little=describe(seed,0,start)
    const far=describe(seed,0,start+Math.sign(start)*2**32*STRIP)
    assert.notEqual(little.seed,far.seed)
    const pos=position(start+101.75)
    const restored=JSON.parse(JSON.stringify(pos))
    const after=describe(seed,0,spanAt(world(restored)).start)
    assert.deepEqual(after,little)
    assert.notEqual(describe(seed+1,0,start).seed,little.seed)
  }
})


test('the long changes of cover and light enter gently and leave open views',()=>{
  for(const age of ages) for(const side of [-1,1]) {
    const home=side<0 ? STAGE.station.min : STAGE.ridge.max
    const seen=new Set<string>(), lengths=new Set<number>()
    let closed=0, clear=0, start=0
    let previous=shelter(seed,age,home)
    assert.equal(previous.level,0)
    for(let i=1;i<32000;i++) {
      const x=home+side*i*16
      const current=shelter(seed,age,x)
      if(current.level===1) {
        seen.add(current.kind)
        closed++
      }
      if(current.level===0)clear++
      assert.ok(Math.abs(current.level-previous.level)<=.045)
      if(current.id!==previous.id) {
        assert.equal(current.level,0)
        assert.equal(previous.level,0)
        lengths.add(i-start)
        start=i
      }
      previous=current
    }
    assert.ok(closed>5000 && clear>6000)
    assert.ok(seen.size>=2 && lengths.size>20)
  }
})
