import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh, LEAVING, position} from '../src/game/state'
import {bay} from '../src/art/trail/bays'
import {describePicture} from '../src/ui/descriptions'
import {record} from '../src/game/timeline'

test('a pause can describe each visible gesture without giving the game away',()=>{
  const s=fresh(1997)
  assert.match(describePicture(s),/rabbit/i)
  s.tape=true
  for(let i=0;i<5;i++){
    assert.match(describePicture(s),new RegExp(i+' of 5 knocks'))
    s.taps.push(i)
  }
  assert.match(describePicture(s),/Eight/)
  for(const age of [0,1,2,3] as const){
    s.age=age
    for(const mode of ['piano','scope','duet','coda','echo','walk','exit'] as const){
      s.mode=mode
      assert.doesNotMatch(describePicture(s),/four ages|thread|brass pedal|earth|pulls away|turn the sky/i)
    }
  }
  s.mode='exit'
  s.modeT=LEAVING.rail+.5
  assert.match(describePicture(s),/train/)
  s.modeT=LEAVING.after+.15
  assert.doesNotMatch(describePicture(s),/train|star/)
  s.mode='turn'
  s.pos=position(0)
  assert.match(describePicture(s),/star/)
  s.movedStar=true
  s.angle=.1
  assert.doesNotMatch(describePicture(s),/four ages|thread|brass pedal/)
  s.angle=.96
  assert.match(describePicture(s),/four ages/)
  record(s.history,1,'observatory','focus',9,220,1,'turn')
  s.selected=0
  assert.match(describePicture(s),/young woman/)
  s.selected=-1
  s.mode='wide'
  s.pos=position(0)
  assert.doesNotMatch(describePicture(s),/child from the dock|observer|brass pedal/i)
  s.history.whistle=true
  assert.match(describePicture(s),/observer/)
  s.scale=.39
  assert.match(describePicture(s),/Earth/)
  s.scale=1
  assert.match(describePicture(s),/different colors/)
  s.mode='foot'
  assert.match(describePicture(s),/shoes.*pedal/)
})

test('an accessible route uses the same shoreline as the painting and gives bearings home',()=>{
  const s=fresh(2271)
  s.mode='walk'
  s.age=2
  for(const direction of [-1,1] as const){
    const shapes=new Set<string>()
    for(let j=0;j<36;j++){
      const place=bay(s.seed,direction,j)
      s.pos=position(place.landing)
      const line=describePicture(s)
      // Open stretches have no painted landing. Use the local strip instead.
      // Count the shore itself. A bird may be watching from the bank.
      if(place.kind!=='quiet')shapes.add(line.split('.')[0])
      assert.match(line,direction===1?/left/:/right/)
      if(place.kind==='steamer')assert.match(line,/paddle wheel/)
      if(place.kind==='viaduct')assert.match(line,/steel arch/)
      s.face=direction===-1?1:-1
      assert.equal(describePicture(s),line)
      s.face=direction
      assert.equal(describePicture(s),line)
    }
    assert.equal(shapes.size,6)
  }
})

test('a pause at the machine describes only what has happened so far',()=>{
  const s=fresh(81)
  s.pos=position(54)
  s.mode='walk'
  s.phoneAt=0
  s.t=1.5
  assert.match(describePicture(s),/cord/)
  s.sodaAt=6
  s.t=6.26
  assert.doesNotMatch(describePicture(s),/Two cans/)
  s.t=6.4
  assert.match(describePicture(s),/Two cans/)
  s.age=s.part=2
  s.sharingDrink=true
  for(const [t,pattern] of [[1.43,/slot/],[1.72,/lifts/],[2.54,/tab/],[3.34,/tips/],[4.1,/lowers/]] as const){
    s.t=6+t
    assert.match(describePicture(s),pattern)
  }
  s.t=11;s.sharingDrink=false;s.peachOnShelf=true
  assert.match(describePicture(s),/ledge/)
  s.pos=position(516)
  assert.doesNotMatch(describePicture(s),/ledge/)
})
