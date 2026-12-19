import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, still } from '../src/game/game'
import { byLetter } from './controller'
import { ContactTrack, effect, type Motor } from './rumble'

const scene=(t:number)=>({t,age:0,seed:19,phase:'piano'} as const)
const knock=(t:number)=>({t,type:'knock'} as const)
function setup(){
  const track=new ContactTrack()
  const hits:GamepadEffectParameters[]=[]
  let stops=0
  const motor:Motor={
    async playEffect(type,params){assert.equal(type,'dual-rumble');hits.push(params)},
    async reset(){stops++},
  }
  return {track,hits,motor,stops:()=>stops}
}

test('both letter pairs follow Switch labels, leaving shoulders, sticks and the snapshot intact',()=>{
  const buttons=Object.freeze(Array.from({length:17},(_,i)=>Object.freeze({pressed:i===1,value:i,touched:i===1})))
  const pad=Object.freeze({buttons,switchLayout:true,index:0}) as unknown as Gamepad
  const adapted=byLetter(pad)
  assert.deepEqual(adapted.buttons.slice(0,4).map(b=>b.value),[1,0,3,2])
  assert.equal(adapted.buttons[0].pressed,true)
  assert.equal(pad.buttons[0].pressed,false)
  for(let i=4;i<17;i++)assert.equal(adapted.buttons[i],pad.buttons[i])
  const standard={...pad,switchLayout:false}
  assert.equal(byLetter(standard),standard)
})

test('use the supported steps, with a lighter latch than the knock and no idle pulses',()=>{
  const range={magnitudeLevels:[0,.03,.09,.18,.32,1],maxDuration:80}
  const tap=effect(knock(0),range)!
  const latch=effect({type:'tape',t:0},range)!
  assert.equal(tap.strongMagnitude,.32)
  assert.equal(latch.weakMagnitude,.18)
  assert(tap.strongMagnitude>latch.strongMagnitude)
  assert(tap.duration>latch.duration)
  assert.equal(effect({type:'train',t:0},range)?.duration,80)
  for(const type of ['wind','step','creek','bird','radio','wheel'] as const)assert.equal(effect({type,t:0}),undefined)
  assert.equal(effect({...knock(0),strength:0}),undefined)
})

test('the actual tape plays five unequal contacts once, on the game clock',()=>{
  const g=new Game()
  const {track,hits,motor}=setup()
  const flush=()=>track.step(g.sound,g.drain(),motor)
  const advance=(n:number)=>{
    for(let i=0;i<n;i++){g.advance(.01,still());flush()}
  }
  g.action('act');flush()
  advance(50)
  assert.equal(hits.length,0)
  advance(50)
  assert.equal(hits[0].duration,28)
  for(const dt of [23,64,16,29,11]){g.action('act');flush();advance(dt)}
  assert.equal(hits.length,6)
  const first=g.s.taps[0]
  g.playTape('knock')
  const start=g.s.t
  const replay=[]
  for(let i=0;i<300;i++){
    const n=hits.length
    advance(1)
    if(hits.length!==n)replay.push(g.s.t-start-.22)
  }
  assert.equal(replay.length,5)
  for(let i=0;i<5;i++)assert(Math.abs(replay[i]-(g.s.taps[i]-first))<.011)
  assert(hits.slice(1).every(hit=>hit.duration===49&&hit.startDelay===0))
})

test('a pause freezes an upcoming knock and stops the active motor',()=>{
  const {track,hits,motor,stops}=setup()
  track.step(scene(0),[knock(0),knock(.09)],motor)
  track.pause(.02)
  track.pause(.03)
  assert.equal(stops(),1)
  track.step(scene(.065),[],motor)
  assert.equal(hits.length,1)
  track.step(scene(.09),[],motor)
  track.step(scene(.10),[],motor)
  assert.equal(hits.length,2)
})

test('a new take or selected memory cancels the old lookahead',()=>{
  const {track,hits,motor}=setup()
  track.step({...scene(0),preview:true,previewUntil:5},[{...knock(.1),preview:true}],motor)
  track.step({...scene(.1),preview:true,previewUntil:8},[],motor)
  track.step({...scene(1),phase:'turn',memory:1},[knock(1.08)],motor)
  track.step({...scene(1.08),phase:'turn',memory:2},[],motor)
  track.step(scene(2),[knock(2.05)],motor)
  track.step({...scene(2.05),phase:'walk'},[],motor)
  assert.equal(hits.length,0)
})

test('a pending contact cannot move to another controller or another walk',()=>{
  const {track,hits,motor}=setup()
  const other=setup()
  track.step(scene(1),[knock(1.07)],motor)
  track.step(scene(1.1),[],other.motor)
  track.step(scene(2),[knock(2.07)],other.motor)
  track.step({...scene(2.1),seed:20},[],other.motor)
  assert.equal(hits.length+other.hits.length,0)
})

test('a single late click follows its sound, old scheduled effects cannot pile up',()=>{
  const {track,hits,motor}=setup()
  track.step(scene(1),[{type:'tape',t:.539}],motor)
  track.step(scene(2),[knock(2.065)],motor)
  track.step(scene(2.9),[],motor)
  track.step(scene(3),[{type:'tape',t:3},knock(3)],motor)
  assert.deepEqual(hits.map(hit=>hit.duration),[28,49])
})

test('an unplug or a rejected haptics request never interrupts the walk',async()=>{
  const {track,hits,motor}=setup()
  track.step(scene(0),[knock(0)],{playEffect(){throw Error('gone')},reset(){throw Error('gone')}})
  track.step(scene(1),[knock(1)],{async playEffect(){throw Error('gone')},async reset(){throw Error('gone')}})
  track.step(scene(2),[knock(2)],motor)
  await new Promise<void>(resolve=>setImmediate(resolve))
  assert.equal(hits.length,1)
})
