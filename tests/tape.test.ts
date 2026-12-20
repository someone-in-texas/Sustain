import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game/game'
import { Book, ORIGINAL, restore, saveText } from '../src/game/storage'
import { completed, fresh } from '../src/game/state'
import { canFinish, canKeep, contacts, keysOnTape, listenTo, patternSize, tapping, writingNotes } from '../src/game/tape'
import { KEY_PHRASE, keyTimes, recordedNotes, threads } from '../src/game/timeline'

function open(count:3|5=5) {
  const s=fresh(1997)
  s.tapCount=count
  const g=new Game(s)
  g.action('act')
  for(const gap of [1.3,.21,.65,.24,.3].slice(0,count)){
    g.advance(gap)
    g.key()
  }
  return g
}
function reload(g:Game) {
  const state=restore(JSON.parse(saveText(g.s)))
  assert.ok(state)
  return new Game(state)
}
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
test('the menu can carry the background score, but stops the tape and its scheduled contacts',()=>{
  const g=new Game()
  g.action('act')
  assert.equal(g.canPlayUnderMenu,false)
  g.action('assist')
  assert.equal(g.canPlayUnderMenu,false)
  g.advance(4)
  assert.equal(g.canPlayUnderMenu,true)
  g.playTape('knock')
  assert.equal(g.canPlayUnderMenu,false)
  g.advance(5)
  g.action('back')
  assert.equal(g.canPlayUnderMenu,true)
})
test('the cassette has room for five knocks and 24 piano contacts. A full tape leaves the keyboard playable',()=>{
  const g=open()
  assert.equal(tapping(g.s),false)
  assert.equal(g.s.noteCount,0)
  assert.equal(g.s.taps.length,5)
  const early=g.drain().filter(q=>q.type==='knock')
  assert.deepEqual(early.map(q=>q.knockIndex),[0,1,2,3,4])
  const expected=[]
  for(let i=0;i<1500;i++){
    g.advance(i%3?.24:.87)
    g.key((i*3)%8)
    if(i<KEY_PHRASE)expected.push({key:g.s.pressed,t:g.s.t})
    assert.equal(writingNotes(g.s),i<KEY_PHRASE-1)
  }
  assert.equal(g.s.noteCount,1500)
  const b=reload(g)
  const phrase=listenTo(b.s,'play')
  assert.equal(phrase.length,24)
  phrase.forEach(({key,at},i)=>{
    assert.equal(key,expected[i].key)
    close(at,expected[i].t-expected[0].t)
  })
  const mark=threads(b.s.history).find(q=>q.mark.kind==='play')!.mark
  assert.deepEqual(phrase,keyTimes(b.s.history,mark))
  b.playTape('play')
  b.advance(20)
  const out=b.drain().filter(q=>q.type==='note')
  assert.equal(out.length,24)
  assert.equal(out.filter(q=>q.firstNote).length,1)
  out.forEach((q,i)=>{assert.ok(q.preview);close(q.t-out[0].t,phrase[i].at)})
  assert.equal(b.s.noteCount,1500)
  assert.equal(b.preview,undefined)
})
test('the end of the tape is announced once without stopping the player',()=>{
  const g=open()
  for(let i=0;i<23;i++)g.key(1)
  assert.equal(g.justFilled,false)
  g.key(2)
  assert.equal(g.justFilled,true)
  assert.equal(reload(g).justFilled,false)
  g.advance(1.5)
  assert.match(g.s.notice.text,/wiggles/)
  g.advance(3)
  g.key(7)
  assert.equal(g.s.pressed,7)
  assert.equal(g.s.history.keys.at(-1),2)
  assert.equal(g.justFilled,false)
  const short=open()
  short.key(4);short.finishPhrase();short.key(5)
  assert.equal(short.justFilled,false)
})
test('retake knocks without erasing the chosen notes. The first tap is a new downbeat',()=>{
  let g=open()
  g.key(3);g.advance(.3);g.key(5)
  const old=g.s.taps.slice(),notes=listenTo(g.s,'play')
  g.retake('knock')
  g.advance(17);g.key()
  g.advance(.41);g.key()
  g=reload(g)
  assert.equal(g.s.retaking,'knock')
  assert.deepEqual(g.s.taps,old)
  g.keepTake()
  assert.equal(contacts(g.s).length,2)
  assert.equal(canKeep(g.s),false)
  g.retake('')
  assert.deepEqual(g.s.taps,old)
  g.retake('knock')
  for(const d of [9,.3,.6,.235,.38]){g.advance(d);g.action('act')}
  g.action('act')
  assert.equal(g.s.draft.length,5)
  assert.equal(g.s.noteCount,2)
  const stamps=g.s.draft.slice()
  g.drain()
  g.playTape('knock')
  g.advance(4)
  const hits=g.drain().filter(q=>q.type==='knock')
  assert.equal(hits.length,5)
  hits.forEach((q,i)=>{close(q.t-hits[0].t,stamps[i]-stamps[0]);assert.equal(q.knockIndex,i)})
  assert.deepEqual(g.s.taps,old)
  g.keepTake()
  const n=reload(g)
  assert.equal(n.s.retaking,'')
  assert.deepEqual(n.s.taps,stamps)
  assert.deepEqual(n.s.history.traces.filter(q=>q.kind==='knock').map(q=>q.t),stamps)
  assert.deepEqual(listenTo(n.s,'play'),notes)
  assert.deepEqual(threads(n.s.history).map(q=>q.mark.kind),['play','knock'])
})
test('a saved short phrase has an end, even on a very long visit. A rejected draft cannot change it',()=>{
  let g=open()
  for(const key of [2,4,5,3,2,0,1,4]){g.key(key);g.advance(.25)}
  g.finishPhrase()
  g.key(1)
  const taps=g.s.taps.slice()
  assert.deepEqual(listenTo(g.s,'play').map(q=>q.key),[2,4,5,3,2,0,1,4])
  assert.equal(writingNotes(g.s),false)
  g.retake('play')
  g.key(6);g.advance(.3);g.key(0)
  g=reload(g)
  assert.equal(g.s.retaking,'play')
  assert.equal(keysOnTape(g.s),2)
  g.drain()
  g.playTape('play')
  g.advance(.24)
  assert.equal(g.preview?.count,1)
  assert.equal(g.pressed,6)
  assert.equal(g.s.pressed,0)
  g.key(3)
  assert.equal(g.preview,undefined)
  g.advance(3)
  assert.deepEqual(g.drain().filter(c=>c.type==='note').map(q=>q.key),[6,3])
  g.action('back');g.action('auto');g.action('home');g.action('next');g.visit('motel')
  assert.equal(g.s.mode,'piano')
  g.retake('')
  assert.deepEqual(listenTo(g.s,'play').map(q=>q.key),[2,4,5,3,2,0,1,4])
  g.retake('play')
  for(const k of [7,5,0,4,2,4,1,2]){g.advance(.55);g.key(k)}
  g.keepTake()
  for(let i=0;i<750;i++){g.key(i%8);g.advance(.13)}
  const n=reload(g)
  assert.deepEqual(n.s.taps,taps)
  assert.deepEqual(listenTo(n.s,'play').map(q=>q.key),[7,5,0,4,2,4,1,2])
  assert.equal(recordedNotes(n.s.history),8)
  assert.equal(writingNotes(n.s),false)
})
test('a three-tap bookmark retains its rhythm and ends after its original eight notes',()=>{
  const old=open(3)
  for(let i=0;i<14;i++){old.key(i%8);old.advance(.245)}
  const raw=JSON.parse(saveText(old.s))
  for(const key of ['tapCount','retaking','draft','draftKeys'])delete raw[key]
  // Early books archived extra pitches, but only the eight attacks had
  // protected times. Do not fold later practice into this recording.
  raw.history.keys=[...raw.history.keys,3,4,2]
  const json=JSON.stringify(raw)
  const values=new Map([[ORIGINAL,json]])
  const b=new Book(()=>({getItem:k=>values.get(k)??null,setItem:(k,x)=>{values.set(k,x)},removeItem:k=>values.delete(k)}))
  const g=new Game(b.readStory(true)!)
  assert.equal(patternSize(g.s),3)
  assert.equal(listenTo(g.s,'play').length,8)
  assert.equal(listenTo(g.s,'knock').length,3)
  g.retake('knock')
  assert.equal(patternSize(g.s),5)
  g.action('assist');g.advance(4)
  g.keepTake()
  assert.equal(g.s.tapCount,5)
  assert.equal(listenTo(g.s,'play').length,8)
  b.save(g.s)
  assert.equal(values.get(ORIGINAL),json)
  assert.equal(b.readStory()?.tapCount,5)
  assert.equal(new Game().s.tapCount,5)
})
test('invalid cassette edits do not load as a usable take',()=>{
  const {s}=open()
  for(const faults of [
    {retaking:'unknown'},{retaking:'knock',draft:[1,2,1]},{retaking:'play',draft:[1]},
    {retaking:'play',draft:[1],draftKeys:[8]},{retaking:'knock',draft:Array(6).fill(1)},
    {retaking:'play',draft:[1000],draftKeys:[2]},{draft:[1]},{tapCount:4},{tapCount:3},
    {history:{...s.history,kept:2}},{history:{...s.history,knocks:[1,1,1,1]}}
  ])assert.equal(restore({...s,...faults}),null)
})

