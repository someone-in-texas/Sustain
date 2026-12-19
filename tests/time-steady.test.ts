import { test } from 'node:test'
import assert from 'node:assert/strict'
import { poseFor } from '../src/art/character/rig'
import type { Ctx } from '../src/art/types'
import { emptyHistory, record } from '../src/game/timeline'
import { echoTimes, section } from '../src/view/time/figures'
import { ages, knocks, Stage, type Moment } from '../src/view/time/model'
import { filament } from '../src/view/time/paint'

function scene():Moment {
  const h=emptyHistory()
  h.knocks=[.213,.617,.32,.84]
  h.keys=[7,3]
  h.exchange='joined'
  record(h,0,'station','knock',2,152,1,'knock')
  record(h,1,'observatory','focus',95,282,1,'turn')
  return {age:3,seed:297312,t:730.34,night:1,glow:1,wind:.35,sustain:0,reduced:false,
    history:h,angle:.72,scale:0,distance:27.5,travel:0,mode:'turn',inspect:10,voice:0}
}

test('a thread can double back and cross a shared row without losing light',()=>{
  const pixels:number[][]=[]
  const runs:number[]=[]
  const c={
    globalAlpha:.8,
    fillRect(x:number,y:number,w:number,h:number) {
      assert.equal(c.globalAlpha,.4)
      assert.equal(h,1)
      runs.push(w)
      for(let i=0;i<w;i++)pixels.push([x+i,y])
    }
  } as unknown as Ctx
  const path=[[-2.25,1.21],[0,1],[3,1],[3.2,1.1],[1,1],[1,-2],[4,1],[1,1]]
  filament(c,path.map(([x,y])=>({x,y})),'#fff','#000',.5,0)
  assert.equal(c.globalAlpha,.8)
  assert.equal(runs[0],6)
  assert.deepEqual(pixels,[
    [-2,1],[-1,1],[0,1],[1,1],[2,1],[3,1],[2,1],[1,1],
    [1,0],[1,-1],[1,-2],[2,-1],[3,0],[4,1],[3,1],[2,1],[1,1],
  ])
})

test('the visible spacing retains the full tape even when a long phrase plays faster',()=>{
  const s=scene()
  for(const [gaps,offsets] of [
    [[],[]],[[.25],[0,.25]],[[.25,.125],[0,.25,.375]],
    [[.25,.125,.125,8],[0,.25,.375,.5,8.5]],[[.5,-1,.25],[0,.5,.5,.75]],
  ]) {
    s.history.knocks=gaps
    assert.deepEqual(knocks(s.history),offsets)
    if(gaps.length===4)assert.equal(echoTimes(s).at(-1),5)
    assert.deepEqual(knocks(s.history),offsets)
  }
})

test('breathing moves each projected shoulder continuously while her head stays balanced',()=>{
  const s=scene(),p=new Stage(s.angle,s.distance)
  for(const age of ages) {
    let prior=section(s,p,age)
    const neck=poseFor(prior.a).neck
    let low=Infinity,high=-Infinity,eyesOpen=false,blink=false,look=0
    for(let j=1;j<=600;j++) {
      s.t=730.34+j/60
      const f=section(s,p,age), body=poseFor(f.a)
      assert.deepEqual(body.neck,neck)
      assert.ok(Math.hypot(f.from.x-prior.from.x,f.from.y-prior.from.y)<.03)
      assert.ok(Math.abs(f.hem.x-prior.hem.x)<.01)
      low=Math.min(low,f.from.y)
      high=Math.max(high,f.from.y)
      eyesOpen ||= !body.blink
      blink ||= body.blink
      look=Math.max(look,Math.abs(body.tilt-poseFor(prior.a).tilt))
      prior=f
    }
    assert.ok(high-low>1.3)
    assert.ok(eyesOpen&&blink)
    assert.ok(look<.012)
    if(age===1||age===2)assert.ok(look>0)
    s.t=730.34
  }
})

test('the same hand lifts, anticipates and settles between the five recorded contacts',()=>{
  const s=scene(),p=new Stage(1)
  s.angle=1
  s.selected=s.history.traces[0]
  const times=echoTimes(s)
  for(const age of [0,3] as const) {
    const rest=section(s,p,age)
    const neck=poseFor(rest.a).neck
    let prior
    for(let i=0;i<900;i++) {
      s.inspect=i/300
      s.t=730.34+s.inspect
      const f=section(s,p,age)
      assert.deepEqual(poseFor(f.a).neck,neck)
      if(prior)assert.ok(Math.hypot(f.wrist.x-prior.x,f.wrist.y-prior.y)<1.2)
      prior=f.wrist
    }
    const target=p.local(age,192,201)
    for(const beat of times) {
      s.inspect=beat
      const f=section(s,p,age)
      assert.equal(f.u.knock,1)
      assert.deepEqual(f.finger,target)
    }
    s.inspect=times[2]-.1
    assert.equal(section(s,p,age).u.knock,0)
    s.inspect=10
    assert.deepEqual(section(s,p,age).finger,rest.finger)
  }
})
