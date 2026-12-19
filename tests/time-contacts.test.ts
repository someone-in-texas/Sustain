import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyHistory } from '../src/game/timeline'
import type { Trace } from '../src/game/memory'
import { attention, bounceTimes, keyTimes, seedOf, Stage, type Moment } from '../src/view/time/model'
import { echoTimes, section } from '../src/view/time/figures'
import { pathY } from '../src/view/time/path'
import { bearing, cluster } from '../src/view/time/space'
import { world } from '../src/view/time/earth'

function sample():Moment {
  return { age:3,seed:77804,t:341.89,night:1,glow:1,wind:.35,sustain:0,reduced:false,history:emptyHistory(),
    angle:1,scale:0,distance:0,travel:0,mode:'turn',inspect:0,voice:0 }
}
function trace(kind:Trace['kind'],t:number,key?:number):Trace {
  return {age:0,place:'station',kind,t,x:152,endX:152,duration:0,face:1,pose:'sit',key}
}
function close(a:number,b:number) {
  assert.ok(Math.abs(a-b)<1e-7,a+' versus '+b)
}

test('the lead fingertip is on the chosen key in all eight positions',()=>{
  const s=sample()
  for(let key=0;key<8;key++) {
    const m=trace('play',15,key)
    s.history.traces=[m]
    s.selected=m
    for(const angle of [1,.92,.76,.59,.5,.2,.14]) {
      const p=new Stage(angle)
      const actor=section(s,p,0)
      const target=p.local(0,178+3*key,209)
      assert.equal(actor.a.key,key)
      assert.equal(actor.u.strike,1)
      close(actor.finger.x,target.x)
      close(actor.finger.y,target.y)
    }
  }
})

test('a long hesitation folds into three seconds without changing the ratio or the contact point',()=>{
  const s=sample()
  s.history.knocks=[.472,6.04]
  s.selected=trace('knock',3)
  const first=echoTimes(s)
  assert.equal(first.length,3)
  close(first[2],3)
  close(first[1]/(3-first[1]),.472/6.04)
  const p=new Stage(.75)
  for(const beat of first)for(const age of [0,3] as const) {
    s.inspect=beat
    const actor=section(s,p,age)
    assert.equal(actor.a.pose,'knock')
    assert.equal(actor.a.phase,0)
    assert.equal(actor.u.knock,1)
    const target=p.local(age,192,201)
    close(actor.finger.x,target.x)
    close(actor.finger.y,target.y)
  }
  assert.deepEqual(s.history.knocks,[.472,6.04])
})

test('opening the brass-wheel trace keeps the grip on the handle until the spiral resolves',()=>{
  const s=sample(),p=new Stage(.81)
  s.selected={...trace('focus',19),age:1,place:'observatory',pose:'turn'}
  s.history.traces=[s.selected]
  for(let j=0;j<=20;j++) {
    s.inspect=j/20
    const f=section(s,p,1)
    const angle=f.a.phase*Math.PI*2
    const pt=p.local(1,186+Math.round(Math.sin(angle)*10),195-Math.round(Math.cos(angle)*10))
    close(f.finger.x,pt.x)
    close(f.finger.y,pt.y)
  }
  close(section(s,p,1).a.phase,.68)
})

test('compressed taps, notes and springs follow the individual recorded gaps',()=>{
  const s=sample()
  const notes=[0,.01,.25,3.21,3.55].map((t,index)=>trace('play',t,index))
  const hops=[4,4.91,6.14,18.66,20.62].map(t=>trace('bounce',t))
  s.history.traces=[...notes,...hops]
  const keys=keyTimes(s.history,notes[0])
  const leaps=bounceTimes(s.history,hops[0])
  assert.equal(keys.length,notes.length)
  assert.equal(leaps.length,hops.length)
  for(const [i,t] of [0,.085,.325,3.285,3.625].entries())close(keys[i].at,t)
  for(const [i,t] of [0,.91,2.14,14.66,16.62].map(offset=>offset*4.8/16.62).entries())close(leaps[i],t)
  s.selected=notes[0]
  for(const q of keys) {
    s.inspect=q.at
    const actor=section(s,new Stage(1),0)
    assert.equal(actor.a.key,q.key)
    assert.equal(actor.u.strike,1)
  }
})

