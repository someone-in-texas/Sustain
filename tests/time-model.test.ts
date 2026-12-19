import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Stage, ages, keyX, keyY, year, pitch, windowAt, terrain, score, knocks, travelLength, waterLength, itinerary } from '../src/view/time/model'
import type { History, Trace } from '../src/game/memory'
const close = (a: number, b: number) => assert.ok(Math.abs(a-b) < 1e-7, [a,b].join(' vs '))
const bare: History = {
  distances: [0,0,0,0], elapsed: [0,0,0,0], keys: [], knocks: [], lake: 0,
  bounces: 0, casts: 0, exchange: 'none', whistle: false, traces: []
}

test('station view is an orthographic section from the same world', () => {
  const stage = new Stage()
  for (const [x,y] of [[0,0],[keyX,keyY],[152,230],[344,273],[442,177],[639,359]]) {
    const p = stage.project(x,y,0)
    close(p.x,x); close(p.y,y)
  }
  for (const age of ages) close(stage.keys(age).x, keyX)
  close(stage.plane(344,278),278)
})

test('the same keyboard survives both directions and a halfway stop', () => {
  const cam = new Stage(.5)
  const before = cam.keys(2)
  let span = -1
  for (let step = 0; step <= 100; step++) {
    cam.set(step / 100, 0, false)
    for (const a of ages) {
      const k = cam.keys(a), next = cam.keys(a+1)
      assert.ok(k.depth > next.depth)
      assert.ok(k.x <= next.x + 1e-8)
      close(cam.plane(k.x,keyY),k.y)
      close(cam.local(a,keyX,keyY).x,k.x)
      close(cam.local(a,keyX,keyY).y,k.y)
    }
    const width = cam.keys(4).x - cam.keys(0).x
    assert.ok(width > span)
    span = width
  }
  assert.ok(cam.keys(0).x > 80 && cam.keys(4).x < 640)
  const after = cam.set(.5,0,false).keys(2)
  assert.deepEqual(before,after)
  cam.set(.5,19,true)
  close(cam.keys(2).x, before.x-19)
  close(cam.keys(0).y, cam.keys(4).y)
})

test('signed sky sections rebase and revisit across 20,001 segments', () => {
  const span = 173
  const seen = []
  for (let i=-10000; i<=10000; i++) {
    const d = i*span + 42.75
    const cell = windowAt(d,span)
    assert.equal(cell.first,i)
    close(cell.offset,42.75)
    seen.push(terrain(332,d,span))
    close(terrain(332,i*span-1e-5,span), terrain(332,i*span+1e-5,span))
  }
  for (let i=10000; i>=-10000; i--) {
    const v = terrain(332,i*span+42.75,span)
    assert.equal(v,seen.pop())
    assert.ok(v >= 0 && v <= 1)
  }
})

test('overlapping records retain order and do not invent a skipped lake', () => {
  const rest: Trace = {kind:'rest',x:152,endX:152,t:1,duration:32000,place:'station',face:1,age:1,pose:'sit'}
  const marks = score({...bare,traces:[{...rest, kind:'play', t:1.01,duration:0}, rest, {...rest, kind:'play', t:32001.2,duration:.01}]},1)
  assert.equal(marks.length,3)
  assert.ok(marks[0].start < marks[1].start)
  assert.ok(marks[1].start < marks[0].end)
  assert.ok(marks[0].end < marks[2].start)
  assert.ok(marks[0].start > year(1) - pitch/2 && marks[2].end < year(1) + pitch/2)
  assert.deepEqual(score(bare,2),[])
  assert.deepEqual(knocks(bare),[])
  assert.deepEqual(knocks({...bare,knocks:[.13,2.5]}),[0,.13,2.63])
  assert.equal(waterLength(0),0)
  assert.ok(waterLength(14400) > waterLength(120))
  assert.ok(travelLength(82000) > travelLength(800))
})

test('unfolded walks retain their turn, pause, camera cut and signed end positions',()=>{
  const first:Trace={kind:'walk',x:152,endX:1722,t:1,duration:19,place:'trail',face:1,age:2,pose:'walk'}
  const reverse:Trace={...first,x:1722,endX:388,t:20,duration:13.6,face:-1}
  const pause:Trace={...first,x:388,endX:388,t:33.6,duration:1240,kind:'rest',pose:'stand'}
  const room:Trace={...first,x:27,endX:211,t:1287,place:'motel',duration:2}
  const h={...bare,distances:[0,0,3088,0],traces:[room,pause,first,reverse]}
  const [a,b,c,d]=itinerary(h,first)
  assert.equal(a.trace,first)
  assert.equal(b.trace,reverse)
  assert.equal(c.trace,pause)
  assert.equal(d.trace,room)
  assert.ok(a.y>a.v && b.y<b.v)
  close(a.x,-39-19*travelLength(3088))
  close(a.u,b.x)
  close(a.v,b.y)
  close(b.u,c.x)
  close(c.y,c.v)
  assert.ok(c.u-c.x > b.u-b.x)
  assert.ok(d.x>c.u && d.y!==c.v)
  assert.deepEqual(itinerary(bare,first),[])
})