test('an analog direction cannot abandon a draft or strand the next visit',()=>{
  const g=open()
  g.key(2)
  for(const track of ['play','knock'] as const){
    g.retake(track)
    g.key(6)
    g.advance(1,{horizontal:1,travel:1,vertical:1})
    g.walkTo(55)
    g.advance(1)
    const next=reload(g)
    assert.equal(next.s.mode,'piano')
    assert.equal(next.s.retaking,track)
    assert.equal(next.s.draft.length,1)
  }
})

test('listening back plays the chosen keys without triggering first discovery of the A',()=>{
  const g=open()
  g.key(2);g.advance(.2);g.key(5)
  g.retake('play')
  g.key(3);g.advance(.46);g.key(2)
  g.advance(.5)
  for(const key of [4,6,5,7,1,4]){g.key(key);g.advance(.16)}
  g.keepTake()
  g.key(5)
  const written=g.s.played
  g.playTape('play')
  g.advance(.75)
  assert.equal(g.preview?.count,2)
  assert.equal(g.pressed,2)
  assert.equal(g.s.pressed,5)
  assert.equal(g.s.played,written)
  assert.equal(reload(g).s.pressed,5)
  g.advance(2)
  assert.equal(g.s.heardA,false)
  g.playTape('knock')
  g.advance(.33)
  assert.equal(g.tapsShown,1)
  assert.equal(g.contacts.length,5)
  assert.equal(reload(g).tapsShown,5)
  g.advance(3)
  assert.equal(g.preview,undefined)
})

