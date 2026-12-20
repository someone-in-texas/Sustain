import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Game,still} from '../src/game/game'
import {fresh,completed,outside,position,world,LEAVING,knockTimes,voiceIds,focusLevel} from '../src/game/state'
import {intent,backLabel} from '../src/game/story'
import {Book,restore,saveText} from '../src/game/storage'
import {threads,MAX_TRACES,keyTimes,bounceTimes,stepTimes,record} from '../src/game/timeline'
import {ANCHORS as A} from '../src/game/map'
import {viewerPhase} from '../src/game/eyepiece'
import {defaults} from '../src/game/settings'
import type {Cue} from '../src/game/sound'

const near=(a:number,b:number,where='timing')=>assert.ok(Math.abs(a-b)<.00001,where+' '+a+' ≠ '+b)
const knocks=(cues:Cue[])=>cues.filter(c=>c.type==='knock').map(c=>c.t)
const reload=(g:Game)=>{
  const text=saveText(g.s)
  const state=restore(JSON.parse(text))
  assert.ok(state,'should be able to reopen '+g.s.part+'/'+g.s.mode)
  return new Game(state,g.settings)
}
function childhood(a=.214,b=.627,notes=8){
  const g=new Game(fresh(1997))
  g.action('act');g.advance(1.44)
  for(const dt of [a,b,.22,.306,.55]){g.action('act');g.advance(dt)}
  for(let i=1;i<notes;i++){g.key(i%2?3:5);g.advance(.22)}
  g.key(2);g.advance(.8)
  assert.equal(g.s.noteCount,notes)
  return g
}
function grow(g:Game,choice='skip'){
  g.action('next')
  assert.equal(g.s.age,1)
  g.action('next')
  assert.equal(g.s.mode,'scope')
  g.action('assist')
  assert.equal(g.s.focused,true)
  g.action('next')
  assert.equal(g.s.age,2)
  g.action('next')
  assert.equal(g.s.mode,'duet')
  if(choice==='offer'||choice==='both')g.advance(9.6)
  if(choice==='cast'||choice==='both'){g.action('act');g.advance(4)}
  g.action('next')
  assert.equal(g.s.age,3)
  g.action('next')
  assert.equal(g.s.mode,'echo')
  assert.equal(outside(g.s),false)
  return g
}
function star(g:Game){
  g.advance(31)
  assert.equal(g.s.done,true)
  assert.equal(g.s.mode,'piano')
  g.action('next')
  assert.equal(g.s.mode,'exit')
  g.advance(65,{horizontal:1,vertical:1,travel:1})
  assert.equal(g.s.mode,'turn')
  assert.equal(g.s.angle,0)
  assert.equal(g.x,0)
  return g
}
function explore(g:Game){
  g.rotate(1)
  g.advance(180)
  assert.equal(g.s.reached,true)
  assert.equal(g.s.scale,1)
  g.action('back')
  g.drain()
  return g
}
function turn(g:Game){return explore(star(g))}
function wide(g:Game){
  g.rotate(.81)
  g.action('next')
  assert.equal(g.s.mode,'wide')
  return g
}

test('skip the menu fade only while listening for the five knocks',()=>{
  const g=new Game(fresh(1997))
  g.action('act');g.advance(1.5)
  for(let i=0;i<5;i++){
    assert.equal(g.sound.takingKnocks,true)
    g.action('act');g.advance(.21+i*.35)
  }
  assert.equal(g.sound.takingKnocks,false)
  assert.equal(reload(g).sound.takingKnocks,false)
  const h=new Game(fresh(1998))
  h.action('act');h.action('assist');h.advance(1.52)
  assert.equal(h.s.taps.length,2)
  assert.equal(h.sound.takingKnocks,true)
  h.advance(1.25)
  assert.equal(h.sound.takingKnocks,false)
  for(let i=0;i<8;i++)h.key()
  const older=grow(h)
  older.advance(31)
  assert.equal(older.sound.phase,'piano')
  assert.equal(older.sound.takingKnocks,false)
})

test('two different lives keep their exact knock gaps, sparse events and hand actions',()=>{
  for(const [a,b,detour] of [[.133,.971,0],[.781,.265,1]]){
    let g=childhood(a,b)
    if(detour){
      g.visit('motel')
      g.action('act');g.action('act')
      g.walkTo(A.bed,'bed');g.advance(4)
      for(let j=0;j<4;j++){g.action('act');g.advance(1.42)}
      g.action('back')
      g.visit('lake');g.advance(60.25)
    }
    g=grow(reload(g),detour?'both':'skip')
    g.advance(4)
    const taps=g.s.history.traces.filter(t=>t.kind==='knock')
    assert.equal(taps.length,10)
    for(const age of [0,3]){
      const times=taps.filter(t=>t.age===age).map(t=>t.t)
      near(times[1]-times[0],a)
      near(times[2]-times[1],b)
      near(times[3]-times[2],.22)
      near(times[4]-times[3],.306)
    }
    const summary=g.s.history
    assert.equal(summary.bounces,detour?5:0)
    assert.equal(summary.lake>60,!!detour)
    assert.equal(summary.exchange,detour?'both':'none')
    const available=threads(summary).map(t=>t.mark.kind)
    assert.ok(available.length>=3)
    assert.equal(available.includes('bounce'),!!detour)
    assert.equal(available.includes('offer'),!!detour)
    g=wide(turn(reload(g)))
    assert.equal(voiceIds(g.s).includes(5),!!detour)
    assert.equal(g.sound.stone,detour?'reply':undefined)
    g.drain()
    for(let i=0;i<18;i++){
      g.action('act')
      if(!detour)assert.notEqual(g.s.voice,5)
    }
    if(!detour)assert.equal(g.drain().filter(q=>q.type==='reply'||q.type==='offer').length,0)
  }
})

