import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/game/game'
import { fresh } from '../src/game/state'
import { openWalk, restartWalk, walk, walkBook } from './portable'
import { rules } from './schema'

function firstVisit() {
  const g=new Game(fresh(1997))
  g.action('act')
  g.advance(1.44)
  for(const dt of [.214,.627,.22,.306,.55]) {g.action('act');g.advance(dt)}
  for(let i=0;i<8;i++){g.key(i%2?3:5);g.advance(.22)}
  g.action('next')
  g.action('next')
  g.action('assist')
  g.action('next')
  g.action('next')
  g.action('act')
  g.advance(4)
  g.action('next')
  g.action('next')
  g.advance(31)
  g.action('next')
  g.advance(65,{horizontal:1,vertical:1,travel:1})
  g.rotate(1)
  g.advance(180)
  g.action('back')
  g.rotate(.81)
  g.action('next')
  g.rotate(1)
  g.action('pedal');g.action('next')
  g.action('lift');g.action('act')
  g.advance(60)
  g.action('pedal')
  g.advance(.01)
  g.action('lift')
  g.advance(15)
  assert.equal(g.s.mode,'credits')
  return g.s
}
function host(story:string|null,first:string|null) {
  let payload:unknown,token='1',saveId='first',allowed=false,checkpoint:()=>unknown
  let recovery:unknown
  const api={
    version:1, capacity:1, schema:1,model:'independent',
    async list(){
      if(!payload) {
        const detail={slot:1,copies:[story,first],states:['ok','ok'],propose:(row:{payload?:unknown})=>{payload=row.payload}}
        window.dispatchEvent(new CustomEvent('teleos:saves-legacy-v1',{detail}))
      }
      return [{slot:1,token,status:payload?'ready':'damaged'}]
    },
    async read(){return {token,entry:{schema:1,saveId,payload:structuredClone(payload)}}},
    async write(row:{token:string;payload:unknown}){
      assert.equal(row.token,token)
      token+='.'
      payload=structuredClone(row.payload)
      return {saveId,token}
    },
    async erase(row:{token:string}){
      if(!allowed)throw Object.assign(Error(),{code:'CANCELLED'})
      assert.equal(row.token,token)
      recovery=payload
      token+='-'
      saveId='second'
      return {slot:1,token,status:'empty'}
    },
    setCheckpointProvider(fn:()=>unknown){checkpoint=fn}
  }
  const teleos={saves:api,fullscreen:false}
  Object.assign(globalThis,{window:Object.assign(new EventTarget(),{TeleOS:teleos}),TeleOS:teleos,document:{fullscreenElement:null}})
  return {api,teleos,allow(){allowed=true},recovery:()=>recovery,checkpoint:()=>checkpoint()}
}

test('The current walk and first cassette travel together, preserving taps, notes and the first visit',async()=>{
  const first=firstVisit(),story=fresh(123)
  const mock=host(JSON.stringify(story),JSON.stringify(first))
  const store=await openWalk()
  assert.ok(store)
  const b=walkBook(store)
  assert.deepEqual(b.readStory(true)?.history,first.history)
  assert.equal(b.readStory()?.seed,story.seed)
  const next=new Game(story)
  next.action('act');next.advance(1.5)
  for(const dt of [.18,.37,.60,.34,.41]) {
    next.action('act');next.advance(dt)
    assert.ok(b.save(next.s))
  }
  assert.ok(await store.flush(0))
  const tape=(await mock.api.read()).entry.payload
  assert.deepEqual(tape,{story:walk(next.s),first:walk(first)})
  const reboot=await openWalk()
  assert.ok(reboot)
  assert.deepEqual(walkBook(reboot).readStory()?.history.knocks,next.s.history.knocks)
  assert.equal('caption' in walk(next.s),false)
  assert.equal('notice' in walk(next.s),false)
  assert.ok(Buffer.byteLength(rules)<128*1024)
  assert.equal(JSON.parse(rules).additionalProperties,false)
})

test('A windowed file replacement waits for native confirmation and retains the first tape',async()=>{
  const saved=firstVisit()
  const mock=host(JSON.stringify(fresh(42)),JSON.stringify(saved))
  const store=await openWalk()
  assert.ok(store)
  assert.equal(await restartWalk(store,fresh(73)),false)
  assert.equal(mock.recovery(),undefined)
  mock.allow()
  mock.teleos.fullscreen=true
  assert.equal(await restartWalk(store,fresh(72)),false)
  mock.teleos.fullscreen=false
  assert.ok(await restartWalk(store,fresh(71)))
  assert.deepEqual(mock.recovery(),{story:walk(fresh(42)),first:walk(saved)})
  const b=walkBook(store)
  assert.equal(b.readStory()?.seed,71)
  assert.deepEqual(b.readStory(true)?.history,saved.history)
})

test('After both in-game confirmations a controller can restart the walk in the same full-screen cassette',async()=>{
  const first=firstVisit()
  const mock=host(JSON.stringify(fresh(42)),JSON.stringify(first))
  mock.teleos.fullscreen=true
  const store=await openWalk()
  assert.ok(store)
  const b=walkBook(store)
  const inProgress=fresh(42)
  inProgress.tape=true
  assert.ok(b.save(inProgress))
  assert.ok(await restartWalk(store,fresh(71),true))
  const entry=(await mock.api.read()).entry
  assert.equal(entry.saveId,'first')
  assert.deepEqual(entry.payload,{story:walk(fresh(71)),first:walk(first)})
  assert.equal(mock.recovery(),undefined)
  assert.equal(b.readStory()?.tape,false)
})

test('Invalid and future recordings protect the full cassette. A legacy coordinate and three taps remain readable',async()=>{
  host(JSON.stringify(fresh(98)),'{"version":3}')
  await assert.rejects(openWalk())
  const {pos,...older}=fresh(99)
  host(JSON.stringify({...older,version:1,x:-256.25,tape:true,t:3,tapCount:3,taps:[1,1.5,2.5],
    history:{...older.history,knocks:[.5,1]}}),null)
  const store=await openWalk()
  assert.ok(store)
  const original=walkBook(store).readStory()
  assert.equal(original?.tapCount,3)
  assert.deepEqual(original?.pos,{segment:-2,local:255.75})
  assert.deepEqual(original?.history.knocks,[.5,1])
})
