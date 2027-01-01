import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {walkingHit,pedalHit} from '../src/ui/pick'
import {fresh,position} from '../src/game/state'
import {ANCHORS as A, STAGE} from '../src/game/map'
import {spiralCenter} from '../src/art/valley/starlight'

test('painted things hit independently of nearby standing positions',()=>{
  const s=fresh(345)
  s.mode='walk'
  const point=(x:number,y:number)=>{
    const hit=walkingHit(s,x,y)
    return hit==='cassette'?hit:hit?.id
  }
  assert.equal(point(120,247),'cassette')
  assert.equal(point(163,274),'cassette')
  assert.equal(point(238,165),'piano')
  assert.equal(point(335,112),undefined)
  assert.equal(point(337,220),'tree')
  assert.equal(point(66,210),'soda')
  assert.equal(point(107,211),'soda')
  assert.equal(point(123,211),'soda')
  assert.equal(point(129,211),'piano')
  assert.equal(point(123,247),'cassette')
  assert.equal(point(-20,175),'phone')
  assert.equal(point(46,210),'phone')
  assert.equal(point(47,210),'soda')
  assert.equal(point(285,220),'tree')
  assert.equal(point(403,220),'tree')
  assert.equal(point(107,247),'cassette')
  assert.equal(point(13,165),'phone')
  assert.equal(point(STAGE.motel.x+529,117),'motel')
  s.age=2
  assert.equal(point(335,112),'tree')
  s.pos=position(A.dock)
  const c=spiralCenter(2048,false)
  assert.equal(c.x,577)
  assert.deepEqual(walkingHit(s,2048+c.x,c.y,true),{id:'dock',x:A.dock})
  s.met=true
  assert.equal(walkingHit(s,2048+c.x,c.y,true),undefined)
  s.inside='motel'
  assert.equal(point(601,260),'cassette')
  assert.equal(point(197,149),'lamp')
  assert.equal(point(131,150),'tv')
  assert.equal(point(432,193),'ice')
  assert.equal(point(432,239),'bed')
  s.inside='observatory'
  assert.equal(point(430,59),'lens')
  assert.equal(point(310,193),'lens')
  assert.equal(point(502,205),'notes')
})

test('the final brass toe can take a tap, her shoe and the cassette cannot',()=>{
  assert(pedalHit(189,270))
  assert(pedalHit(200,267))
  assert(!pedalHit(168,275))
  assert(!pedalHit(174,249))
  assert(!pedalHit(154,280))
})