test('auto pattern schedules exact contacts, including after a partially played pattern',()=>{
  for(const ticks of [.025,.031,.074]){
    for(const partial of [0,1,2,3,4]){
      const g=new Game()
      g.action('act')
      for(let i=0;i<partial;i++){g.advance(.82);g.action('act')}
      g.action('assist')
      g.action('assist')
      while(g.s.t<4)g.advance(ticks)
      const attacks=knocks(g.drain())
      assert.equal(attacks.length,5)
      attacks.forEach((t,i)=>near(t,g.s.taps[i]))
      if(!partial)near(attacks[1]-attacks[0],.25)
      if(partial<2)near(attacks[2]-attacks[1],.62)
      if(partial<3)near(attacks[3]-attacks[2],.22)
      if(partial<4)near(attacks[4]-attacks[3],.30)
      assert.equal(g.s.noteCount,0)
      for(let n=0;n<7;n++)g.action('assist')
      assert.equal(completed(g.s),false)
      g.action('assist')
      assert.ok(completed(g.s))
    }
  }
})
test('an unusually long rest is preserved at the piano, and shortening near a scheduled hit does not double it',()=>{
  const first=grow(childhood(22.5,31.75))
  first.drain()
  first.advance(56.8)
  const t=knocks(first.drain())
  assert.equal(t.length,5)
  near(t[1]-t[0],22.5);near(t[2]-t[1],31.75)
  let other=grow(childhood(1800,750))
  other.drain()
  other.advance(1.31)
  const original=knocks(other.drain())
  assert.equal(original.length,1)
  other.action('next')
  other.advance(.56)
  assert.equal(knocks(other.drain()).length,0)
  const compressed=knockTimes(other.s)
  for(let i=1;i<compressed.length;i++)assert.ok(compressed[i]-compressed[i-1]>.084)
  near(compressed[4]-other.s.t,3.2-.56)
  other=reload(other)
  assert.deepEqual(knockTimes(other.s),compressed)
  other.advance(4.6)
  assert.equal(knocks(other.drain()).length,4)
  assert.equal(other.s.mode,'coda')
  near(other.s.history.knocks[0],1800)
})
test('clearing a doorway cannot complete a movement, and a walk into the distance never chooses to leave',()=>{
  let g=childhood()
  for(let age=0;age<4;age++) {
    g.visit('motel')
    for(let j=0;j<3;j++){
      g.action('act');if(j===0)g.action('act')
      assert.equal(g.s.inside,'motel')
      g.action('back')
      assert.equal(g.s.inside,null)
      assert.equal(g.s.age,age)
    }
    const doorCues=g.drain().filter(q=>q.type==='door')
    assert.equal(doorCues.length,6)
    assert.equal(g.s.part,age)
    for(const direction of [-1,1]){
      g.visit('station')
      g.advance(.548,{...still(),travel:direction})
      g.action('auto');g.advance(130)
      assert.ok(Math.sign(g.x)===direction&&Math.abs(g.x)>5000)
      g=reload(g)
      assert.equal(g.auto,0)
      const x=g.x;g.advance(6);assert.equal(g.x,x)
      g.action('home')
      assert.equal(g.x,A.piano)
      assert.equal(g.s.part,age)
    }
    if(age!==0)g.action('next')
    if(age===1)g.action('assist')
    if(age===3)g.advance(32)
    assert.ok(completed(g.s))
    g.action('next')
    g=reload(g)
  }
  g.advance(LEAVING.star+.01)
  explore(g)
  for(const part of [4,5]){
    g.rotate(1)
    for(const travel of [1,-1]){
      g.advance(130,{...still(),travel})
      assert.ok(Math.sign(g.x)===travel&&Math.abs(g.x)>5000)
      g=reload(g)
      g.action('home')
      near(g.x,0)
      assert.equal(g.s.part,part)
    }
    g.action('next')
  }
  assert.equal(g.s.mode,'foot')
})
test('overlapping throws wait their turn and skipped gestures stay absent',()=>{
  let g=childhood()
  g.action('next');g.action('next');g.action('assist');g.action('next');g.action('next')
  g=reload(g)
  g.advance(5.8)
  assert.equal(g.s.history.exchange,'watched')
  assert.equal(g.s.history.casts,0)
  g.advance(3.8)
  g.action('act')
  g.advance(1.41);g.action('act')
  g.advance(.6)
  assert.equal(g.s.history.traces.filter(q=>q.kind==='reply').length,0)
  g=reload(g)
  g.advance(2.1)
  assert.equal(g.s.history.traces.filter(q=>q.kind==='reply').length,1)
  assert.equal(g.s.history.exchange,'both')
  assert.ok(g.s.returned-g.s.thrown>=1.73)
})
test('fresh pedal edges end the original visit and a second visit exactly once, including through a reload',()=>{
  let g=turn(grow(childhood()))
  const store=new Book(()=>{throw new Error('denied')})
  for(let i=0;i<2;i++) {
    g=wide(g)
    g.rotate(1)
    g.action('pedal');g.action('next')
    g=reload(g)
    g.action('lift');g.action('act')
    g.advance(60)
    assert.equal(g.s.mode,'foot')
    g.drain()
    g.action('pedal');g.advance(.01);g.action('lift')
    g.advance(1)
    const start=g.drain()
    assert.equal(start.filter(q=>q.type==='pedal').length,1)
    assert.equal(start.filter(q=>q.type==='chord').length,1)
    g=reload(g)
    g.advance(12)
    assert.equal(g.drain().filter(q=>q.type==='stop').length,1)
    assert.equal(g.s.mode,'credits')
    store.save(g.s)
    assert.equal(store.readStory(true)?.mode,'credits')
    if(!i)g.action('again')
  }
  assert.ok((store.readStory(true)?.t??Infinity)<g.s.t)
})

