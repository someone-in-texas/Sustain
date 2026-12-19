import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Actor, Age } from '../src/art/types'
import { headHeight, viewerEnd, viewerHold, viewerPhase } from '../src/game/eyepiece'
import { drawArm } from '../src/art/character/hands'
import { paintFor } from '../src/art/character/paint'
import { portrait } from '../src/art/character/portrait'
import { FLOOR, Ink, LEFT, W } from '../src/art/character/raster'
import { poseFor } from '../src/art/character/rig'

const ages=[0,1,2,3] as const
function visitor(age:Age,reduced=false):Actor {
  return {age,x:304,y:278,face:1,phase:0,pose:'stand',rabbit:age===0,
    t:22,wind:.3,night:.45,glow:.85,sustain:0,seed:1997,reduced}
}

test('her eye and fingers stay on the instrument as she breathes and holds Sustain',()=>{
  const b=new Ink()
  const pixel=(x:number,y:number)=>b.pixels[(FLOOR+y)*W+LEFT+x]
  for(const age of ages)for(const reduced of [false,true]) {
    const a=visitor(age,reduced)
    const p=paintFor(a)
    const eye=179+headHeight[age]-a.y
    for(const look of [.27,.35,.47,1.5,3.95,viewerHold]){
      const f=poseFor({...a,t:22+look,sustain:look>1?1:0,viewer:{look,elapsed:0}})
      // Pupil in portrait space, rounded the same way as a painted dot.
      const c=Math.cos(f.tilt),s=Math.sin(f.tilt)
      assert.equal(Math.round(f.neck[0])+Math.round(8*c+13*s),13)
      assert.equal(Math.round(f.neck[1])+Math.round(8*s-13*c),eye)
      b.pixels.fill(0)
      portrait(b,p,f)
      drawArm(b,p,f,f.nearArm,true)
      assert.equal(pixel(15,eye-5),p.salt[3])
      const [x,y]=f.nearArm.tip
      if(age===0) {
        assert.deepEqual([x,y],[28,eye+5])
        assert.ok(pixel(x,y))
        assert.deepEqual(f.toy?.ear,f.farArm.tip)
      } else {
        // The brass centre remains visible between finger and thumb.
        assert.deepEqual([x,y],[43,eye+16])
        assert.ok(pixel(x,y-3)&&pixel(x,y+3))
        assert.equal(pixel(x,y),0)
      }
    }
  }
})

test('a repeated look picks up the closing gesture and a step in either direction frees her hand',()=>{
  for(const age of ages) {
    const a=visitor(age)
    const look=(t:number)=>poseFor({...a,viewer:{look:t,elapsed:0}})
    assert.deepEqual(look(0),poseFor(a))
    assert.deepEqual(look(viewerEnd),poseFor(a))
    for(const t of [3.95,5.04,5.18,5.25])assert.deepEqual(look(t),look(viewerPhase(t)))
    for(const face of [1,-1] as const)for(const phase of [0,.27,.56,.82]){
      const step:Actor={...a,pose:'walk',face,phase}
      const release=(elapsed:number)=>poseFor({...step,viewer:{look:1,elapsed}})
      for(let i=1;i<=10;i++) {
        const f=release(i/60)
        const {shoulder,wrist}=face===1 ? f.nearArm : f.farArm
        const span=Math.hypot(wrist[0]-shoulder[0],wrist[1]-shoulder[1])
        assert.ok(span<=[29,38,38,36][age]+1e-6)
        if(age===0)assert.deepEqual(f.toy?.ear,(face===1?f.farArm:f.nearArm).tip)
      }
      assert.deepEqual(release(.17),poseFor(step))
    }
  }
})
