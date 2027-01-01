import { pushTime, reachTime } from './drink'
import type { Age } from '../art/types'
import { canShorten, completed, currentTarget, inFocus, world, witnessedStone } from './state'
import type { State, Target } from './state'
import { ANCHORS as A } from './map'
import { tapping, patternSize, keysOnTape, notesLeft, canFinish } from './tape'

export type Device = 'keyboard'|'touch'|'pad'|'mouse'

export const pitches=['F♯','G','A','B','D','E','F♯','A'] as const
export const nextLine = [
  'Take the train', 'Head home for supper', 'Walk home together', 'Leave the platform',
]
export function nextLabel(s:State) {
  if (s.mode==='turn') return s.opened ? (s.history.whistle?'Follow the whistle':'Widen the view') : 'Turn toward the star'
  if (s.mode==='wide') return s.reached ? 'Go to the ending' : 'Zoom out'
  if (s.mode==='coda') return 'Go to the last chord'
  if (s.mode==='echo') return 'Shorten the gaps'
  if (completed(s)) return nextLine[s.age]
  if (s.age===0&&!tapping(s))return notesLeft(s)+' at the piano'
  return ['Go to the piano','Go to the telescope','Meet at the dock','Sit at the piano'][s.age]
}

export const quotes = {
  lock: ['“It won’t turn.”','“Still sticks.”','“Here, let me.”',''],
  phone: ['“I know our number.”','“It used to give you the dime back.”','“You had to stay right here the whole time?”','“Hello?”'],
  soda: ['“It gave me two.”','“Peach, please.”','“You can have the first sip.”','“They brought back peach.”'],
  tree: ['“Mom says that stick’s a tree.”','“We’re about the same height.”','“That branch used to catch my hair.”','“This used to be the sunny bench.”'],
  bed: ['“One more.”','“I paid for the room.”','“Try this end.”','“Oh, this one’s better.”'],
  ridge: ['“What if a sock falls in?”','“Is that a birdhouse?”','“Can you see the swing?”','“Look at those little red socks.”'],
  wait: ['“How late?”    “Go on. I’ll get you.”','“I said I’d bring a picture of the sky.”','“The dock’s past the motel.”','“I wonder who tunes that thing now.”'],
  start: ['', '“I booked the big telescope till supper.”','“I can show you a whole galaxy from the dock.”','“Did they ever get that A in tune?”'],
} as const

export function voiceName(s:State,i:number) {
  return ['High piano','Harp','Cello','Low piano','Whistle',witnessedStone(s)==='offer'?'Stone in hand':'Skipping stone'][i]
}