test('unlimited actions are bounded and a half-hour lake pause is still a real trace',()=>{
  const g=childhood()
  g.visit('lake')
  g.advance(1800)
  g.visit('station');g.action('act')
  for(let i=0;i<12000;i++) {
    g.key((i*11)%8)
    g.advance(.12)
    g.drain()
  }
  const h=g.s.history
  assert.ok(h.traces.length<=MAX_TRACES)
  assert.ok(saveText(g.s).length<52000)
  near(h.lake,1800)
  assert.ok(threads(h).some(a=>a.mark.place==='lake' && a.mark.duration>1799.9))
  assert.equal(h.traces.filter(m=>m.kind==='knock').length,5)
  assert.equal(h.keys.length,24)
  assert.equal(reload(g).s.noteCount,12008)
})

test('an evening of improvisation keeps every contact in the first two phrases',()=>{
  const g=childhood(.214,.627,1)
  for(const [i,k] of [5,6,4,3,2,7,1].entries()){
    g.key(k)
    g.advance(i%2?.21:.37)
  }
  g.finishPhrase()
  g.visit('motel')
  g.action('act');g.action('act')
  g.walkTo(A.bed,'bed');g.advance(3.8)
  for(const gap of [1.18,.93,1.4,.89,1.2,1.21]){
    g.action('act')
    g.advance(gap)
  }
  const h=g.s.history
  const query=(history:typeof h,kind:string)=>threads(history).find(q=>q.mark.kind===kind)!.mark
  const keys=keyTimes(h,query(h,'play')),bounces=bounceTimes(h,query(h,'bounce'))
  assert.deepEqual(keys.map(q=>q.key),[2,5,6,4,3,2,7,1])
  assert.equal(bounces.length,7)
  g.visit('station');g.action('act')
  for(let i=0;i<1516;i++){
    g.key(i%2 ? 5 : 0)
    g.advance(.31)
    g.drain()
  }
  const played=reload(turn(grow(reload(g))))
  const saved=played.s.history
  assert.ok(saved.traces.length<=MAX_TRACES)
  assert.deepEqual(keyTimes(saved,query(saved,'play')),keys)
  assert.deepEqual(bounceTimes(saved,query(saved,'bounce')),bounces)
  played.drain()
  played.follow(query(saved,'play'));played.advance(8)
  const notes=played.drain().filter(q=>q.type==='note')
  assert.deepEqual(notes.map(q=>q.key),keys.map(q=>q.key))
  keys.forEach((q,i)=>near(notes[i].t-notes[0].t,q.at))
  played.follow(query(saved,'bounce'));played.advance(10)
  const springs=played.drain().filter(q=>q.type==='bounce')
  assert.equal(springs.length,bounces.length)
  bounces.forEach((at,i)=>near(springs[i].t-springs[0].t,at))
})

test('a full tape keeps the longest walk, the turn onto gravel and the longest stop by the water',()=>{
  const g=childhood()
  const h=g.s.history
  let t=g.s.t
  function cross(face:1|-1,length:number,ground:'wood'|'gravel') {
    const trace=record(h,0,'lake','walk',t,0,face,'walk')
    trace.duration=length
    trace.endX=face*length*61
    trace.steps=[{at:t+.17,ground},{at:t+.47,ground}]
    t+=length
    return trace
  }
  function wait(length:number) {
    const trace=record(h,0,'lake','rest',t,0,1,'stand')
    trace.duration=length
    h.lake+=length
    t+=length
    return trace
  }
  wait(.15)
  cross(1,.53,'wood')
  const pause=wait(2.2), walk=cross(1,2.4,'wood')
  cross(-1,.58,'gravel')
  const steps=stepTimes(h,walk)
  assert.deepEqual(steps.map(q=>q.ground),['wood','wood','gravel','gravel'])
  for(let i=0;i<650;i++){
    record(h,0,'station','play',t,0,1,'play',i%8)
    t+=.25
  }
  g.s.t=t
  const saved=reload(g).s.history
  const reel=threads(saved)
  assert.deepEqual(reel.find(q=>q.title==='Still water')?.mark,pause)
  const path=reel.find(q=>q.title==='The path')!.mark
  assert.deepEqual(path,walk)
  assert.deepEqual(stepTimes(saved,path),steps)
  assert.ok(saved.traces.length<=MAX_TRACES)
})

