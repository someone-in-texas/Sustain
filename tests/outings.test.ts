import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game/game'
import {menu} from '../src/ui/menu'
import {fresh,witnessedStone} from '../src/game/state'
import {ANCHORS as A} from '../src/game/map'
import {checkDeparture,outing} from '../src/game/outings'
import {restore,saveText} from '../src/game/storage'
import {record} from '../src/game/timeline'

const first=()=>{
  const g=new Game(fresh(1997))
  g.action('act')
  g.action('assist')
  g.advance(3)
  assert.equal(outing(g.s),undefined)
  for(const key of [4,2,0,1,5,4,3,2])g.key(key)
  return g
}
const reload=(g:Game)=>{
  const s=restore(JSON.parse(saveText(g.s)))
  assert.ok(s)
  return new Game(s)
}
const dock=()=>{
  const g=first()
  g.action('next');g.action('next');g.action('assist')
  g.action('next');g.action('next')
  assert.equal(g.s.mode,'duet')
  return g
}

test('a single warm stop, a choice on the bench and no queue of errands',()=>{
  const g=first()
  assert.equal(outing(g.s)?.where,'motel')
  for(const p of ['keyboard','touch','pad','mouse'] as const){
    const page=menu('cassette',g,p,true,false)
    assert.match(page,/go\/motel" class="beckon"/)
    assert.equal(page.match(/beckon/g)?.length,1)
    assert.match(page,/class="departure"[^>]*>Take the train/)
    const panel=menu('leave',g,p,true,false)
    assert.match(panel,/motel bed/)
    assert.match(panel,/data-cmd="leave"/)
    assert.match(panel,/data-cmd="dismiss"/)
    assert.match(panel,/data-cmd="linger"/)
  }
  g.visit('bench');g.action('act')
  assert.equal(g.shouldConfirm,true)
  const choice=menu('bench',g,'touch',true,false)
  assert.match(choice,/Stay on the bench/)
  assert.equal(choice.match(/Take the train/g)?.length,1)
  g.dismissChoice();g.linger()
  assert.equal(g.x,A.motel)
  assert.equal(g.s.keyLoose,false)
  g.action('act');g.advance(2);g.action('act')
  assert.equal(g.s.inside,'motel')
  g.linger()
  g.advance(3)
  assert.equal(g.target,'bed')
  assert.equal(g.s.bounceCount,0)
  g.action('act');g.advance(2)
  assert.equal(checkDeparture(g.s),false)
  assert.equal(outing(reload(g).s),undefined)
  assert.deepEqual(g.s.history.keys,[4,2,0,1,5,4,3,2])
  assert.equal(g.s.age,0)
})
test('the house she can see in the glass is only familiar after an actual visit',()=>{
  const g=first()
  g.visit('ridge');g.action('act')
  assert.match(g.s.notice.text,/sock falls/)
  g.action('next');g.action('next');g.action('assist')
  assert.equal(outing(g.s)?.where,'ridge')
  g.linger()
  g.advance(1)
  assert.equal(g.x,A.overlook)
  assert.equal(outing(g.s),undefined)
  assert.match(g.s.notice.text,/birdhouse/)
  g.action('next');g.action('next');g.action('next');g.action('next')
  g.advance(34)
  const older=reload(g)
  assert.equal(older.s.age,3)
  assert.equal(outing(older.s)?.where,'ridge')
  older.linger()
  assert.match(older.s.notice.text,/red socks again/)
  assert.deepEqual(older.s.history.traces.filter(q=>q.house).map(q=>q.age),[0,1,3])
  assert.equal(outing(older.s),undefined)
  // The viewer originally pointed back down the same road.
  const legacy=dock()
  record(legacy.s.history,0,'ridge','look',legacy.s.t,A.overlook,1,'look')
  legacy.action('next');legacy.action('next')
  legacy.advance(34)
  assert.equal(outing(legacy.s),undefined)
  legacy.visit('ridge');legacy.action('act')
  assert.doesNotMatch(legacy.s.notice.text,/again/)
})
test('lingering can witness a gift or an answering cast without throwing automatically',()=>{
  for(const throwFirst of [false,true]){
    const g=dock()
    if(throwFirst)g.action('act')
    const count=g.s.history.casts
    assert.equal(outing(g.s)?.where,'lake')
    const choice=menu('leave',g,'keyboard',true,false)
    assert.match(choice,/Wait for the stone/)
    assert.equal(choice.match(/<button/g)?.length,2)
    g.visit('station')
    g.linger()
    assert.equal(g.s.mode,'duet')
    g.advance(7)
    assert.equal(g.s.history.casts,count)
    assert.equal(witnessedStone(g.s),throwFirst?'reply':'offer')
    assert.equal(checkDeparture(g.s),false)
    assert.equal(g.s.age,2)
  }
})
test('the last piece has a deliberate entrance separate from listening or stepping back',()=>{
  const g=dock()
  g.action('next');g.action('next')
  g.advance(31);g.action('next');g.advance(28)
  g.rotate(.9);g.action('next')
  assert.equal(g.s.mode,'turn')
  g.rotate(.1)
  for(let i=0;i<180&&g.s.mode!=='wide';i++)g.advance(1)
  assert.equal(g.s.mode,'wide')
  assert.equal(checkDeparture(g.s),false)
  g.rotate(1);g.action('next')
  assert.equal(checkDeparture(g.s),false)
  g.advance(43)
  assert.equal(checkDeparture(g.s),true)
  const panel=menu('leave',g,'touch',true,false)
  assert.match(panel,/Keep listening/)
  assert.match(panel,/Play the ending/)
  assert.match(panel,/See the years/)
  g.action('back')
  assert.equal(checkDeparture(g.s),false)
  assert.equal(g.s.mode,'turn')
})
