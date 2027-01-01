import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,still} from '../src/game/game'
import {fresh,voiceIds} from '../src/game/state'
import {restore,saveText} from '../src/game/storage'
import {bounceTimes,emptyHistory,keyTimes,record,rhythm,springFlight,threads} from '../src/game/timeline'
import {framing,pullback,resumeSequence,sequence} from '../src/game/sequence'
import {menu} from '../src/ui/menu'
import {passage} from '../src/audio/score'

const right={...still(),horizontal:1}
const left={...still(),horizontal:-1}

function arrive(keys=8,replace=false){
  const g=new Game(fresh(1997))
  g.action('act');g.action('assist');g.advance(3)
  if(replace){
    g.key(7);g.advance(1);g.key(7);g.retake('play')
  }
  for(let i=0;i<keys;i++){
    g.key((i*3+2)%8)
    g.advance(i===3?.86:.27)
  }
  if(replace)g.keepTake()
  g.visit('ridge');g.action('act');g.advance(2)
  g.action('next');g.action('next');g.action('assist');g.advance(6)
  g.linger();g.advance(2)
  g.action('next');g.action('next');g.advance(6)
  g.action('next');g.action('next');g.advance(30)
  g.linger();g.advance(2)
  g.action('next');g.advance(35,right)
  assert.equal(g.s.mode,'turn')
  assert.equal(g.titleQuiet,true)
  assert.equal(g.s.movedStar,false)
  assert.equal(g.s.angle,0)
  assert.equal(g.guiding,false)
  g.drain()
  return g
}
const reopen=(g:Game)=>{
  const saved=restore(JSON.parse(saveText(g.s)))
  assert.ok(saved)
  return new Game(saved)
}

test('one turn plays the whole walk in order, with her actual performance and one frame per age',()=>{
  for(const n of [8,14,24]){
    const g=arrive(n,true)
    const old=structuredClone(g.s.history)
    const list=threads(g.s.history)
    const first=list.find(q=>q.mark.kind==='play')!.mark
    const expected=keyTimes(old,first)
    assert.equal(expected.length,n)
    g.advance(81)
    assert.equal(g.s.movedStar,false)
    assert.equal(g.guiding,false)
    g.action('act')
    const t=g.s.t
    let prior=g.s.angle
    for(let i=0;i<372;i++){
      g.advance(.025)
      assert.ok(g.s.angle>=prior)
      prior=g.s.angle
      assert.equal(g.s.selected,-1)
      assert.equal(g.sequencing,false)
    }
    assert.ok(g.s.angle>.998)
    assert.ok(g.s.t-t<passage.bars[4])
    g.advance(.06)
    assert.equal(g.sequencing,true)
    assert.equal(g.s.angle,1)
    assert.equal(g.s.selected,-1)
    assert.ok(g.s.opened)
    const cut=g.cut,seen=[]
    let scale=0,full=0
    while(g.sequencing&&g.s.t<t+180){
      assert.equal(g.browsing,false)
      assert.equal(g.stops.length,0)
      assert.equal(g.s.reached,false)
      assert.equal(g.cut,cut)
      if(g.selection){
        if(seen.at(-1)!==g.selection)seen.push(g.selection)
        const next=list[seen.length]?.mark
        if(next?.age===g.selection.age){
          assert.equal(g.camera?.age,g.selection.age)
          assert.equal(g.camera?.amount,1)
        }
      }
      assert.ok(g.s.scale>=scale)
      scale=g.s.scale
      if(scale===1)full++
      g.advance(.04)
    }
    assert.deepEqual(seen,list.map(q=>q.mark))
    assert.deepEqual(g.s.heardMoments,seen.map(q=>g.s.history.traces.indexOf(q)))
    const notes=g.drain().filter(q=>q.type==='note')
    assert.deepEqual(notes.map(q=>q.key),expected.map(q=>q.key))
    assert.equal(notes[0].firstNote,true)
    expected.forEach((q,i)=>assert.ok(Math.abs(notes[i].t-notes[0].t-q.at)<1e-7))
    assert.ok(full>=95,'four unobstructed seconds in the distance')
    assert.equal(g.browsing,true)
    assert.equal(g.s.mode,'wide')
    assert.equal(g.s.scale,1)
    assert.equal(g.currentStop,g.stops.length-1)
    g.advance(140)
    assert.equal(g.s.mode,'wide')
    assert.deepEqual(g.s.history.traces,old.traces)
    assert.deepEqual(g.s.history.knocks,old.knocks)
    assert.deepEqual(g.s.history.keys,old.keys)
    assert.equal(g.drain().filter(q=>q.type==='note').length,0)
  }
})