test('a companion takes steps, even if the player changes direction 180 times',()=>{
  const g=childhood()
  g.action('next');g.action('next');g.action('assist');g.action('next')
  assert.equal(g.s.age,2)
  for(let i=0;i<180;i++){
    const x=g.s.friendX
    g.advance(.7,{...still(),travel:i%2?-1:1})
    assert.ok(Math.abs(x-g.s.friendX)<90)
  }
  g.visit('lake')
  near(g.s.friendX,A.dock+66)
})
test('there is room to share a drink after turning back from the payphone',()=>{
  const g=childhood()
  g.action('next');g.action('next');g.action('assist');g.action('next')
  g.visit('station')
  g.walkTo(A.phone,'phone')
  g.advance(4)
  near(g.x,-4)
  g.walkTo(A.soda,'soda')
  for(let i=0;i<240;i++){
    g.advance(1/60)
    assert.ok(g.s.friendX-g.x>37,'child obscured while walking or reaching')
  }
  near(g.x,54)
  assert.equal(g.s.friendFace,-1)
  const x=g.s.friendX
  g.advance(4)
  near(g.s.friendX,x,'standing still')
  // Stop manually or restore an older save in which the two overlap.
  g.s.friendX=54
  const old=reload(g)
  old.advance(1)
  assert.ok(Math.abs(old.s.friendX-old.x)>45)
  for(let i=0;i<35;i++){
    old.advance(.43+(i%5)*.17,{...still(),travel:i%2?-1:1})
    old.advance(1)
    assert.ok(Math.abs(old.s.friendX-old.x)>45)
  }
})
test('the child leaves room at the viewer, including on the way downhill from the dome',()=>{
  const g=childhood()
  g.action('next');g.action('next');g.action('assist');g.action('next')
  assert.equal(g.s.age,2)
  for(const hz of [30,60,120])for(const side of [-1,1])for(const offset of [-71,-20,0,18,69,210,-210]){
    g.visit('ridge')
    g.s.pos=position(A.overlook+offset)
    g.s.friendX=g.x+62*side
    if(Math.abs(offset)>72){
      for(let i=0;i<hz*2.5;i++)g.advance(1/hz,{...still(),travel:-Math.sign(offset)})
    }
    g.action('act')
    for(let frame=0;frame<hz*2;frame++){
      const x=g.s.friendX
      g.advance(1/hz)
      assert.ok(Math.abs(g.s.friendX-x)<=142/hz+.001)
      if(Math.abs(offset)<72)assert.ok((g.s.friendX-g.x)*side>32)
      if(g.look!==undefined&&g.look>.39){
        const d=g.s.friendX-A.overlook
        assert.ok(d<=-52||d>=94,'companion covers the glass at '+d)
      }
    }
    near(g.x,A.overlook)
    assert.ok(g.look!>.5)
    assert.equal(g.s.friendFace,g.s.friendX<g.x?1:-1)
    const x=g.s.friendX
    g.action('pedal');g.advance(12)
    near(g.s.friendX,x)
    g.action('lift')
  }
})
test('10,000 signed origin crossings and reversals are stable in both later movements',()=>{
  const g=turn(grow(childhood()))
  for(let num=0;num<2;num++){
    for(let i=0;i<10000;i++){
      const edge=((i%2?1:-1)*(10_000_000_000+i))*256
      g.s.pos=position(edge-.5)
      g.advance(1/58,{...still(),travel:1})
      near(world(g.s.pos),edge+.5)
      g.advance(1/58,{...still(),travel:-1})
      near(world(g.s.pos),edge-.5)
    }
    assert.equal(g.s.part,num+4)
    g.action('home');g.rotate(1);g.action('next')
  }
})

test('the viewer stays on the ridge, whistling back leaves room for both people',()=>{
  const g=childhood()
  g.action('next')
  g.visit('ridge')
  g.action('act')
  g.advance(.5)
  near(g.x,A.overlook)
  near(g.look!,.5)
  g.advance(.5,{...still(),horizontal:1})
  assert.equal(g.look,undefined)
  g.walkTo(A.observatory-158,'observer')
  g.advance(8)
  near(Math.abs(g.x-(A.observatory-158)),55)
  assert.equal(g.s.history.whistle,true)
  const song=g.drain().filter(c=>c.type==='whistle')
  assert.deepEqual(song.map(c=>c.key),[undefined,1,undefined])
  assert.ok(song[1].t-song[0].t>1.2)
  assert.ok(song[2].t-song[1].t>1.2)
  g.visit('station')
  g.action('act')
  g.advance(.4)
  assert.ok(!g.drain().some(c=>c.type==='whistle'))
})

test('each gesture stays on the tape when the stone is offered, then thrown',()=>{
  const g=turn(grow(childhood(),'both'))
  const choices=threads(g.s.history)
  assert.deepEqual(choices.filter(q=>['offer','reply'].includes(q.mark.kind)).map(q=>q.mark.kind),['offer','reply'])
  for (const item of choices) {
    if(item.mark.kind!=='offer'&&item.mark.kind!=='reply')continue
    g.drain()
    g.follow(item.mark)
    assert.equal(g.s.history.traces[g.s.selected].kind,item.mark.kind)
    assert.equal(g.drain().at(0)?.type,item.mark.kind)
  }
})

test('the tape and Next moment follow this visit in time, including a late path and an offer before a reply',()=>{
  let g=childhood()
  g.action('next');g.action('next');g.action('assist');g.action('next')
  g.advance(3,{...still(),travel:1})
  g.action('next');g.advance(9);g.action('act');g.advance(6)
  g.action('next');g.action('next')
  turn(g)
  g.rotate(.85)
  const h=g.s.history
  const times=h.traces.map(q=>q.t)
  const list=threads(h)
  assert.deepEqual(list.map(q=>q.mark.kind),['knock','play','focus','walk','rest','offer','reply','knock'])
  assert.deepEqual(list.map(q=>q.mark.t),list.map(q=>q.mark.t).sort((a,b)=>a-b))
  assert.deepEqual(times,h.traces.map(q=>q.t))
  for(const q of [...list,list[0]]) {
    g.action('act')
    assert.equal(g.s.selected,h.traces.indexOf(q.mark))
    g.advance(.23)
    g=reload(g)
  }
})

test('a very early answer still gives her time to ask, including a reload',()=>{
  for(const delay of [0,.16,.42,.88,1.06,1.21,3.9]){
    let g=wide(turn(grow(childhood(),'offer')))
    g.rotate(1)
    g.listen(0)
    g.advance(.42)
    assert.equal(g.s.caption.text,'[High piano]')
    g.action('next')
    assert.equal(g.s.mode,'foot')
    assert.equal(g.s.caption.text,'')
    const start=g.s.t
    g.drain()
    g.advance(delay)
    g.action('pedal');g.action('lift')
    if(delay<1.2){
      assert.equal(g.s.mode,'foot')
      assert.equal(g.s.earlyPedal,true)
      g=reload(g)
      g.advance(1.19-delay)
      assert.equal(g.s.mode,'foot')
    }
    g.advance(.4)
    assert.equal(g.s.mode,'chord')
    assert.ok(g.s.questionUntil-start>3.5)
    assert.equal(g.drain().filter(c=>c.type==='chord').length,1)
    g.advance(10)
    assert.equal(g.s.mode,'credits')
  }
})

