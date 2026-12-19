import { test } from 'node:test'
import assert from 'node:assert/strict'
import { poseFor } from '../src/art/character/rig'
import { emptyHistory, record } from '../src/game/timeline'
import { Stage, type Moment, type Point } from '../src/view/time/model'
import { branch, postLocation, treeSections } from '../src/view/time/hall'
import { section } from '../src/view/time/figures'

function coincident(a:Point,b:Point) {
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8)
}

test('the same growing limb passes through all four forks as the view opens and closes',()=>{
  const original=treeSections(new Stage(0))
  for(const tree of original)coincident(tree,{x:344,y:273})
  for(const reduced of [true,false])for(const pan of [-253.75,0,319]) {
    const p=new Stage()
    const forward=[]
    for(let j=20;j<=100;j++){
      p.set(j/100,pan,reduced)
      const roots=treeSections(p)
      forward.push(roots)
      for(let i=0;i<3;i++) {
        const a=roots[i],b=roots[i+1]
        assert.ok(b.girth>a.girth && b.reach>a.reach)
        coincident(a.fork,branch(roots,p,i,0))
        coincident(b.fork,branch(roots,p,i,1))
        assert.ok(a.fork.x<b.fork.x)
      }
      const post=postLocation(p,4)
      if(post.show>0) {
        // Include the lip of the empty fallboard and the width of the iron.
        assert.ok(post.x>p.local(3,226,209).x)
        assert.ok(post.x<p.local(4,167,209).x)
      }
    }
    for(let j=100;j>=20;j--)assert.deepEqual(treeSections(p.set(j/100,pan,reduced)),forward.pop())
  }
})

test('the stone and the silver hair stay separate through the halfway turn and selected returns',()=>{
  const h=emptyHistory()
  h.knocks=[.16,.86]
  h.exchange='both'
  const offer=record(h,2,'lake','offer',90,411,1,'offer')
  record(h,2,'lake','cast',94,411,1,'throw')
  const reply=record(h,2,'lake','reply',96,411,1,'throw')
  const rest=record(h,2,'lake','rest',121,411,1,'stand')
  const p=new Stage()
  for(const reduced of [false,true])for(const distance of [0,62,-121]) {
    for(let j=39;j<=100;j++) {
      const angle=j/100
      p.set(angle,distance,reduced)
      const s:Moment={age:3,t:301+j*.036,angle,mode:'turn',night:1,glow:1,sustain:0,wind:.3,
        reduced,seed:777,history:h,voice:0,scale:0,inspect:0,distance,travel:0}
      const elder=section(s,p,3)
      const {neck,tilt}=poseFor(elder.a)
      // The low knot is centered near (-18,-4) in the rotated neck frame.
      const bun=p.local(3,elder.a.x+neck[0]-18*Math.cos(tilt)+4*Math.sin(tilt),
        elder.a.y+neck[1]-18*Math.sin(tilt)-4*Math.cos(tilt))
      for(const selected of [undefined,offer,reply,rest])for(const inspect of [.1,.31,.45,.8]){
        const shore=section({...s,selected,inspect},p,2)
        if(shore.show<.08)continue
        const gap=Math.hypot(bun.x-shore.finger.x,bun.y-shore.finger.y)
        assert.ok(gap>(selected ? 15 : 21))
        if(!selected && j===50)assert.ok(shore.a.phase<.4)
        if(!selected && j===100)assert.ok(shore.a.phase>.4)
      }
    }
  }
})