test('the next light rises as the last recedes, after all the contacts have landed',()=>{
  const h=emptyHistory()
  h.knocks=[.41,1.95,.57,2.4]
  record(h,0,'station','knock',0,152,1,'knock')
  for(const t of [8,9.2,9.96,10.52,11.32,13.2,14])
    record(h,0,'motel','bounce',t,140,1,'bounce')
  record(h,0,'trail','collar',17,153,1,'look')
  record(h,1,'observatory','focus',65,282,1,'turn')
  const seq=sequence(h)
  const [knock,bunny,cat,wheel]=seq.memories
  assert.ok(bunny.at-knock.at>rhythm(h.knocks).at(-1)!)
  const landed=bunny.at+bounceTimes(h,bunny.mark).at(-1)!+springFlight
  assert.ok(cat.at-landed>0&&cat.at-landed<1)
  assert.ok(bunny.end>cat.at)
  assert.equal(framing(seq,landed)!.opacity,1)
  for(const dt of [0,.16,.48]){
    const f=framing(seq,cat.at+dt)!
    assert.equal(f.age,0)
    assert.equal(f.amount,1)
    assert.equal(f.light,1)
    assert.equal(f.previous?.mark,bunny.mark)
    assert.ok(f.opacity>0&&f.opacity<1)
    assert.ok(Math.abs(f.previous!.opacity+f.opacity-1)<1e-10)
  }
  assert.equal(framing(seq,bunny.end)!.previous,undefined)
  const between=framing(seq,cat.end)!
  assert.ok(between.age>0&&between.age<1)
  assert.ok(wheel.at-cat.end>0&&wheel.at-cat.end<1)
  assert.equal(framing(seq,wheel.at)!.previous,undefined)
  assert.ok(Math.abs(seq.end-seq.wide-42)<1e-10)
})

test('a held direction, drag, second tap, walking, reduced motion and reload all leave control with the visitor',()=>{
  const a=arrive()
  a.firstTurn(1);a.advance(.81,right)
  assert.equal(a.guiding,false)
  assert.ok(a.s.angle>.14&&a.s.angle<.16)
  const at=a.s.angle
  a.advance(32)
  assert.equal(a.s.angle,at)
  const b=arrive()
  b.rotate(.467)
  b.advance(33)
  assert.equal(b.s.angle,.467)
  assert.equal(b.s.opened,false)
  const c=arrive()
  c.settings.reduced=true
  c.firstTurn(1);c.advance(30)
  assert.equal(c.s.angle,.2)
  assert.equal(c.guiding,false)
  for(const action of ['reverse','walk','press','reload','reduce','drag']){
    let g=arrive()
    g.firstTurn(1);g.advance(.11,right);g.advance(4.2)
    assert.equal(g.guiding,true)
    const a=g.s.angle
    if(action==='reverse')g.advance(.23,left)
    if(action==='walk')g.advance(.1,{...still(),travel:-1})
    if(action==='drag')g.rotate(-.12)
    if(action==='press')g.action('act')
    if(action==='reload')g=reopen(g)
    if(action==='reduce'){g.settings.reduced=true;g.advance(.04)}
    assert.equal(g.guiding,false)
    const angle=g.s.angle
    assert.ok(angle<=a)
    g.advance(32)
    assert.equal(g.s.angle,angle)
    assert.equal(g.s.selected,-1)
    assert.equal(g.s.mode,'turn')
  }
})
test('the chosen moment and voices survive reload and stay reversible after the last view',()=>{
  let g=arrive()
  g.action('act');g.advance(180)
  g.action('back')
  const table=()=>menu('traces',g,'touch',true,false)
  const voice=()=>menu('cassette',g,'touch',true,false)
  assert.equal((table().match(/beckon/g)??[]).length,0)
  assert.match(table(),/Kitchen light/)
  assert.equal(g.s.heardMoments.length,threads(g.s.history).length)
  assert.equal(g.s.history.traces.filter(q=>q.house).length,3)
  for(const entry of threads(g.s.history)) {
    g.follow(entry.mark)
    assert.ok(g.s.heardMoments.includes(g.s.selected))
  }
  assert.equal((table().match(/beckon/g)??[]).length,0)
  const before=g.s.heardMoments.slice()
  g=reopen(g)
  assert.deepEqual(g.s.heardMoments,before)
  g.action('next')
  assert.equal(g.s.mode,'wide')
  assert.equal((voice().match(/beckon/g)??[]).length,1)
  for(const i of voiceIds(g.s))g.listen(i)
  assert.equal((voice().match(/beckon/g)??[]).length,0)
  const heard=g.s.heardVoices.slice()
  g=reopen(g)
  assert.deepEqual(g.s.heardVoices,heard)
  g.action('back');g.advance(40)
  assert.equal(g.s.mode,'turn')
  assert.equal(g.s.selected,-1)
  assert.equal(g.guiding,false)
  assert.equal((table().match(/beckon/g)??[]).length,0)
})