test('the first hand-off, the hesitation and two sets of feet survive replay',()=>{
  const g=childhood()
  g.visit('motel')
  g.action('act');g.action('act')
  g.walkTo(A.bed,'bed');g.advance(3.78)
  g.action('act');g.advance(1.18)
  g.action('act');g.advance(2.86)
  g.action('act');g.advance(.48)
  const impacts=g.drain().filter(q=>q.type==='bounce').map(q=>q.t)
  assert.equal(impacts.length,4)
  const played=turn(grow(reload(g)))
  played.drain()
  const history=played.s.history
  const quilt=threads(history).find(q=>q.mark.kind==='bounce')!
  played.follow(quilt.mark)
  played.advance(7)
  const echoes=played.drain().filter(q=>q.type==='bounce').map(q=>q.t)
  assert.equal(echoes.length,impacts.length)
  const scale=(echoes[3]-echoes[0])/(impacts[3]-impacts[0])
  for(let j=1;j<4;j++)near(echoes[j]-echoes[0],scale*(impacts[j]-impacts[0]))
  const walk=threads(history).find(q=>q.mark.kind==='walk')!
  played.follow(walk.mark)
  played.advance(4)
  const steps=played.drain().filter(q=>q.type==='step')
  assert.equal(steps.length,2)
  assert.ok(steps.every(q=>q.ground==='carpet'&&q.recalled))
})

test('a turn in direction recalls just the recorded boards and gravel',()=>{
  const g=childhood()
  g.action('back')
  g.advance(3,{...still(),horizontal:1})
  g.visit('motel')
  g.advance(2,{...still(),horizontal:-1})
  const visits=turn(grow(reload(g)))
  const path=threads(visits.s.history).find(q=>q.mark.kind==='walk')!
  visits.drain()
  visits.follow(path.mark)
  visits.advance(6)
  const feet=visits.drain().filter(q=>q.type==='step')
  assert.deepEqual(feet.map(q=>q.ground),['wood','wood','gravel','gravel'])
  assert.ok(feet[0].pan!<feet[1].pan! && feet[2].pan!>feet[3].pan!)
})

test('another tap on the wheel after the stars clear is a fine adjustment, never a trip outside',()=>{
  let g=childhood()
  g.action('back');g.visit('dome');g.action('act');g.action('act')
  g.action('act');g.advance(5.38)
  for(let i=0;i<4;i++){g.action('act');g.advance(.42)}
  assert.equal(g.s.mode,'scope')
  assert.equal(intent(g.s),'Turn the wheel')
  assert.equal(backLabel(g.s),'Step back')
  assert.equal(g.s.focused,true)
  assert.equal(focusLevel(g.s.wheel),1)
  assert.equal(g.drain().filter(c=>c.type==='clear').length,1)
  g=reload(g)
  g.action('pedal')
  for(let i=0;i<12;i++){
    const before=g.s.wheel
    g.advance(.28)
    g.action('act')
    assert.notEqual(g.s.wheel,before)
    assert.ok(focusLevel(g.s.wheel)>.89)
  }
  assert.ok(g.s.arc>.9)
  assert.equal(g.s.history.traces.filter(m=>m.kind==='focus').length,1)
  assert.ok(!g.drain().some(c=>c.type==='clear'||c.type==='door'))
  g.action('back')
  assert.equal(g.s.inside,'observatory')
  assert.equal(g.s.mode,'walk')
  g.action('back')
  assert.equal(g.s.inside,null)
})

test('the wheel keeps ticking without erasing the two-note call',()=>{
  const g=childhood()
  g.action('next');g.action('next')
  g.drain()
  for(const gap of [.11,.21,.16,.13,.19,.18,.16,.21]){
    g.action('act');g.advance(gap)
  }
  assert.equal(g.s.caption.text,'[Two whistled notes, falling]')
  const cues=g.drain()
  assert.equal(cues.filter(c=>c.type==='whistle').length,1)
  assert.ok(cues.filter(c=>c.type==='wheel').length>=5)
  g.advance(2);g.action('act')
  assert.equal(g.s.caption.text,'[Brass ticks]')
})

test('the primary turn can find the spiral from either side of focus',()=>{
  const g=childhood()
  g.action('next');g.action('next')
  const initial=saveText(g.s)
  for(let i=0;i<=100;i++){
    const play=new Game(restore(JSON.parse(initial))!)
    play.rotate(i/100-play.s.wheel)
    for(let n=0;n<5;n++)play.action('act')
    assert.equal(play.s.mode,'scope')
    assert.ok(play.s.focused&&focusLevel(play.s.wheel)>.89,'wheel at '+i)
    assert.equal(play.s.history.traces.filter(q=>q.kind==='focus').length,1)
    play.rotate(-.6);play.action('assist')
    assert.equal(focusLevel(play.s.wheel),1)
    assert.equal(play.s.history.traces.filter(q=>q.kind==='focus').length,1)
  }
})

test('the younger visitor gets the step at the telescope and the dock still waits for both of them',()=>{
  let g=childhood()
  g.action('next');g.action('next');g.action('assist');g.action('next')
  assert.equal(g.s.age,2)
  g.visit('dome');g.action('act')
  assert.equal(g.s.inside,'observatory')
  assert.equal(g.target,'lens')
  assert.equal(g.x,A.besideLens)
  g.action('act');g.rotate(.6)
  assert.equal(g.s.mode,'scope')
  assert.ok(g.s.focused)
  g=reload(g)
  assert.equal(g.x,A.besideLens)
  assert.equal(g.s.focused,true)
  g.action('back')
  g.walkTo(459,'notes')
  g.advance(5)
  assert.equal(g.x,458)
  g.walkTo(A.lens,'lens')
  g.advance(5)
  assert.equal(g.x,A.besideLens)
  assert.equal(g.s.mode,'scope')
  assert.equal(completed(g.s),false)
  g.action('next')
  assert.equal(g.s.mode,'duet')
  assert.equal(g.s.history.casts,0)
})