test('the paper label reports how much space remains, including on an older cassette',async()=>{
  const {menu}=await import('../src/ui/menu')
  for(const count of [3,5] as const){
    const g=open(count)
    const page=()=>menu('take',g,'keyboard',true,false)
    const room=count===5?24:8
    assert.match(page(),new RegExp('room for '+room+' notes'))
    for(let i=0;i<room-2;i++){g.key(i%8);g.advance(.21)}
    assert.match(page(),/room for 2 more notes/)
    g.key(1)
    assert.match(page(),/room for one more note/)
    g.advance(.23);g.key(0)
    assert.doesNotMatch(page(),/room for/)
    assert.match(page(),/Your tune is on the tape/)
  }
})

test('both paper labels play without choosing, even across a three-to-five replacement',async()=>{
  const {menu}=await import('../src/ui/menu')
  const {tapeLabel}=await import('../src/ui/recordings')
  for(const count of [3,5] as const){
    const g=open(count),s=g.s
    for(const key of [6,2,4,2,5,3,1,3]){g.advance(.3);g.key(key)}
    g.finishPhrase()
    const taps=s.taps.slice()
    const panel=()=>menu('take',g,'keyboard',true,false)
    assert.doesNotMatch(panel(),/data-cmd="compare"/)
    for(const kind of ['play','knock'] as const){
      // A rest may lengthen while the tape plays. The two performances
      // themselves must stay put, including their contact times.
      const recorded=()=>({keys:s.history.keys,kept:s.history.kept,knocks:s.history.knocks,
        marks:s.history.traces.filter(q=>q.kind==='play'||q.kind==='knock')})
      const before=structuredClone(recorded())
      g.retake(kind)
      const previous=listenTo(s,kind,true)
      const draft=kind==='knock'?[1,1,1,1,1]:[1,5,6,7,5,2,6,4]
      for(const key of draft){g.advance(.17);g.key(key)}
      assert.match(panel(),/Hear new take/)
      assert.match(panel(),/Hear old take/)
      const stamps=s.draft.slice()
      for(const old of [true,false,true]){
        const n=old?previous.length:draft.length
        g.playTape(kind,old)
        assert.equal(tapeLabel(g).title,old?'Old take':'New take')
        assert.equal(g.preview?.total,n)
        assert.equal(g.preview?.count,0)
        g.advance(.26)
        if(kind==='play')assert.equal(g.pressed,old?6:1)
        else {
          assert.equal(g.patternSize,n)
          assert.equal(g.tapsShown,1)
        }
        assert.deepEqual(s.taps,taps)
        assert.deepEqual(recorded(),before)
        assert.deepEqual(s.draft,stamps)
        assert.deepEqual(reload(g).s.draft,stamps)
        assert.deepEqual(listenTo(s,kind,true),previous)
      }
      g.stopPreview()
      assert.equal(g.patternSize,kind==='knock'?5:count)
      if(kind==='play')g.keepTake()
      else g.retake('')
      assert.deepEqual(s.history.keys,[1,5,6,7,5,2,6,4])
      assert.deepEqual(s.taps,taps)
    }
    assert.equal(reload(g).s.tapCount,count)
  }
})