test('a drag has to finish the turn. No held input or shortcut can leave the playing sequence',()=>{
  for(const reduced of [false,true]){
    const g=arrive()
    g.settings.reduced=reduced
    g.rotate(.99)
    g.action('next')
    g.advance(90)
    assert.equal(g.s.angle,.99)
    assert.equal(g.s.opened,false)
    assert.equal(g.stops.length,0)
    g.rotate(.01)
    assert.equal(g.sequencing,true)
    const view=new Set<number>()
    for(let i=0;i<1800&&g.sequencing;i++){
      const before=g.s.selected
      g.rotate(-1);g.firstTurn(1,true);g.walkTo(-108);g.listen(2);g.remember(1)
      g.seek(0);g.follow(threads(g.s.history)[1].mark);g.replayTurn()
      for(const cmd of ['act','next','home','auto','hint','pedal','back','other','far'] as const)g.action(cmd)
      assert.equal(g.s.selected,before)
      assert.equal(g.s.notice.text,'')
      assert.equal(g.pedal,false)
      assert.equal(g.s.angle,1)
      assert.equal(g.x,0)
      view.add(g.s.scale)
      g.advance(.12,{horizontal:-1,travel:1,vertical:1})
    }
    assert.equal(g.browsing,true)
    assert.equal(g.s.scale,1)
    assert.equal(g.x,0)
    if(reduced)assert.deepEqual([...view],[0,.14,.326,.646,1])
    else assert.ok(view.size>250)
    for(let i=g.stops.length-1;i>=0;i--){
      g.seek(i)
      assert.equal(g.currentStop,i,g.stops[i].title)
      assert.equal(g.selection,g.stops[i].mark)
    }
    g.replayTurn()
    g.advance(90)
    assert.equal(g.s.angle,0)
    assert.equal(g.titleQuiet,true)
    g.action('act')
    if(reduced)for(let n=0;n<3;n++)g.action('act')
    g.advance(180)
    assert.equal(g.browsing,true)
    assert.equal(g.s.heardMoments.length,threads(g.s.history).length)
  }
})

test('a jump from an age without a recorded gesture can still land on the whole platform',()=>{
  const g=arrive()
  g.s.history.traces=g.s.history.traces.filter(m=>m.age!==2)
  g.rotate(1)
  g.advance(180)
  const midlife=g.stops.findIndex(q=>q.age===2)
  const platform=g.stops.findIndex(q=>q.title==='All four ages')
  assert.ok(midlife>=0&&platform>midlife)
  g.seek(midlife)
  assert.equal(g.currentStop,midlife)
  g.seek(platform)
  assert.equal(g.currentStop,platform)
  assert.equal(g.selection,undefined)
})

