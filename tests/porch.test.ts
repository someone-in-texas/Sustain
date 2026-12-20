import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game, still } from '../src/game/game'
import { fresh, position } from '../src/game/state'
import { restore, saveText } from '../src/game/storage'
import { threads } from '../src/game/timeline'
import { nearby, collarBeat, watch } from '../src/game/glance'
import { resident } from '../src/art/trail/route'
import { walkingHit } from '../src/ui/pick'
import { describePicture } from '../src/ui/descriptions'
import { poseFor } from '../src/art/character/rig'

function walk(x:number,face:1|-1=-1,seed=803){
  const s=fresh(seed)
  s.mode='walk'
  s.face=face
  s.pos=position(x)
  return new Game(s)
}

test('the porch and its cat agree from both directions, even with a high seed',()=>{
  for(const seed of [1,1447,3301277376,4294967295])for(const face of [1,-1] as const){
    const x=-580
    const g=walk(x-face*122,face,seed)
    const v=resident(seed,0,x)
    assert.ok(v)
    assert.equal(v.kind,'cat')
    assert.equal(v.x,x)
    assert.deepEqual(nearby(seed,0,g.x,face),v)
    assert.equal(nearby(seed,0,g.x,-face),undefined)
    const aim=walkingHit(g.s,x,v.y-17)
    assert.ok(aim&&aim!=='cassette'&&aim.id==='animal')
    assert.equal(aim.face,face)
    g.walkTo(aim.x,undefined,aim.face)
    g.advance(4.07)
    assert.equal(g.x,x-52*face)
    assert.equal(g.glance.current?.show,1)
    assert.equal(g.s.history.traces.some(m=>m.kind==='collar'),false)
    assert.match(describePicture(g.s),/white paws/)
    assert.equal(g.s.face,face)
    g.advance(.45)
    assert.equal(g.drain().filter(q=>q.type==='collar').length,1)
  }
})

test('a live contact, its single recall and a reload at the porch share one location',()=>{
  for(const reduced of [false,true]){
    let g=walk(-528)
    g.settings={...g.settings,reduced}
    g.advance(3.35)
    const contact=g.s.history.traces.find(m=>m.kind==='collar')
    assert.ok(contact)
    assert.equal(contact.x,-528)
    assert.ok(Math.abs(contact.t-3.2)<.068)
    assert.ok((g.glance.current?.paw??0)>.9)
    const [ding]=g.drain().filter(q=>q.type==='collar')
    assert.equal(ding.t,contact.t)
    assert.equal(ding.pan,-.29)
    const recovered=restore(JSON.parse(saveText(g.s)))
    assert.ok(recovered)
    g=new Game(recovered,g.settings)
    g.advance(27)
    assert.equal(g.drain().some(c=>c.type==='collar'),false)
    const thread=threads(g.s.history).find(t=>t.mark.kind==='collar')
    assert.ok(thread)
    assert.equal(thread.mark.t,contact.t)
    assert.equal(g.s.history.traces.filter(m=>m.kind==='collar').length,1)
    g.s.mode='turn'
    g.s.reached=true
    const now=g.s.t
    g.follow(thread.mark)
    g.advance(6)
    const heard=g.drain().filter(q=>q.type==='collar')
    assert.equal(heard.length,1)
    assert.equal(heard[0].t,now+collarBeat)
  }
})

test('no new trace, invitation, or sound if she walks past or leaves early',()=>{
  for(const dt of [0,.35,1.81,2.98]){
    const g=walk(-528)
    g.advance(dt)
    g.advance(2.77,{...still(),horizontal:-1})
    g.advance(10)
    assert.equal(g.glance.current,undefined)
    assert.equal(g.drain().some(q=>q.type==='collar'),false)
    assert.equal(g.s.history.traces.some(q=>q.kind==='collar'),false)
    assert.equal(threads(g.s.history).some(q=>q.mark.kind==='collar'),false)
    assert.equal(g.s.mode,'walk')
    assert.ok(Math.abs(g.x-(-528-69*2.77))<.001)
  }
})

test('the ear stays in her hand throughout the swing and the nearest paw is within reach',()=>{
  for(const face of [-1,1] as const)for(const gap of [44,52,58])for(let n=0;n<420;n++){
    const t=n/60
    const look=watch('cat',gap,-9,0,t)
    const body=poseFor({seed:31,age:0,t,reduced:false,x:300,y:278,face,phase:0,
      pose:'stand',rabbit:true,sustain:0,wind:.5,glow:1,night:0,glance:{...look,time:t,kind:'cat',x:300+face*gap}})
    const arm=face<0?body.nearArm:body.farArm
    assert.deepEqual(body.toy?.ear,arm.tip)
    if(n===192) {
      assert.equal(arm.tip[0]+27,gap)
      assert.equal(arm.tip[1],-59)
      assert.ok(look.paw>.95)
    }
  }
})
