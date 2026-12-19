import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game,still} from '../src/game/game'
import {fresh,voiceIds} from '../src/game/state'
import {restore,saveText} from '../src/game/storage'
import {keyTimes,threads} from '../src/game/timeline'
import {menu} from '../src/ui/menu'
import {passage} from '../src/audio/score'

const right={...still(),horizontal:1}
const left={...still(),horizontal:-1}

function arrive(keys=7,replace=false){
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

test('the star waits indefinitely. A single gesture opens the years with four bars and her actual performance',()=>{
  for(const n of [1,8,24]){
    const g=arrive(n,true)
    const old=structuredClone(g.s.history)
    const first=old.traces.find(q=>q.age===0&&q.kind==='play')!
    const expected=keyTimes(old,first)
    assert.equal(expected.length,n)
    g.advance(81)
    assert.equal(g.s.movedStar,false)
    assert.equal(g.guiding,false)
    g.action('act')
    assert.equal(g.guiding,true)
    const t=g.s.t
    let prior=g.s.angle
    for(let i=0;i<372;i++){
      g.advance(.025)
      assert.ok(g.s.angle>=prior)
      prior=g.s.angle
      assert.equal(g.s.selected,-1)
    }
    assert.ok(g.s.angle>.998)
    assert.ok(g.s.t-t<passage.bars[4])
    g.advance(1.84)
    assert.equal(g.s.angle,1)
    assert.equal(g.s.selected,-1)
    assert.ok(g.s.opened)
    g.advance(.36)
    assert.equal(g.selection?.kind,'play')
    assert.equal(g.selection?.age,0)
    g.advance(Math.max(3.14,expected.at(-1)!.at+1.68))
    const notes=g.drain().filter(q=>q.type==='note')
    assert.deepEqual(notes.map(q=>q.key),expected.map(q=>q.key))
    assert.equal(notes[0].firstNote,true)
    assert.ok(Math.abs(notes[0].t-t-passage.bars[5])<.034)
    expected.forEach((q,i)=>assert.ok(Math.abs(notes[i].t-notes[0].t-q.at)<1e-7))
    assert.equal(g.s.selected,-1)
    assert.equal(g.guiding,false)
    assert.equal(g.selection?.kind,'play')
    for(let i=0;i<22;i++){
      const light=g.selectionLight
      g.advance(.1)
      assert.ok(!g.selection||g.selectionLight<=light)
    }
    assert.equal(g.selection,undefined)
    g.advance(140)
    assert.equal(g.s.mode,'turn')
    assert.equal(g.s.angle,1)
    assert.equal(g.s.voice,0)
    assert.equal(g.s.scale,0)
    assert.equal(g.s.reached,false)
    assert.deepEqual(g.s.history.traces,old.traces)
    assert.deepEqual(g.s.history.knocks,old.knocks)
    assert.deepEqual(g.s.history.keys,old.keys)
    assert.equal(g.drain().filter(q=>q.type==='note').length,0)
  }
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
test('new visits light one suggestion. The chosen moment and voices survive reload and stay reversible',()=>{
  let g=arrive()
  g.action('act');g.advance(28)
  const table=()=>menu('traces',g,'touch',true,false)
  const voice=()=>menu('cassette',g,'touch',true,false)
  assert.equal((table().match(/beckon/g)??[]).length,1)
  assert.match(table(),/Kitchen light/)
  assert.equal(g.s.heardMoments.length,1)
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