test('older, slower bookmarks keep their phrase, the next unheard memory and their distance',()=>{
  const g=arrive(24,true)
  const seq=sequence(g.s.history)
  g.rotate(1)
  const i=seq.memories.findIndex(q=>q.mark.kind==='play')
  const tune=seq.memories[i],next=seq.memories[i+1]
  g.advance(tune.at+1.58)
  const expected=keyTimes(g.s.history,tune.mark).filter(k=>k.at>g.s.inspect)
  // The previous version left longer rests. Its saved time no longer
  // names the same picture, but the trace and elapsed notes still do.
  g.s.sequenceTime+=4.25
  const mid=reopen(g)
  assert.equal(mid.selection?.kind,'play')
  assert.equal(mid.s.inspect,g.s.inspect)
  assert.ok(Math.abs(mid.s.sequenceTime-(tune.at+g.s.inspect))<.001)
  mid.advance(next.at-mid.s.sequenceTime+.2)
  assert.deepEqual(mid.drain().filter(q=>q.type==='note').map(q=>q.key),expected.map(q=>q.key))
  g.s.inspect=next.at-tune.at+1
  g.s.sequenceTime=tune.at+4.25+g.s.inspect
  const tail=reopen(g)
  assert.equal(tail.selection?.kind,'play')
  tail.advance(.05)
  assert.deepEqual(tail.selection,next.mark)
  assert.equal(tail.drain().filter(q=>q.type==='note').length,0)
  tail.advance(seq.wide-tail.s.sequenceTime+17.1)
  const scale=tail.s.scale
  tail.s.sequenceTime+=19.82
  const far=reopen(tail)
  assert.equal(far.s.mode,'wide')
  assert.equal(far.s.scale,scale)
  far.advance(.001)
  assert.ok(far.s.scale>=scale)
  assert.ok(Math.abs(far.s.scale-pullback(17.101,false))<1e-7)
  assert.equal(far.browsing,false)
  far.advance(25)
  assert.equal(far.browsing,true)
})

test('restoring an older pullback at a stop never reverses the camera for a frame',()=>{
  const s=fresh(1997)
  s.mode='wide'
  const seq=sequence(s.history)
  for(const reduced of [true,false]){
    for(const t of [5,10,12,18,23,25.8,31,38]){
      s.modeT=t-.031
      s.sequenceTime=seq.wide+21.4+t
      s.scale=pullback(t,reduced)
      resumeSequence(seq,s)
      const next=pullback(s.sequenceTime-seq.wide+.001,reduced)
      assert.ok(next>=s.scale)
      assert.ok(Math.abs(next-pullback(t+.001,reduced))<1e-6)
    }
  }
})

test('reopening during her tune continues only the remaining contacts and keeps the pullback locked',()=>{
  const a=arrive(24,true)
  a.rotate(1)
  while(a.selection?.kind!=='play'&&a.s.sequenceTime<30)a.advance(.05)
  a.advance(1.58)
  assert.equal(a.selection?.kind,'play')
  const expected=keyTimes(a.s.history,a.selection!).filter(k=>k.at>a.s.inspect)
  assert.ok(expected.length>0&&expected.length<24)
  let b=reopen(a)
  assert.equal(b.sequencing,true)
  assert.deepEqual(a.camera,b.camera)
  b.advance(28)
  assert.deepEqual(b.drain().filter(q=>q.type==='note').map(q=>q.key),expected.map(q=>q.key))
  while(b.s.scale<.58&&b.s.sequenceTime<140)b.advance(.05)
  const scale=b.s.scale
  b=reopen(b)
  assert.equal(b.s.scale,scale)
  assert.equal(b.sequencing,true)
  b.action('next')
  assert.equal(b.browsing,false)
  b.advance(60)
  b=reopen(b)
  assert.equal(b.browsing,true)
  assert.equal(b.currentStop,b.stops.length-1)
  const raw=JSON.parse(saveText(b.s))
  delete raw.sequenceTime
  assert.equal(new Game(restore(raw)!).browsing,true)
  raw.reached=false
  raw.scale=.46
  const legacy=new Game(restore(raw)!)
  legacy.advance(.016)
  assert.ok(Math.abs(legacy.s.scale-.46)<.003)
  legacy.advance(60)
  assert.equal(legacy.browsing,true)
})