test('an early turn of the brass wheel keeps its date while the later replay finds the right pair of hands',()=>{
  const g=childhood()
  g.action('back');g.visit('dome');g.action('act');g.action('act');g.action('assist')
  assert.equal(g.s.focused,true)
  g.action('pedal');g.rotate(.1);g.action('lift')
  assert.equal(threads(g.s.history).some(q=>q.mark.kind==='focus'),false)
  grow(g)
  turn(g)
  g.rotate(.86)
  const visits=g.s.history.traces.filter(q=>q.kind==='focus')
  assert.deepEqual(visits.map(q=>q.age),[0,1])
  const arc=threads(g.s.history).find(q=>q.mark.kind==='focus')!
  assert.equal(arc.mark,visits[1])
  g.follow(arc.mark)
  assert.equal(g.s.voice,1)
  g.s.selected=g.s.history.traces.indexOf(visits[0])
  g.s.voice=0
  const again=reload(g)
  assert.equal(again.s.voice,1)
  assert.equal(again.s.history.traces[again.s.selected].age,1)
  assert.equal(again.drain().length,0)
})

test('the waver belongs to the lower A, and only the girl lingering there comments on it',()=>{
  const g=childhood()
  assert.equal(g.s.caption.text,'[Piano · A wavers]')
  g.action('pedal')
  g.advance(.52)
  assert.equal(g.s.notice.text,'“How come the A wiggles?”')
  g.advance(3)
  g.key(7)
  assert.equal(g.s.caption.text,'[Piano · A]')
  g.key(2)
  g.advance(1.5)
  assert.ok(g.s.notice.until<g.s.t,'no repeated line')
  const old=grow(childhood())
  old.advance(32)
  old.key(2)
  assert.equal(old.s.caption.text,'[Piano · A]')
  const passing=childhood()
  passing.key(5)
  passing.action('pedal')
  passing.advance(1.7)
  assert.ok(passing.s.notice.until<passing.s.t)
  passing.action('lift')
  passing.key(2)
  passing.advance(1.35)
  assert.equal(passing.s.notice.text,'“How come the A wiggles?”')
  const returned=reload(passing)
  returned.advance(3)
  returned.key(2)
  returned.advance(1.35)
  assert.ok(returned.s.notice.until<returned.s.t)
})

test('the shorter wait is offered only while there is a gap left to shorten',async()=>{
  const {menu}=await import('../src/ui/menu')
  for(const [a,b] of [[.24,.9],[17.3,46.81]]){
    const g=grow(childhood(a,b))
    const label=()=>menu('cassette',g,'touch',true,false)
    const long=a>2
    assert.equal(label().includes('Shorten the gaps'),long)
    g.action('hint')
    assert.match(g.s.notice.text,long?/between taps/:/your taps/)
    g.action('next')
    assert.ok(!label().includes('Shorten the gaps'))
    g.advance(6)
    assert.equal(g.s.mode,'coda')
    assert.equal(g.s.notice.text,'“They did.”')
  }
})

test('the bird shares the bench once and a shortcut never carries its call into another room',()=>{
  const g=childhood()
  g.drain()
  g.action('back')
  const at=g.s.t
  g.advance(3.4)
  const calls=g.drain().filter(q=>q.type==='bird')
  assert.equal(calls.length,1)
  near(calls[0].t-at,3.06)
  assert.equal(g.s.caption.text,'[A bird calls from the bench]')
  g.walkTo(A.bench,'bench')
  g.advance(6.5)
  assert.ok(g.bluebird&&g.bluebird.away>0)
  g.advance(5)
  assert.ok(g.bench)
  assert.ok(completed(g.s))
  assert.equal(g.s.age,0)
  assert.equal(g.drain().filter(q=>q.type==='bird').length,0)
  g.visit('station')
  assert.ok(!g.bluebird)
  g.action('act')
  g.action('back')
  g.advance(5)
  assert.equal(g.drain().filter(q=>q.type==='bird').length,0)
  const skip=childhood()
  skip.action('back')
  skip.advance(2.9)
  skip.visit('motel')
  skip.action('act')
  skip.action('act')
  skip.advance(2)
  assert.equal(skip.drain().filter(q=>q.type==='bird').length,0)
  assert.ok(!skip.bluebird)
})

test('each hand starts with its own gesture and can only recall events from that age',()=>{
  for(const trip of ['both','skip','offer']){
    const g=star(grow(childhood(.28,.65),trip))
    g.remember(0)
    assert.equal(g.s.movedStar,false)
    explore(g)
    const h=g.s.history
    const known=JSON.stringify(h)
    const gesture=()=>h.traces[g.s.selected]?.kind
    g.remember(0)
    assert.equal(gesture(),'knock')
    g.remember(0)
    assert.equal(gesture(),'play')
    g.remember(1)
    assert.equal(gesture(),'focus')
    g.remember(2)
    assert.equal(g.s.voice,2)
    if(trip==='both'){
      assert.equal(gesture(),'reply')
      assert.equal(h.traces[g.s.selected]?.age,2)
      g.remember(2)
      g.remember(2)
      assert.ok(['offer','reply','rest'].includes(gesture()))
    }else if(trip==='offer')assert.equal(gesture(),'offer')
    else assert.ok(!['offer','reply'].includes(gesture()))
    g.remember(3)
    assert.equal(gesture(),'knock')
    assert.equal(h.traces[g.s.selected]?.age,3)
    assert.equal(JSON.stringify(h),known)
  }
})

