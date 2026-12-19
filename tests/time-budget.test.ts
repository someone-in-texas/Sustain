import {test} from 'node:test'
import assert from 'node:assert/strict'
import {emptyHistory} from '../src/game/timeline'
import type {Moment} from '../src/view/time/model'
import {Cadence} from '../src/view/time/cadence'

function theatre(){
  let now=0
  const cadence=new Cadence(()=>now)
  let s:Moment={age:3,seed:900,t:330,night:1,glow:1,wind:.25,sustain:0,reduced:false,history:emptyHistory(),
    angle:1,scale:.1,distance:0,travel:0,mode:'wide',inspect:0,voice:0}
  return {
    reset:()=>cadence.reset(),
    frame:(ms:number,changes?:Partial<Moment>)=>{
      s={...s,t:s.t+.023,inspect:s.inspect+.023,...changes}
      const update=cadence.begin(s)
      now+=ms
      cadence.end(update==='both')
      return update
    }
  }
}

test('keep both layers at native speed, alternate only after sustained pressure and restore full detail',()=>{
  const {frame}=theatre()
  for(let i=0;i<50;i++)assert.equal(frame(i===4?25:12),'both')
  assert.equal(frame(20),'both')
  assert.equal(frame(23),'both')
  for(let i=0;i<44;i++)assert.equal(frame(13),i%2?'room':'sky')
  for(let i=0;i<80;i++)assert.equal(frame(15),'both')
})

test('a new voice, fresh view or sudden movement cannot inherit a previous stamp',()=>{
  for(const change of [{voice:2},{inspect:0},{angle:.8},{distance:-120},{scale:.16},
    {t:0},{t:1900},{reduced:true},{sustain:.47},{history:emptyHistory()},{glow:.22}]) {
    const {frame,reset}=theatre()
    frame(28);frame(26)
    assert.equal(frame(11),'sky')
    assert.equal(frame(26,change),'both')
    reset()
    assert.equal(frame(13),'both')
  }
})

test('the vanishing platform keeps moving in perspective and a new voice redraws it',()=>{
  const {frame}=theatre()
  assert.equal(frame(36,{scale:.181}),'both')
  assert.equal(frame(31),'both')
  for(let i=0;i<71;i++)assert.equal(frame(10,{distance:i}),'far')
  assert.equal(frame(13,{scale:.221}),'far')
  assert.equal(frame(35,{voice:4}),'both')
  assert.equal(frame(13,{scale:.175}),'far')
  assert.equal(frame(25,{scale:.04}),'both')
  assert.equal(frame(10),'sky')
  assert.equal(frame(12),'room')
})
