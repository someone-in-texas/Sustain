import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { ListeningMap } from '../src/view/time/touch'

test('listen at the closest visible cuff, the same spot after a move, and the actual colored lines',()=>{
  const hits=new ListeningMap()
  hits.body(1,{x:110,y:120},{x:110,y:180},{x:155,y:150})
  hits.body(4,{x:206,y:119},{x:211,y:187},{x:175,y:144})
  assert.equal(hits.at(111,104),1)
  assert.equal(hits.at(169,144),4)
  hits.project(({x,y})=>({x:x+300,y:y+10}))
  assert.equal(hits.at(169,144),undefined)
  assert.equal(hits.at(469,154),4)
  hits.threads.push({voice:'gold',points:[{x:54,y:93},{x:201,y:290}]},
    {voice:5,points:[{x:0,y:187},{x:199,y:208}]},
    {voice:4,points:[{x:12,y:114},{x:300,y:89}]})
  assert.equal(hits.at(92,145),'gold')
  assert.equal(hits.at(127,108),4)
  assert.equal(hits.at(44,190),5)
  assert.equal(hits.at(311,114),undefined)
  hits.clear()
  assert.equal(hits.at(469,154),undefined)
  assert.equal(hits.at(44,190),undefined)
})