test('a brass chain catches once under the fingertips, even across a bookmark',()=>{
  let g=childhood()
  g.visit('motel')
  g.openRoom('motel')
  assert.equal(g.target,'lamp')
  g.action('act');g.advance(.36)
  assert.equal(g.pull<.49,true)
  g.drain()
  g=reload(g)
  g.advance(.25)
  assert.equal(g.s.shadeOff,false)
  const left=.49*1.08-(g.s.t-g.s.pullAt)
  assert.ok(left>0)
  g.advance(left+.0001)
  assert.equal(g.s.shadeOff,true)
  assert.equal(g.drain().filter(k=>k.type==='pull').length,1)
  g=reload(g)
  g.action('act')
  g.advance(3)
  assert.equal(g.drain().filter(k=>k.type==='pull').length,0)
  g.action('act')
  g.advance(.3)
  g.advance(.14,{...still(),travel:-1})
  g.advance(.55)
  assert.equal(g.s.shadeOff,true,'contact cancelled on walking away')
  g.walkTo(A.lamp,'lamp')
  g.advance(2)
  assert.equal(g.s.shadeOff,false)
  assert.deepEqual(g.s.history.traces.filter(t=>t.kind==='pull').map(q=>q.key),[0,1])
})

test('the bucket can rattle without a bed jump, from either side or after a jump',()=>{
  for(const start of [344,179,595]){
    let g=childhood()
    g.visit('motel')
    g.openRoom('motel')
    g.s.pos=position(start)
    if(start===344){g.action('act');g.advance(.12)}
    g.walkTo(A.ice,'ice')
    g.advance(6)
    near(g.x,417)
    assert.equal(g.s.onBed,false)
    assert.equal(g.target,'ice')
    assert.equal(g.s.bounceCount,start===344?1:0)
    assert.equal(g.drain().filter(k=>k.type==='ice').length,1)
    g=reload(g)
    g.action('act')
    g.advance(.32)
    assert.ok(g.iceTime>0&&g.iceTime<.01)
    assert.equal(g.drain().filter(k=>k.type==='ice').length,1)
    g.action('back')
    g.advance(2)
    assert.equal(g.s.inside,null)
    assert.equal(g.s.history.traces.filter(t=>t.pose==='ice').length,2)
  }
})

test('the key sticks once per visit to the valley, touching the lock at .30 even across a save',()=>{
  for(let age=0;age<4;age++){
    let g=childhood()
    for(let a=0;a<age;a++){
      g.action('next')
      if(a===0){g.action('next');g.action('assist')}
      if(a===1)g.action('next')
    }
    assert.equal(g.s.age,age)
    g.visit('motel')
    g.action('act')
    const at=g.s.t
    g.advance(.284)
    near(g.unlocking,.284/.98)
    assert.ok(!g.drain().some(q=>q.type==='key'))
    g=reload(g)
    g.advance(.025)
    const key=g.drain().filter(q=>q.type==='key')
    assert.equal(key.length,1)
    near(key[0].t,at+.3)
    assert.equal(g.s.notice.text,['“It won’t turn.”','“Still sticks.”','“Here, let me.”',''][age])
    g=reload(g)
    g.advance(.8)
    near(g.unlocking,1)
    g.action('act')
    assert.equal(g.s.inside,'motel')
    g.action('back')
    g.action('act')
    assert.equal(g.s.inside,'motel')
    assert.ok(!g.drain().some(q=>q.type==='key'))
  }
})
test('walking off before the click leaves the lock alone, and a quick double action enters once',()=>{
  for(const wait of [0,.25,.301,.79]){
    const g=childhood()
    g.visit('motel')
    g.action('act')
    g.advance(.245)
    g.advance(.15,{...still(),travel:1})
    assert.ok(!g.s.keyLoose)
    assert.ok(!g.drain().some(q=>q.type==='key'))
    g.action('act')
    g.advance(.163)
    assert.equal(g.x,A.motel)
    assert.ok(g.s.keyLoose)
    g.advance(wait)
    g.action('act')
    assert.equal(g.s.inside,'motel')
    g.advance(.9)
    assert.deepEqual(g.drain().map(q=>q.type).filter(type=>type==='door'||type==='key'),['key','door'])
  }
})

test('small touch zooms traverse five scales smoothly and a drag takes over immediately',()=>{
  for(const reduced of [false,true]){
    const g=wide(turn(grow(childhood(),'both')))
    g.settings.reduced=reduced
    for(let i=0;i<2;i++)g.firstTurn(-1,true)
    g.advance(1)
    assert.equal(g.s.scale,0)
    for(let i=0;i<5;i++){
      g.firstTurn(1,true)
      g.advance(.55)
      near(g.s.scale,(i+(reduced?1:.5))/5)
      g.advance(.6)
      near(g.s.scale,(i+1)/5)
    }
    assert.equal(g.s.reached,true)
    g.firstTurn(-1,true);g.advance(.3)
    g.rotate(-.075)
    const end=g.s.scale
    g.advance(20)
    near(g.s.scale,end)
    g.firstTurn(-1,true);g.advance(.1)
    g.action('back')
    g.advance(1)
    assert.equal(g.s.mode,'turn')
    near(g.s.scale,0)
  }
})
test('taps in the same direction keep the speed of the pullback, with both ends at rest',()=>{
  const g=wide(turn(grow(childhood())))
  const step=1/120
  for(const direction of [1,-1]){
    // Short screen visit, including the pause to listen after the first tap.
    const presses=[0,1.4,1.9,2.18,2.89,3.11,3.28,3.69].map(t=>Math.round(t/step))
    let rate=0
    for(let i=0;i<6/step;i++){
      if(presses.includes(i))g.firstTurn(direction,true)
      const last=g.s.scale
      g.advance(step)
      const now=direction*(g.s.scale-last)/step
      assert.ok(now>=-1e-10&&now<=.273,'Speed outside the range of a single tap')
      assert.ok(Math.abs(rate-now)<1.01*step,'Sudden change on frame '+i+': '+rate+' to '+now)
      rate=now
    }
    near(rate,0)
    near(g.s.scale,direction>0?1:0)
    assert.equal(g.s.mode,'wide')
  }
})