export function backLabel(s:State) {
  switch(s.mode){
    case 'scope':return 'Step back'
    case 'walk':return s.onBench?'Stand up':s.inside?'Go out':''
    case 'piano':return s.retaking?'Check take':'Stand up'
    case 'duet':return 'Step away'
    case 'wide':return 'See the years'
    case 'turn':return s.selected>=0?'Full view':s.reached&&world(s.pos)!==0?'Center view':''
    default:return ''
  }
}
export function intent(s:State): string {
  switch(s.mode) {
    case 'piano':
      if(s.age===0 && !s.tape) return 'Start the tape'
      if(s.retaking==='knock'&&s.draft.length===5)return 'Check take'
      if(tapping(s))return 'Knock on the wood'
      return 'Next note'
    case 'scope': return 'Turn the wheel'
    case 'duet': return 'Skip a stone'
    case 'turn': return !s.reached||s.angle<.5 ? 'Turn the sky' : s.selected<0?'Replay a moment':'Next moment'
    case 'wide':return 'Next voice'
    case 'foot':return 'Sustain'
    case 'credits':return 'Visit again'
    case 'walk': return targetLabel(currentTarget(s),s.age,s)
    default:return ''
  }
}
export function targetLabel(id:Target|undefined,age:Age,s:State) {
  switch(id) {
    case 'phone': return 'Pick up the phone'
    case 'soda': return s.sharingDrink||s.t-s.sodaAt+pushTime<reachTime?'':'Try the machine'
    case 'tree':return age===0?'Look at the sapling':'Look up'
    case 'bench':return s.onBench?'Stand up':'Sit on the bench'
    case 'piano':return 'Sit at the piano'
    case 'dock':return age===2 && !s.met ? 'Point out the galaxy':'Skip a stone'
    case 'motel':return !s.keyLoose?'Try the room key':s.lockAt<0?'Open the door':age<2?'Jiggle the key':'Lift the key'
    case 'door':return 'Go outside'
    case 'lamp':return s.shadeOff?'Turn on the lamp':'Pull the chain'
    case 'ice':return 'Tap the ice bucket'
    case 'bed':return 'Bounce on the bed'
    case 'tv':return 'Change channels'
    case 'overlook':return 'Look down the valley'
    case 'observatory':return 'Go inside'
    case 'lens':return age===2?'Give them a turn':'Look through the telescope'
    case 'notes':return 'Unfold the map'
    case 'observer':return 'Whistle back'
    default:return ''
  }
}
export function hint(s:State,toggle=false,device:Device='keyboard'):string {
  const click=device==='mouse'
  const pedal=click?'Click Sustain':toggle?'Tap Sustain':'Hold Sustain'
  const x=world(s.pos)
  switch(s.mode){
    case 'piano':
      if(s.age===0 && !s.tape) return 'Start the tape on the piano. It keeps your knocks and the notes you play.'
      if(s.retaking)return s.retaking==='play'?(notesLeft(s)?notesLeft(s)+' to keep this take.':'Use “Check take” to listen. You can still keep your old tune.'):
        s.draft.length===5?'Use “Check take” to hear all five before you choose.':
        'Try five taps. The first rhythm stays on the tape until you choose a new one.'
      if(tapping(s))return 'Knock '+(patternSize(s)===5?'five':'three')+' times on the wood. Take your time between taps.'
      if(canFinish(s))return 'Stop recording to keep these notes, or keep playing. '+pedal+' to let a note ring.'
      if(device==='pad')return (s.age===0&&notesLeft(s)?notesLeft(s)+' before the train. ':'')+
        'Use the D-pad to choose a note. A plays it. Hold B to stand up, then use the stick to walk.'
      if(s.age===0&&notesLeft(s))return notesLeft(s)+' before the train. '+(s.noteCount?pedal+' to let a note ring.':'Try any key or use Next note.')
      if(s.age===0&&keysOnTape(s))return pedal+' to let a note ring. My tape lets you listen back or try again.'
      if(s.noteCount)return 'Next note follows the tune. '+pedal+' to let it ring.'
      return 'Play any key, or use Next note to follow the tune.'
    case 'scope':
      if(inFocus(s))return pedal+' and turn the wheel a little farther. Watch the stars.'
      if(s.focused&&device==='pad')return 'Press A to turn the wheel back toward the spiral.'
      return 'Turn the brass wheel until the spiral clears. You can also use Focus for me.'
    case 'duet':return s.age===2 && s.history.exchange==='none' ? 'Wait for a stone, or skip one yourself.' : pedal+' as you skip a stone. Watch the ripples.'
    case 'echo':return canShorten(s) ? 'She waits as long as you did between taps.' : 'Those are your taps.'
    case 'coda':return 'She’s playing the low keys. You can play when she finishes.'
    case 'exit':return 'Watch the sky above the valley.'
    case 'turn':
      if(!s.movedStar){
        const wheel='That star moves like the brass wheel. '
        return wheel+(device==='keyboard'?'Tap the right arrow.':device==='pad'?'Nudge the stick to the right.':'Drag the star or tap it once.')
      }
      if(!s.opened||s.angle<.5)return device==='keyboard'?'Hold the right arrow to turn farther.':
        device==='pad'?'Hold the stick to the right to turn farther.':'Drag to the right to turn farther.'
      if(device==='keyboard')return 'Use [ and ] to move between moments. E plays the next one.'
      if(device==='pad')return 'Use the D-pad left or right to move between moments. A plays the next one.'
      return 'Slide to a moment, or '+(click?'click':'tap')+' a hand to listen.'
    case 'wide':
      if(device==='keyboard')return 'Use [ and ] to revisit a moment. The arrows zoom. E changes the voice.'
      if(device==='pad')return 'Use the D-pad left or right to revisit a moment. The stick zooms. A changes the voice.'
      return 'Slide to a moment or drag the sky to zoom. '+(click?'Click':'Tap')+' a line to hear it.'
    case 'foot':return 'Press Sustain.'
    case 'chord':case 'credits':return ''
  }
  if(s.inside==='motel')return s.bounceCount||currentTarget(s)==='ice'
    ? pedal+' and tap the ice bucket. Watch the wallpaper.'
    : 'Try the springs. The door is on the left.'
  if(s.inside==='observatory')return 'The brass wheel is on the telescope.'
  if(currentTarget(s)==='overlook')return 'Look down the valley. '+pedal+' to keep the viewer open.'
  if(s.onBench && completed(s))return 'You can stay here. Open the cassette when you’re ready to leave.'
  if(completed(s))return 'To leave, sit on the bench or open the cassette.'
  if(s.age===0 || s.age===3) return x>A.piano+66 ? 'The piano is to the left. The cassette can take you straight there.' : 'Try the piano under the lamp.'
  if(s.age===1)return x>A.observatory+90 ? 'The dome is back to the left.' : 'The dome is up the hill, past the lake. You can take the cassette shortcut.'
  return x>A.dock+140?'The dock is back to the left.':'Meet at the dock. It’s past the motel.'
}
