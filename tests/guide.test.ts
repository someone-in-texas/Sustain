import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game/game'
import {menu,controlGuide} from '../src/ui/menu'

test('the piano names the D-pad, the play button and the separate step before walking',()=>{
  const g=new Game()
  g.action('act');g.action('assist');g.advance(3)
  assert.match(g.helpText('pad'),/D-pad.*A plays.*B to stand up.*stick to walk/)
  assert.match(controlGuide('pad',g),/D-pad ← →.*Choose a note.*Hold B for 2 seconds<\/dt><dd>Stand up/)
  assert.doesNotMatch(g.helpText('keyboard'),/D-pad/)
})

test('help on the unopened tape offers the two actual ways to begin',()=>{
  const g=new Game()
  for(const device of ['mouse','keyboard','pad','touch'] as const){
    const guide=menu('controls',g,device,true,false,false,false)
    assert.doesNotMatch(guide,/Sustain|Cassette|Hint|Turn the sky/)
    assert.match(guide,/recorder|start the tape/)
    assert.match(guide,/platform|stand up/i)
    assert.match(menu('controls',g,device,true,false,false,true),/pick up where you left off/)
  }
})
test('hints retire with the action or change of gesture, never with a line of dialogue',()=>{
  const g=new Game()
  g.showHint();g.action('act');g.refreshHint()
  assert.equal(g.s.notice.text,'')
  g.showHint()
  for(let i=0;i<5;i++){
    assert.match(g.s.notice.text,/five times/)
    g.advance(.65);g.action('act');g.refreshHint()
  }
  assert.equal(g.s.notice.text,'')
  g.showHint();g.key(2);g.refreshHint()
  assert.equal(g.s.notice.text,'')
  g.showHint();assert.match(g.s.notice.text,/Hold/)
  g.settings.toggle=true;g.refreshHint();assert.equal(g.s.notice.text,'')
  g.showHint();assert.match(g.s.notice.text,/Tap Sustain/)
  g.refreshHint('mouse');assert.equal(g.s.notice.text,'')
  g.showHint('mouse');assert.match(g.s.notice.text,/Click Sustain/)
  for(let i=0;i<7;i++)g.key(i)
  g.advance(9)
  g.action('next')
  const line=g.s.notice.text
  assert.match(line,/telescope/)
  g.refreshHint()
  assert.equal(g.s.notice.text,line)
  g.action('next')
  g.showHint()
  assert.match(g.s.notice.text,/brass wheel/)
  g.action('assist');g.refreshHint()
  assert.equal(g.s.notice.text,'')
})
test('assistance has a keyboard shortcut and a direct controller route in both scenes',()=>{
  const g=new Game()
  g.action('act')
  for(const activity of ['Tap for me','Focus for me']){
    assert.ok(controlGuide('keyboard',g).includes('F</dt><dd>'+activity))
    assert.ok(controlGuide('pad',g).includes('X then A</dt><dd>'+activity))
    assert.match(menu('cassette',g,'pad',true,false),/data-cmd="assist"/)
    g.action('assist')
    g.advance(2.74)
    assert.ok(!controlGuide('keyboard',g).includes(activity))
    if(g.s.mode==='piano'){
      for(let i=0;i<8;i++)g.key(1)
      g.action('next');g.action('next')
    }
  }
})

test('controller assistance on an optional look through the lens cannot choose another summer',()=>{
  const g=new Game()
  g.action('act');g.action('assist');g.advance(2.74);
  for(let i=0;i<8;i++)g.key(2)
  g.action('back')
  g.visit('dome');g.action('act');g.action('act');g.advance(4)
  assert.equal(g.s.mode,'scope')
  const first=()=>menu('cassette',g,'pad',true,false).match(/data-cmd="([^"]+)"/)?.[1]
  assert.equal(first(),'assist')
  g.action('assist')
  assert.equal(g.s.age,0)
  assert.equal(g.s.focused,true)
  assert.equal(first(),'next')
  // If they overshoot, the cassette still leads on. Don't tell them
  // to use it to clear the view a second time.
  g.rotate(-.56)
  assert.equal(first(),'next')
  assert.doesNotMatch(controlGuide('pad',g),/X then A/)
  assert.match(g.helpText('pad'),/Press A/)
  assert.match(controlGuide('keyboard',g),/F<\/dt><dd>Focus for me/)
  for(let i=0;i<4;i++)g.action('act')
  assert.equal(g.s.age,0)
  assert.match(g.helpText('pad'),/Watch the stars/)
})