test('a flurry of magnifier taps never goes past the light or chooses the return',()=>{
  const g=wide(turn(grow(childhood())))
  for(let i=0;i<6;i++){
    g.firstTurn(1,true)
    g.advance(.083)
  }
  g.advance(7)
  near(g.s.scale,1)
  assert.equal(g.s.mode,'wide')
  assert.ok(g.s.reached)
})

test('the payphone gives someone a moment to answer, unless we walk away or ask for help',()=>{
  function dial(){
    const g=grow(childhood())
    g.advance(32)
    g.action('back')
    g.walkTo(A.phone,'phone')
    for(let i=0;i<300&&g.s.phoneAt<0;i++)g.advance(1/60)
    assert.ok(g.s.phoneAt>=0)
    return g
  }
  function call(){
    const g=dial()
    g.advance(1.2)
    assert.equal(g.s.notice.text,'“Hello?”')
    assert.equal(g.drain().filter(q=>q.type==='phone').length,1)
    g.advance(1.12)
    assert.ok(g.s.notice.until<g.s.t)
    return g
  }
  const ringing=dial()
  ringing.showHint()
  const hint=ringing.s.notice
  ringing.advance(3)
  assert.equal(ringing.s.notice,hint)
  const waiting=call()
  waiting.advance(.5)
  assert.equal(waiting.s.notice.text,'“Oh. Wrong number.”')
  assert.ok(waiting.phone<1,'she is still holding the receiver')
  const walking=call()
  walking.advance(.6,{...still(),horizontal:1})
  assert.ok(walking.s.notice.until<walking.s.t)
  const help=call()
  help.showHint('keyboard')
  const words=help.s.notice.text
  help.advance(.6)
  assert.equal(help.s.notice.text,words)
  assert.doesNotMatch(words,/Wrong number/)
})

test('only the on-demand star hint names the current control and it follows a turn back',()=>{
  const g=star(grow(childhood()))
  g.advance(90)
  assert.equal(g.titleQuiet,true)
  assert.ok(g.s.notice.until<g.s.t)
  for(const [device,instruction] of [['keyboard',/right arrow/],['pad',/stick to the right/],
    ['touch',/Drag the star/],['mouse',/Drag the star/]] as const){
    g.showHint(device)
    assert.match(g.s.notice.text,instruction)
    g.refreshHint(device)
    assert.match(g.s.notice.text,instruction)
  }
  g.rotate(.13);g.refreshHint('mouse')
  assert.equal(g.s.notice.text,'')
  g.showHint('mouse')
  assert.match(g.s.notice.text,/right to turn farther/)
  g.rotate(.83);g.refreshHint('mouse')
  assert.match(g.s.notice.text,/right to turn farther/)
  explore(g)
  assert.equal(g.s.notice.text,'')
  g.showHint('keyboard')
  assert.match(g.s.notice.text,/E plays/)
  g.refreshHint('pad')
  assert.equal(g.s.notice.text,'')
  g.showHint('pad')
  assert.match(g.s.notice.text,/A plays/)
  g.rotate(-.95)
  g.refreshHint('pad')
  assert.equal(g.s.notice.text,'')
  g.showHint('pad')
  assert.match(g.s.notice.text,/right to turn farther/)
})

test('the eyecup holds while the valley moves. Repeating the look buys time without a cut',async()=>{
  const {describePicture}=await import('../src/ui/descriptions')
  const g=childhood()
  g.visit('ridge')
  g.action('act');g.advance(4.1)
  const view=()=>describePicture(g.s,g.resonance,!!g.preview,g.look)
  assert.match(view(),/socks/)
  assert.match(g.s.notice.text,/sock falls/)
  g.action('act')
  near(g.look!,.5)
  g.action('pedal');g.advance(53)
  assert.equal(g.s.mode,'walk')
  near(g.sound.lookT!,3.95)
  assert.match(view(),/path on the water/)
  g.action('lift');g.advance(.6)
  assert.match(view(),/socks/)
  g.advance(1.8)
  assert.equal(g.look,undefined)
  assert.doesNotMatch(view(),/socks/)
  g.action('act');g.advance(4.89)
  g.action('pedal');g.advance(12)
  near(g.sound.lookT!,3.95)
  assert.match(view(),/socks/)
  g.action('lift');g.advance(2.4)
  assert.equal(g.look,undefined)
  g.action('next');g.visit('ridge');g.action('act');g.advance(2)
  assert.match(view(),/birdhouse/)
  g.action('pedal');g.advance(.3,{...still(),horizontal:-1})
  assert.equal(g.look,undefined)
})
test('the eyepiece lines up from either side. The hand follows a repeat or an immediate walk away',()=>{
  for(const offset of [-61,-1.85,-.004,0,.005,1,36]){
    const g=childhood()
    g.visit('ridge')
    g.s.pos=position(A.overlook+offset)
    g.action('act')
    g.advance(1.44)
    assert.equal(g.x,A.overlook)
    assert.equal(g.s.face,1)
    assert.ok(g.look!>0)
    for(const t of [4.949,4.976,5.064,5.11,5.24,5.34,5.395,5.41]){
      g.advance(t-g.look!)
      const before=viewerPhase(g.look!)
      near(g.look!,t)
      g.action('act')
      near(g.look!,before)
      near(viewerPhase(g.look!),before)
    }
    g.advance(2)
    const look=g.look!
    const heading=offset<0?-1:1
    g.advance(.016,{...still(),horizontal:heading})
    assert.equal(g.look,undefined)
    near(g.viewerRelease!.elapsed,.016)
    near(g.viewerRelease!.look,look)
    assert.ok((g.x-A.overlook)*heading>0)
    g.advance(.17)
    assert.equal(g.viewerRelease,undefined)
    g.action('act');g.advance(.52)
    g.advance(.02,{...still(),horizontal:heading})
    assert.ok(g.viewerRelease)
    g.visit('dome')
    assert.equal(g.viewerRelease,undefined)
  }
})
