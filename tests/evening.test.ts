import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {themes,codaDuration} from '../src/audio/score'
import {keyLevels,lowNotes} from '../src/ui/evening'

test('the silent keyboard has a separate reflection at each of her 44 real attacks',()=>{
  const notes=themes[3].notes
  assert.equal(notes.length,44)
  assert.deepEqual([...new Set(notes.map(n=>n.pitch))],lowNotes)
  assert.equal(lowNotes.length,keyLevels(0).length)
  for(const note of notes){
    assert(note.pitch>=36&&note.pitch<72)
    const i=lowNotes.indexOf(note.pitch)
    const before=keyLevels(note.at-.0001)[i]
    const now=keyLevels(note.at)[i]
    assert(now-before>.26,'restrike '+note.pitch+' at '+note.at)
    assert(now>.8)
  }
  for(const t of [0,.15,codaDuration,codaDuration+60])assert(keyLevels(t).every(q=>q===0))
})