test('eight played notes open both the stop button and the train, including after a reload',async()=>{
  const {menu}=await import('../src/ui/menu')
  let g=open()
  for(let i=0;i<7;i++)g.key(i)
  g.finishPhrase()
  assert.equal(g.s.history.kept,undefined)
  assert.equal(completed(g.s),false)
  assert.doesNotMatch(menu('take',g,'touch',true,false),/data-cmd="finishPhrase"/)
  g.playTape('play')
  g.advance(12)
  assert.equal(g.s.noteCount,7)
  g.action('next')
  assert.equal(g.s.age,0)
  g.visit('bench');g.action('act')
  assert.equal(g.shouldConfirm,false)
  assert.match(g.s.notice.text,/one more note/)
  g.visit('station');g.action('act')
  g=reload(g)
  assert.equal(canFinish(g.s),false)
  g.key(7)
  assert.equal(canFinish(g.s),true)
  assert.equal(completed(g.s),true)
  assert.match(menu('take',g,'touch',true,false),/data-cmd="finishPhrase"/)
  assert.equal(writingNotes(g.s),true)
  g.finishPhrase()
  assert.equal(g.s.history.kept,8)
  assert.equal(g.justFilled,true)
  g.key(2)
  g=reload(g)
  assert.deepEqual(g.s.history.keys,[0,1,2,3,4,5,6,7])
  assert.equal(g.s.noteCount,9)
  g.action('next')
  assert.equal(g.s.age,1)
})
test('a draft needs eight notes and a legacy short take survives the remaining playing',()=>{
  const early=open()
  early.key(3);early.key(6)
  early.s.history.kept=2
  const g=reload(early)
  for(let i=0;i<6;i++)g.key(i)
  assert.deepEqual(g.s.history.keys,[3,6])
  assert.equal(completed(g.s),true)
  g.retake('play')
  for(let i=0;i<7;i++)g.key(i)
  g.keepTake()
  assert.equal(g.s.retaking,'play')
  assert.deepEqual(g.s.history.keys,[3,6])
  assert.equal(canFinish(g.s),false)
  g.key(7)
  assert.equal(canFinish(g.s),true)
  g.keepTake()
  assert.deepEqual(reload(g).s.history.keys,[0,1,2,3,4,5,6,7])
})
