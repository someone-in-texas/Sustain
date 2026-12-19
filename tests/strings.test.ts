import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game/game'
import {saveText,restore} from '../src/game/storage'
import {Strings} from '../src/game/strings'

const diff=(a:number,b:number)=>assert(Math.abs(a-b)<.000001,a+' versus '+b)
test('the pedal can catch a partly damped note without restoring its attack',()=>{
  const s=new Strings()
  s.strike(0,1,false)
  s.dampers(true,1.405)
  const v=s.light(1.405,0,false)[0]
  assert(v<1/Math.E&&v>.35)
  const quick=s.light(1.72,0,false)[0]
  assert(quick<v&&quick>.32)
  s.dampers(false,1.72)
  s.dampers(true,1.84)
  const caught=s.light(1.84,0,false)[0]
  assert(caught<quick/Math.E&&caught>.1)
  s.strike(0,1.84,true)
  diff(s.light(1.84,0,false)[0],1)
  assert(s.light(6.2,0,false).every(v=>v===0))
})
test('beats on the low A grow slower with age and stop in the evening and with reduced motion',()=>{
  const s=new Strings()
  const read=(age:0|1|2|3,fixed:boolean)=>{
    s.strike(2,0,true)
    return s.light(.25,age,fixed)[2]
  }
  const a=read(0,false),b=read(1,false),c=read(2,false),d=read(3,false)
  assert(a<b&&b<c&&c<d)
  diff(read(0,true),d)
})
test('the eight keys retain separate reflections and lose them on a visit or replay',()=>{
  const g=new Game()
  g.action('act');g.action('assist');g.advance(2.71)
  g.key(2)
  g.advance(.25)
  g.action('pedal')
  for(const k of [4,6,1]){
    g.advance(.22);g.key(k)
  }
  const before=Array.from(g.ringing)
  assert.deepEqual(before.map(v=>v>.58),[false,true,true,false,true,false,true,false])
  g.key(2)
  assert.equal(g.ringing[2],1)
  for(const k of [1,4,6])diff(g.ringing[k],before[k])
  const reopened=new Game(restore(JSON.parse(saveText(g.s)))!)
  assert(reopened.ringing.every(v=>!v))
  g.action('lift');g.advance(.56)
  assert(g.ringing.every(v=>v<.01))
  g.action('pedal');g.key(0);g.key(7)
  g.action('back')
  assert(g.ringing.every(v=>!v))
})
