import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calls } from '../src/audio/score'
import { emptyHistory, record } from '../src/game/timeline'
import { world } from '../src/view/time/earth'
import { outlook } from '../src/view/time/basin'
import { Stage, type Moment } from '../src/view/time/model'
import { contour, phraseShape } from '../src/view/time/phrases'
import { scene, stride } from '../src/view/time/shoreline'
import { curve, origins, trajectories } from '../src/view/time/voices'

function view():Moment {
  return {age:3,seed:297312,t:301,night:1,glow:1,wind:.42,sustain:0,reduced:false,
    history:emptyHistory(),mode:'wide',angle:1,scale:0,voice:0,inspect:19,distance:0,travel:0}
}

test('the two later walks keep their own shapes, quiet spaces and westbound bearings',()=>{
  const seed=110485
  for(const cosmic of [false,true]) {
    const cards=[]
    const shapes=new Set<number>()
    let quiet=0, large=0, previous=-1, last=-10020
    for(let n=-10000;n<=10000;n++) {
      const item=scene(seed,n,cosmic)
      cards.push(item)
      if(!item) {
        quiet++
        continue
      }
      shapes.add(item.kind)
      assert.ok(item.offset>=65 && item.offset<=stride-65)
      assert.ok(item.r<=103 && item.opacity>0 && item.opacity<=1)
      if(item.kind<3)continue
      large++
      assert.notEqual(item.kind,previous)
      assert.ok(n-last>=3)
      previous=item.kind
      last=n
    }
    assert.ok(quiet>7500 && quiet<10000)
    assert.ok(large>=3332 && large<=3335)
    assert.equal(shapes.size,cosmic ? 5 : 6)
    for(let n=10000;n>=-10000;n--)assert.deepEqual(scene(seed,n,cosmic),cards.pop())
  }
})

test('the station travels as a complete object on either side of the first pullback',()=>{
  const s=view(),p=new Stage(1)
  const a=p.keys(0), b=p.keys(4)
  for(const scale of [0,.02,.07,.135,.188,.215]) {
    s.scale=scale
    for(const distance of [-524,-101,0,446,625]) {
      s.distance=distance
      const camera=outlook(s,p)
      const left=camera.map(a), right=camera.map(b)
      assert.ok(Math.abs((right.x-left.x)-(b.x-a.x)*camera.scale)<1e-9)
      assert.ok(Math.abs((right.y-left.y)-(b.y-a.y)*camera.scale)<1e-9)
      assert.ok(camera.visible>0)
    }
  }
  for(const d of [-9e12,-800,800,9e12]){
    s.distance=d
    const camera=outlook(s,p)
    assert.equal(camera.visible,0)
    assert.ok(Math.abs(camera.x)<1300)
  }
})

test('the score determines the four contours and silence cannot invent a guest',()=>{
  const s=view()
  for(let i=0;i<4;i++) {
    const notes=calls[i]
    const shape=contour(s,i)
    assert.deepEqual(shape.map(n=>n.at),notes.map(n=>n.at))
    assert.deepEqual(shape.map(n=>n.pitch),notes.map(n=>n.pitch-notes[0].pitch))
  }
  assert.deepEqual(contour(s,4),[])
  assert.deepEqual(contour(s,5),[])
  s.history.whistle=true
  assert.deepEqual(contour(s,4).map(n=>n.pitch),[0,-2])
  s.history.exchange='joined'
  record(s.history,2,'lake','cast',91,292,1,'throw')
  assert.deepEqual(contour(s,5),[])
  record(s.history,2,'lake','offer',104,292,1,'offer')
  assert.equal(contour(s,5).length,1)
  record(s.history,2,'lake','reply',107,292,1,'throw')
  assert.deepEqual(contour(s,5).map(n=>n.at),[0,.32,.535,.69])
})

test('late phrases remain inside the picture and outside small landscape controls',()=>{
  const s=view(),p=new Stage(1)
  s.history.whistle=true
  record(s.history,2,'lake','reply',107,292,1,'throw')
  let seen=0
  for(let n=0;n<80;n++) {
    s.seed=912836+n*51
    s.t=n*19+8
    s.distance=n%4===0 ? 0 : 3835*n-93506
    for(let j=6;j<=100;j++) {
      s.scale=j/100
      const l=outlook(s,p)
      for(let v=0;v<6;v++) {
        s.voice=v
        const {tracks}=trajectories(s,origins(s,p),l)
        const line=tracks.at(-1)!
        assert.ok(line.chosen && line.hue===v)
        const {path}=curve(s,line)
        if(j>29) {
          const end=path.at(-1)!
          assert.ok(Math.hypot(end.x-line.target.x,end.y-line.target.y)<.0001)
        }
        const phrase=phraseShape(s,path,v)
        if(!phrase)continue
        for(const {point:{x,y}} of phrase.points) {
          assert.ok(x>=5&&x<=635&&y>=5&&y<=355)
          assert.ok(x>269 || y>=61)
          assert.ok(x<130 || x>515 || y<=240)
          seen++
        }
      }
    }
  }
  assert.ok(seen>140000)
})


test('the thread stays on the western slope through the pullback',()=>{
  const s=view(),p=new Stage(1)
  s.history.whistle=true
  record(s.history,2,'lake','reply',107,292,1,'throw')
  for(const distance of [-867432,-225,0,304,47288]){
    s.distance=distance
    for(const reduced of [true,false]){
      s.reduced=reduced
      s.scale=.15
      let prior=world(s).r
      for(let i=151;i<=528;i++){
        s.scale=i/1000
        const planet=world(s)
        assert(planet.r<prior)
        prior=planet.r
        if(i<235)continue
        const {tracks}=trajectories(s,origins(s,p),outlook(s,p))
        const town=tracks.find(line=>line.role===0)!.origin
        const {x,y}=planet.anchor
        assert.ok(Math.hypot(x-town.x,y-town.y)<1e-7,'losing the town at '+s.scale)
        assert.ok(x>160&&x<396&&y>61&&y<236,'off the map at '+s.scale)
      }
    }
  }
})