test('First notes can breathe at the pace of Summer, even across a whole bar',()=>{
  const h=emptyHistory()
  // First four bars of Summer. Second key anticipates the pulse. Leave
  // the whole second bar to ring out before the next key.
  const times=[0,1.177,2.46,4.98,6.21,7.44,7.83,8.7]
  const phrase=times.map((t,i)=>trace('play',t+13,i))
  h.traces=phrase
  const echo=keyTimes(h,phrase[0])
  times.forEach((t,i)=>close(echo[i].at,t))
  const verySlow=[0,.085,1.2,76,182,285,386,600].map((t,i)=>trace('play',t,i))
  h.traces=verySlow
  const shortened=keyTimes(h,verySlow[0]).map(q=>q.at)
  close(shortened[0],0)
  close(shortened.at(-1)!,10)
  for(let i=1;i<shortened.length;i++){
    const gap=shortened[i]-shortened[i-1]
    assert.ok(gap>=.085-1e-8&&gap<=3.2)
  }
})

test('a sparse life has no invented key presses, bounces, throws or telescope visits',()=>{
  const s=sample(),p=new Stage(1)
  const bare=structuredClone(s.history)
  for(const age of [0,1,2,3] as const) {
    const actor=section(s,p,age)
    assert.equal(actor.a.pose,'stand')
    assert.equal(actor.seated,false)
    assert.equal(actor.wheel,false)
    assert.equal(actor.shore,false)
  }
  assert.deepEqual(s.history,bare)
  s.history.exchange='watched'
  s.history.traces.push({...trace('look',9),age:2,place:'lake'})
  assert.equal(section(s,p,2).a.pose,'point')
  s.mode='wide'
  assert.equal(section(s,p,2).a.pose,'point')
  s.history.traces.push({...trace('offer',14),age:2,place:'lake'})
  assert.equal(section(s,p,2).a.pose,'offer')
  s.history.exchange='both'
  assert.equal(section(s,p,2).a.pose,'offer')
  s.history.traces.push({...trace('reply',18),age:2,place:'lake'})
  assert.equal(section(s,p,2).a.pose,'throw')
})

test('walking or turning away releases an inspection before the physical control threshold',()=>{
  const s=sample()
  assert.equal(attention(s),0)
  s.selected=trace('play',2,4)
  for(const side of [-1,1]) {
    let previous=1
    for(let j=0;j<=130;j++) {
      s.distance=side*j
      const v=attention(s)
      assert.ok(v<=previous && previous-v<.013)
      if(j<=10)assert.equal(v,1)
      if(j>=128)assert.equal(v,0)
      previous=v
    }
  }
  s.distance=0
  s.angle=.48
  assert.equal(attention(s),0)
  s.angle=.71
  assert.equal(attention(s),1)
})

test('the complete closed piano remains in frame and the lens does not enter the roof',()=>{
  for(const reduced of [true,false]) {
    const p=new Stage(1,0,reduced)
    assert.ok(p.local(4,264,180).x<633)
    assert.ok(p.local(0,93,257).x>10)
    assert.ok(p.local(1,215,118).y>p.plane(p.keys(1).x,99))
  }
})

test('turning and walking remain independent far beyond town, including negative coordinates',()=>{
  const s=sample(),p=new Stage(1)
  const span=397
  for(const direction of [1,-1]) {
    for(let i=0;i<=10000;i++){
      const x=span*i*direction+23.25
      p.set(.63,x,false)
      const a=pathY(s,p,121,1)
      p.set(1,x+48,false)
      close(a,pathY(s,p,73,1))
      assert.ok(a>=296&&a<=330)
    }
    assert.notEqual(seedOf(s.seed,direction),seedOf(s.seed,direction+4294967296))
  }
})

test('Earth, galaxy and light stay reachable at every bearing, with a fixed reduced-motion horizon',()=>{
  const s=sample()
  for(const reduced of [true,false]) {
    s.reduced=reduced
    for(const distance of [-1e10,-4097,0,12792,9e11]){
      s.distance=distance
      for(let k=0;k<=100;k++){
        s.scale=k/100
        const e=world(s),g=cluster(s),v=bearing(s)
        assert.ok(Math.hypot(e.anchor.x-e.x,e.anchor.y-e.y)<e.r)
        assert.ok(v.x>385 && v.x<590 && v.y>48 && v.y<166)
        if(k>76)assert.ok(g.x>170 && g.x<360)
        if(reduced && k===100)assert.deepEqual(v,{x:475,y:116})
      }
    }
  }
})
