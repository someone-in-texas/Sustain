import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { contact } from '../src/audio/bench'
import { loadSounds } from '../src/audio/foley'
import { dice, Library } from '../src/audio/instruments'
import { atlas } from '../src/audio/roots'

// Only the mono buffer allocation is simulated.
function allocator() {
  return {
    createBuffer(channels:number,n:number,sampleRate:number){
      assert.equal(channels,1)
      const pcm=new Float32Array(n)
      return {getChannelData:()=>pcm,sampleRate,duration:n/sampleRate}
    },
  } as unknown as BaseAudioContext
}

function db(buffer:AudioBuffer,start=0,end=.2) {
  const samples=buffer.getChannelData(0).subarray(start*buffer.sampleRate,end*buffer.sampleRate)
  const energy=samples.reduce((total,v)=>total+v*v,0)
  return 10*Math.log10(energy/samples.length)
}

test('the opening gives bandwidth to the rail, taps and keys before the trail', async()=>{
  const requests:string[]=[]
  const jobs=new Map<string,()=>void>()
  let max=0
  const library={load:(id:string,path:string)=>new Promise<void>(done=>{
    assert.ok(!requests.includes(path))
    requests.push(path)
    jobs.set(id,()=>{jobs.delete(id);done()})
    max=Math.max(max,jobs.size)
  })} as unknown as Library
  const ready=loadSounds(library,true)
  assert.deepEqual([...jobs.keys()],['knock','tape','pedals'])
  jobs.get('pedals')!()
  await setImmediate()
  assert.deepEqual([...jobs.keys()],['knock','tape','keys'])
  jobs.get('knock')!()
  jobs.get('tape')!()
  await setImmediate()
  assert.deepEqual([...jobs.keys()],['keys'])
  jobs.get('keys')!()
  await setImmediate()
  assert.deepEqual([...jobs.keys()],['contacts','valley'])
  while(jobs.size){
    for(const done of jobs.values())done()
    await setImmediate()
  }
  await ready
  assert.equal(requests.length,14)
  assert.equal(max,4)
})

test('a slow bench does not defer voices on a restored walk or offline print',async()=>{
  const waiting=new Set<string>()
  const heard:string[]=[]
  let unlock:()=>void=()=>{}
  const library={load:async(id:string)=>{
    waiting.add(id)
    if(id==='keys')await new Promise<void>(resolve=>{unlock=resolve})
    heard.push(id)
  }} as unknown as Library
  const ready=loadSounds(library)
  await setImmediate()
  assert.equal(waiting.size,14)
  assert.equal(heard.length,13)
  unlock()
  await ready
  assert.equal(heard.length,14)
})

test('a modeled touch keeps the recorded contact energy and delayed damper landing',()=>{
  const ctx=allocator()
  for(const [name,level] of [
    ['knock',-21.8],['tape',-21.2],['stop',-21.2],['hammer',-18.7],['press',-12.2],['damp',-14.7],
  ] as const) {
    const buffer=contact(ctx,name,dice(name.length+316))
    const y=buffer.getChannelData(0)
    assert.ok(y.every(x=>Math.abs(x)<.89),name)
    assert.ok(Math.abs(db(buffer)-level)<1,name)
    assert.equal(Math.abs(y[0]),0)
    assert.equal(Math.abs(y.at(-1)!),0)
    if(name==='damp')assert.ok(db(buffer,.08,.15)>db(buffer,0,.07)+12)
    if(name==='knock')assert.ok(db(buffer,0,.04)>db(buffer,.15,.19)+18)
  }
})

test('an unserved upright rings, decays and hands off only the next attack',()=>{
  const ctx=allocator()
  const library=new Library(ctx)
  for(const root of atlas.keys.roots){
    const {buffer,rate}=library.instrument('keys',root)
    assert.equal(rate,1)
    assert.equal(buffer,library.instrument('keys',root).buffer)
    assert.ok(buffer.getChannelData(0).every(x=>Math.abs(x)<.89))
    assert.ok(db(buffer)>-20 && db(buffer)<-15)
  }
  const struck=library.instrument('keys',69)
  assert.ok(db(struck.buffer,.55,.84)<db(struck.buffer)-12)
  assert.ok(db(struck.buffer,.55,.84)>-48)
  const acoustic=ctx.createBuffer(1,32,16000)
  library.buffers.set('keys',acoustic)
  const next=library.instrument('keys',69)
  assert.equal(next.buffer,acoustic)
  assert.equal(next.offset,atlas.keys.roots.indexOf(69)*atlas.keys.seconds)
  assert.notEqual(next.buffer,struck.buffer)
  assert.ok(db(struck.buffer)>-18)
})
