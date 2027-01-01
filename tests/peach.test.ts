import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,still} from '../src/game/game'
import {fresh,position} from '../src/game/state'
import {intent} from '../src/game/story'
import {restore,saveText} from '../src/game/storage'

function station(x=54,friendX=110,age:0|1|2|3=2){
  const s=fresh(1997)
  s.age=s.part=age
  s.mode='walk'
  s.pos=position(x)
  s.friendX=friendX
  return new Game(s)
}
const drink=(g:Game)=>g.drain().filter(q=>['soda','tab','sip','tray'].includes(q.type))
test('stop just to the right of the machine and use it without sitting back down',()=>{
  for(const age of [0,1,2,3] as const)for(const from of [60,152])for(const stop of [107,120,123]){
    const g=station(from,110,age)
    g.walkTo(stop)
    g.advance(1.2)
    assert.equal(intent(g.s),'Try the machine')
    g.action('act')
    g.advance(2)
    assert.equal(g.s.mode,'walk')
    assert.ok(Math.abs(g.x-54)<1e-8)
    assert.equal(drink(g)[0]?.type,'soda')
  }
  assert.equal(station(40).target,'phone')
  assert.equal(station(109).target,'soda')
  assert.equal(station(123).target,'soda')
  assert.equal(station(123.01).target,'piano')
  assert.equal(station(152).target,'piano')
})
test('a few extra steps either side of the phone and tree still reach the same object',()=>{
  for(const x of [-20,-12,44,46]){
    const g=station(x)
    assert.equal(g.target,'phone')
    g.action('act');g.advance(1)
    assert.equal(g.x,-4)
    assert.ok(g.s.phoneAt>=0)
  }
  assert.equal(station(46.01).target,'soda')
  for(const x of [285,294,394,403]){
    const g=station(x)
    assert.equal(g.target,'tree')
    g.action('act');g.advance(1)
    assert.equal(g.x,x<344?306:382)
    assert.equal(g.s.history.traces.filter(q=>q.kind==='look').length,1)
  }
  assert.equal(station(404).target,undefined)
})
const reload=(g:Game)=>{
  const s=restore(JSON.parse(saveText(g.s)))
  assert.ok(s)
  return new Game(s,g.settings)
}

test('two people reach one tray from either side, even reversing at full speed',()=>{
  let n=0
  for(const hz of [32,60,120,24])for(const x of [-5,34,54,66,110,152,185])
    for(const gap of [-76,-60,-47,45,63,76])for(const speed of [-127,0,119]){
      const g=station(x,x+gap)
      g.friendSpeed=speed
      g.walkTo(54,'soda')
      while(g.s.t<5 && !g.sharing)g.advance(1/hz)
      assert.ok(g.sharing,[x,gap,speed,hz].join('/'))
      assert.equal(g.x,54)
      assert.equal(g.s.friendX,110)
      assert.equal(g.s.friendFace,-1)
      assert.equal(g.friendSpeed,0)
      n++
    }
  assert.equal(n,504)
})

test('interrupt before the button, before the offer, or after the child reaches',()=>{
  for(const [elapsed,expected] of [[.251,[]],[1,['soda']],[1.5,['soda','tab','sip','tray']]] as const){
    const g=station()
    g.action('act')
    g.advance(elapsed)
    g.advance(5,{...still(),travel:-1})
    assert.deepEqual(drink(g).map(q=>q.type),expected)
    assert.equal(g.peachOnShelf,expected.length===4)
    assert.equal(g.sharing,false)
  }
  const stray=station(54,-640)
  stray.action('act')
  stray.advance(6)
  assert.deepEqual(drink(stray).map(q=>q.type),['soda'])
  assert.equal(stray.peachOnShelf,false)
})

test('an open can stays put and the tab, tilt and tray each sound once across reloads',()=>{
  let g=new Game(fresh(1997))
  g.action('assist');g.advance(3)
  for(let i=0;i<8;i++)g.key(2)
  g.advance(.7)
  g.action('next');g.action('next');g.action('assist');g.action('next')
  g.walkTo(54,'soda')
  while(g.s.sodaAt<0&&g.s.t<10)g.advance(.01)
  const t0=g.s.sodaAt
  assert.ok(t0>g.s.t)
  const sounded=[]
  for(const t of [-.07,.5,1.5,2.45,2.48,3.34,3.39,4.29,4.38,4.91]){
    g.advance(t0+t-g.s.t)
    sounded.push(...drink(g))
    assert.equal(g.peachOnShelf,t>=4.32)
    if(t<4.8){
      assert.equal(intent(g.s),'')
      g.action('act')
      assert.equal(g.s.sodaAt,t0)
    }
    g=reload(g)
  }
  assert.deepEqual(sounded.map(c=>c.type),['soda','tab','sip','tray'])
  assert.deepEqual(sounded.map(c=>Math.round((c.t-t0)*1e3)),[0,2470,3360,4320])
  assert.equal(intent(g.s),'Try the machine')
  g.advance(3)
  assert.equal(g.peachOnShelf,true)
  const h=reload(g)
  g.action('act')
  g.advance(.45)
  assert.equal(g.peachOnShelf,false)
  h.advance(2,{...still(),travel:-1})
  assert.ok(h.peachOnShelf)
  h.advance(6,{...still(),travel:-1})
  assert.equal(h.peachOnShelf,false)
})

test('the cassette takes the player away immediately and leaves the exchange behind',()=>{
  for(const t of [.15,.5,1.95,3.3,4.95]){
    const g=station()
    g.action('act')
    g.advance(t)
    g.visit('motel')
    g.drain()
    g.advance(9)
    assert.equal(g.peachOnShelf,false)
    assert.equal(g.sharing,false)
    assert.deepEqual(drink(g),[])
  }
})

test('the caption counts both cans only when the girl gets an extra',()=>{
  for(const age of [0,1,3] as const){
    const g=station(54,110,age)
    g.action('act');g.advance(.6)
    assert.equal(g.s.caption.text,age===0?'[Two cans tumble out]':'[A can tumbles]')
    g.advance(6)
    assert.deepEqual(drink(g).map(c=>c.type),['soda'])
    assert.equal(g.peachOnShelf,false)
  }
})
