import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RecallClock} from '../src/audio/recall'
import {Game} from '../src/game/game'
import {fresh} from '../src/game/state'
import {keyTimes, rhythm} from '../src/game/timeline'
import {listenTo} from '../src/game/tape'
import type {Cue, SoundPhase} from '../src/game/sound'

const near=(actual:number, expected:number)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected)
const base=86400

test('the device keeps all four spaces across an echo, a short selection and a long bench preview',()=>{
  for(const phase of ['reprise','turn','piano'] as const) {
    const shift=new RecallClock()
    const preview=phase==='piano'
    const raw=[.083,.591,phase==='reprise'?7200:9.627,.047]
    const beats=rhythm(raw,phase==='turn'?5:Infinity)
    for(const [i,beat] of beats.entries()) {
      // The first touch in the hall is immediate. The animation and
      // device can differ by tens of milliseconds on subsequent frames.
      const lead=i===0 && phase==='turn'?0:.087
      const now=4+beat-lead+[0,.019,-.013,.031,-.025][i]
      const s={phase,t:base+beat-lead,preview,previewUntil:preview?base+12:undefined}
      shift.update(s,now)
      const cue:Cue={type:'knock',t:base+beat,knockIndex:i,knockTotal:beats.length,preview}
      near(shift.time(cue,s,now,now+.064),4+beat)
      assert.equal(shift.knocking,i<4)
    }
  }
})

test('legacy playback, a saved mid-echo and a partial retake use only the contacts still to come',()=>{
  for(const legacy of [false,true])for(const start of [0,1,2]) {
    const shift=new RecallClock()
    for(const [i,beat] of [0,.261,1.253].entries()) {
      if(i<start)continue
      const s={phase:'reprise' as const,t:base+beat-.089}
      const now=3+beat-.089+(i>start?.021:0)
      shift.update(s,now)
      const at=shift.time({t:base+beat,type:'knock',...(!legacy || start?{knockIndex:i,knockTotal:3}:{})},s,now,now)
      near(at,3+beat)
      assert.equal(shift.knocking,i<2)
    }
  }
  const shift=new RecallClock()
  const s={phase:'piano' as const,t:0,preview:true}
  shift.update(s,10)
  near(shift.time({type:'knock',preview:true,t:.08,knockIndex:0,knockTotal:1},s,10,10),10.08)
  assert.equal(shift.knocking,false)
})

test('an immediate knock or key takes over from playback on the next device block',()=>{
  const shift=new RecallClock()
  const s={phase:'piano' as const,t:1,preview:true,previewUntil:6.04}
  shift.update(s,10)
  near(shift.time({type:'knock',preview:true,t:1.08,knockIndex:0,knockTotal:5},s,10,10),10.08)
  const next={...s,t:1.11,previewUntil:9.35}
  shift.update(next,10.14)
  assert.equal(shift.knocking,false)
  near(shift.time({type:'note',preview:true,t:1.18,key:3,firstNote:true},next,10.14,10.14),10.21)
  const live={phase:'piano' as const,t:1.15,preview:false}
  shift.update(live,10.17)
  for(const type of ['note','knock'] as const) {
    near(shift.time({type,t:1.15},live,10.17,10.17),10.17)
  }
})

test('a second selection immediately replaces an incomplete rhythm or tune',()=>{
  const clock=new RecallClock()
  const s={phase:'turn' as const,t:base}
  const knock:Cue={type:'knock',t:base,knockIndex:0,knockTotal:5}
  const note:Cue={type:'note',t:base,key:1,firstNote:true}
  for(const [i,c] of [knock,knock,note,note,knock].entries()) {
    const now=10+i*.15
    const t=base+i*.19
    clock.update({...s,t},now)
    near(clock.time({...c,t},{...s,t},now,now+.019),now)
    near(clock.time({...c,t:t+.085,knockIndex:1,firstNote:false},{...s,t},now,now),now+.085)
  }
})

test('each visit to a selected moment owns its pending contacts, including a repeat of the same moment',()=>{
  const g=new Game(fresh(1997))
  const clock=new RecallClock()
  g.key()
  g.advance(1.2)
  for(const dt of [.236,.695,.255,.298,.6]){g.key();g.advance(dt)}
  g.key(2)
  g.drain()
  g.s.mode='turn'
  g.s.reached=true
  g.s.part=4
  g.s.age=3
  const rhythm=g.s.history.traces.find(q=>q.kind==='knock')!
  const piano=g.s.history.traces.find(q=>q.kind==='play')!
  assert.equal(g.sound.memory,undefined)
  g.follow(rhythm)
  const first=g.sound
  assert.notEqual(first.memory,undefined)
  clock.update(first,10)
  clock.time(g.drain()[0],first,10,10)
  assert.equal(clock.knocking,true)
  g.advance(.18)
  const next=g.drain().find(q=>q.knockIndex===1)!
  assert.ok(next.t>g.s.t)
  clock.update(g.sound,10.18)
  assert.equal(g.sound.memory,first.memory)
  assert.equal(clock.knocking,true)
  g.follow(rhythm)
  const repeat=g.sound
  assert.notEqual(repeat.memory,first.memory)
  clock.update(repeat,10.18)
  assert.equal(clock.knocking,false)
  clock.time(g.drain()[0],repeat,10.18,10.18)
  g.advance(1.414)
  assert.ok(g.drain().some(q=>q.knockIndex===4 && q.t>g.s.t))
  g.follow(piano)
  assert.notEqual(g.sound.memory,repeat.memory)
  clock.update(g.sound,11.594)
  assert.equal(clock.knocking,false)
  g.action('back')
  assert.equal(g.sound.memory,undefined)
  g.advance(.25)
  assert.equal(g.drain().filter(q=>q.knockIndex!==undefined).length,0)
})

test('the whole re-recorded phrase survives fast repetitions on the tape and in the hall',()=>{
  const g=new Game(fresh(1997))
  g.key()
  g.advance(1.2)
  for(const dt of [.243,.534,.184,.349,.6]) {g.key();g.advance(dt)}
  g.key(6)
  g.retake('play')
  for(let i=0;i<24;i++) {
    g.key(i%3?2:4)
    g.advance(i===8?2.72:.086+i%4*.033)
  }
  g.keepTake()
  g.drain()
  const notes=listenTo(g.s,'play')
  assert.equal(notes.length,24)
  const mark=g.s.history.traces.find(q=>q.kind==='play')!
  assert.deepEqual(keyTimes(g.s.history,mark),notes)
  const check=(phase:SoundPhase,cues:Cue[])=>{
    const shift=new RecallClock()
    assert.equal(cues.length,notes.length)
    for(const [i,c] of cues.entries()) {
      assert.equal(c.type,'note')
      assert.equal(c.key,notes[i].key)
      assert.equal(c.firstNote,i===0)
      const t=notes[i].at
      const s={phase,t:c.t-.091,preview:!!c.preview}
      const now=7+t-.091+Math.sin(i)*.017
      shift.update(s,now)
      near(shift.time(c,s,now,now),7+t)
    }
  }
  g.playTape('play')
  g.advance(notes.at(-1)!.at+.31)
  check('piano',g.drain().filter(q=>q.preview))
  g.stopPreview()
  g.s.mode='turn'
  g.s.reached=true
  g.s.part=4
  g.s.age=3
  g.follow(mark)
  g.advance(notes.at(-1)!.at+.31)
  check('turn',g.drain().filter(q=>q.type==='note'))
})
