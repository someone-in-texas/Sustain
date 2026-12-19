import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Book, restore, SAVE, ORIGINAL, PREFERENCES } from '../src/game/storage'
import { fresh, world } from '../src/game/state'
import { defaults } from '../src/game/settings'
import { Game } from '../src/game/game'

test('v1 bookmarks migrate both sides of the origin and keep personal choices',()=>{
  for(const x of [-256.5,-.1,0,1,4451.63]){
    const g=new Game(fresh(97712))
    g.action('act');g.action('assist');g.advance(3);g.key(6);g.action('back')
    const {pos,...v1}=g.s
    const updated=restore({...v1,x,version:1})
    assert.ok(updated)
    assert.equal(updated.version,2)
    assert.ok(Math.abs(world(updated.pos)-x)<1e-8)
    assert.equal(updated.history.keys[0],6)
    assert.deepEqual(updated.taps,g.s.taps)
  }
})
test('invalid bookmarks fail safely, including syntactically valid but inconsistent actions',()=>{
  const s=fresh(1007)
  const invalid:unknown[]=[
    undefined,null,[],{version:1},{version:'2'},{version:0},
    {version:2,seed:0,part:0,age:0},
    {...s,t:NaN},{...s,mode:'exit'},{...s,pos:{segment:-.5,local:7}},{...s,pos:{segment:0,local:256}},
    {...s,selected:1},{...s,taps:[1,2,3]},{...s,history:null},{...s,history:{...s.history,keys:[9]}},
    {...s,history:{...s.history,traces:[{age:0,place:'station'}]}},
    {...s,history:{...s.history,exchange:['watched']}},
    {...s,mode:'scope',inside:null},{...s,mode:'duet',inside:'motel'},
    {...s,echoPlan:{}},{...s,echoPlan:[NaN,3,1]},{...s,echoPlan:null},{...s,echoPlan:[1,2]},
    {...s,modeT:200},{...s,channel:-1},{...s,friendFace:0},{...s,friendStride:.5,onBed:true},
    {...s,angle:1.01},{...s,cursor:1.5},{...s,voice:12},{...s,face:-4},{...s,roomT:-1},
    {...s,part:4,age:3,mode:'turn'},{...s,mode:'walk',inside:'motel',pos:{segment:7,local:10}},
    {...s,taps:[0]},{...s,noteCount:1},
  ]
  for(const [i,v] of invalid.entries()){
    assert.equal(restore(v),null,'invalid case '+i)
  }
})
test('no access, malformed input and quota failures preserve a usable in-memory walk',()=>{
  const files=new Map<string,string>()
  const storage={
    getItem:(k:string)=>files.get(k)??null,
    setItem:(k:string,v:string)=>{files.set(k,v)},
    removeItem:(k:string)=>{files.delete(k)},
  }
  files.set(SAVE,'{broken')
  files.set(ORIGINAL,' '.repeat(256001))
  files.set(PREFERENCES,JSON.stringify({effects:-1,toggle:'0',mute:true,speed:7,reduced:'yes',music:null}))
  const b=new Book(()=>storage)
  assert.equal(b.readStory(),null)
  assert.equal(b.readStory(true),null)
  assert.deepEqual(b.settings(true),{...defaults(true),mute:true,speed:1.5,effects:0})
  const g=new Game(fresh(44))
  g.action('act')
  b.save(g.s)
  assert.equal(new Book(()=>storage).readStory()?.seed,44)
  storage.setItem=()=>{throw Error('quota')}
  g.advance(3);g.action('act')
  b.save(g.s)
  assert.equal(b.available,false)
  assert.equal(b.readStory()?.taps.length,1)
  assert.equal(new Book(()=>storage).readStory()?.taps.length,0)
  const denied=new Book(()=>{throw Error('private')})
  denied.preferences(defaults(true))
  denied.save(g.s)
  assert.equal(denied.available,false)
  assert.deepEqual(denied.readStory()?.taps,g.s.taps)
  assert.equal(denied.settings(false).reduced,true)
})
test('the bench, the mattress and a chosen keyboard note survive a reload',()=>{
  let g=new Game(fresh(444))
  g.visit('bench');g.action('act')
  g=new Game(restore(g.s)!)
  assert.ok(g.bench)
  g.visit('motel');g.action('act');g.action('act')
  g.walkTo(344,'bed');g.advance(5.25)
  g=new Game(restore(g.s)!)
  assert.ok(g.s.onBed)
  g.action('home')
  assert.equal(g.s.onBed,false)
  assert.equal(g.s.inside,null)
})
test('a stale tab cannot undo a new visit on pagehide, even before a storage event',()=>{
  const files=new Map<string,string>()
  const book=()=>new Book(()=>({
    getItem:k=>files.get(k)??null,setItem:(k,v)=>{files.set(k,v)},removeItem:k=>{files.delete(k)},
  }))
  const a=book(),b=book()
  assert.equal(a.readStory(),null)
  const first=new Game(fresh(75))
  first.advance(7)
  assert.ok(a.save(first.s))
  assert.equal(a.changed(),false)
  assert.equal(b.readStory()?.seed,75)
  const second=new Game(fresh(132))
  assert.ok(b.save(second.s))
  const actual=files.get(SAVE)
  assert.ok(a.changed())
  assert.equal(a.save(first.s),false)
  assert.equal(files.get(SAVE),actual)
  assert.equal(a.readStory()?.seed,132)
  assert.equal(a.changed(),false)
  // Different actions may have the same clock and seed.
  second.action('act')
  assert.ok(b.save(second.s))
  assert.ok(a.changed())
  const now=files.get(SAVE)
  a.stayHere()
  assert.ok(a.save(first.s))
  assert.equal(a.available,false)
  assert.equal(a.readStory()?.seed,75)
  assert.equal(files.get(SAVE),now)
  assert.equal(b.readStory()?.seed,132)
})
test('a dormant opening notices the first save and keeps malformed edits out',()=>{
  const files=new Map<string,string>()
  const b=new Book(()=>({
    getItem:k=>files.get(k)??null,setItem:(k,v)=>{files.set(k,v)},removeItem:k=>{files.delete(k)},
  }))
  assert.equal(b.readStory(),null)
  files.set(SAVE,'{"truncated"')
  assert.equal(b.changed(),false)
  files.set(SAVE,JSON.stringify(fresh(93)))
  assert.ok(b.changed())
  assert.equal(b.readStory(true),null)
  assert.ok(b.changed()) // Opening Pause reads only the first visit.
  assert.equal(b.readStory()?.seed,93)
  assert.equal(b.changed(),false)
  assert.ok(b.save(fresh(94)))
  assert.equal(b.changed(),false)
})
