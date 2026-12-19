import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {poseFor} from '../src/art/character/rig'
import {ANCHORS as A} from '../src/game/map'
import type {Actor} from '../src/art/types'

test('the first spoke stays under the fingers at every age, including both children on the step',()=>{
  for(const age of [0,1,2,3] as const)for(const role of (age===2?['companion']:[undefined]) as (undefined|'companion')[]){
    const y=age===0||role==='companion'?255:278
    for(let i=0;i<=120;i++) {
      const phase=i/120,t=phase*Math.PI*2
      const a:Actor={x:A.lens,y,age,role,pose:'turn',face:1,night:.4,sustain:0,reduced:false,
        wind:0,phase,t:33+i/60,glow:1,seed:19}
      const {nearArm:{fingers,tip}}=poseFor(a)
      assert.equal(fingers,'grasp')
      assert.ok(Math.hypot(a.x+tip[0]-316-Math.sin(t)*10,a.y+tip[1]-195+Math.cos(t)*10)<.02)
    }
  }
})
