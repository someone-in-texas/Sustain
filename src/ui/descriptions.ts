import { contacts, keysOnTape, patternSize, tapping, writingNotes } from '../game/tape'
import {describe, type District} from '../art/trail/route'
import {spanAt} from '../art/trail/compose'
import {baysFor, type Beach} from '../art/trail/bays'
import {STAGE} from '../game/map'
import {viewerPhase} from '../game/eyepiece'
import {inFocus, LEAVING, placeAt, witnessedStone, world, type State} from '../game/state'
import {voiceName} from '../game/story'
import {nearby} from '../game/glance'
import {flapTime,pickUp,setDown,sharing,tabTime} from '../game/drink'

// Read on an explicit pause. Keep this out of the live dialogue region.
// Describe only what the player can see from the current position.
const scenery: Record<District,string> = {
  fir: 'The path goes under the firs.', birch: 'Pale trunks line the path.',
  willow: 'Broad branches over the path.', glade: 'A clearing in the trees.',
  flowers: 'Wildflowers beside the path.', water: 'Open water beyond the path.',
  cliff: 'Rocks beside a narrow stretch of path.', talus: 'Loose rock on the slope.',
  trestle: 'A wooden crossing over a creek.', porch: 'A porch faces the path.',
  reed: 'A fringe of reeds.', dock: 'Planks over the water.',
  tank: 'A water tank by the tracks.', bicycle: 'A bicycle by the path.',
  camp: 'A campsite on the ridge.', windsock: 'A windsock above the ridge.',
  lookout: 'A lookout stands over the valley.', canoe: 'A canoe at the shore.',
  angler: 'Someone fishing from the bank.', hives: 'A row of beehives.',
  orchard: 'Fruit trees beside the path.',
}
const shore: Record<Beach,string> = {
  boathouse:'A boathouse by the water.', sails:'Boats lie at anchor.',
  islets:'Small islands offshore.', village:'Houses along the water.',
  quiet:'The trees give way to open water.', viaduct:'A steel arch spans the inlet.',
  steamer:'A paddle wheel on the side of a boat.'
}

const player=[
  'The girl in the red jacket carries a stuffed rabbit.',
  'The young woman wears her hair up.',
  'A child in a blue cap keeps the woman company.',
  'The woman wears her white hair tied back.'
]

function platform(s:State,x:number) {
  const phone=(s.t-s.phoneAt)/3.8
  if(phone>=.36 && phone<.66)return 'The curly cord stretches up to her ear.'
  if(phone>=.15 && phone<.85)return phone<.36?'She lifts the receiver.':'She hangs up.'
  if(Math.abs(x-76)>161)return ''
  const t=s.t-s.sodaAt
  if(sharing(s)){
    if(t<pickUp)return 'The child bends down to the slot.'
    if(t<tabTime-.12)return 'The child lifts the can.'
    if(t<tabTime+.14)return 'The child pulls the tab.'
    if(t<2.96)return 'The child raises the open can.'
    if(t<3.83)return 'The child tips the can up for a sip.'
    if(t<setDown)return 'The child lowers the can.'
  }
  if(s.age===2 && s.peachOnShelf)return 'An open can of peach soda stands on the ledge.'
  if(t>.12 && t<flapTime-.1){
    if(s.age===0 && t>.34)return 'Two cans side by side in the slot.'
    return 'A can in the slot.'
  }
  return ''
}

function outdoors(s:State,x:number){
  const place=placeAt(x,null)
  if(place==='station'){
    const action=platform(s,x)
    if(action)return 'Station platform. '+action
    const tree=[
      'A sapling hardly taller than the bench.',
      'The tree and the woman stand about eye to eye.',
      'A branch hangs over the bench.',
      'The bench is deep in the shade of the tree.'
    ][s.age]
    return 'Station platform. '+player[s.age]+' '+tree
  }
  if(place==='motel')return 'Mountain motel. A red sign hangs beside the lit windows.'
  if(place==='lake')return 'A dock with lamps. Across the lake, a row of windows follows the waterline.'
  if(place==='ridge')return 'The track winds below the ridge. A porch light shines across the river. The observatory dome is up the hill.'
  const town=x<STAGE.station.min?'To the right, the path leads back to town.':
    x>=STAGE.ridge.max?'To the left, the path leads back to town.':''
  const start=spanAt(x).start
  const strip=describe(s.seed,s.age,start)
  const bay=s.age===2&&!strip.gap&&baysFor(s.seed,start).find(b=>Math.abs(start+128-b.landing)<242)
  const animal=nearby(s.seed,s.age,x,-1)??nearby(s.seed,s.age,x,1)
  const detail=animal?{
    cat:'A cat with white paws and a red collar sits by the porch.',
    rabbit:'A brown rabbit by the path.', owl:'An owl on a post.', jay:'A jay on a post.',
    kingfisher:'A kingfisher on a post.',deer:'A spotted deer.',elk:'An elk with branching antlers.',trout:''
  }[animal.kind]:''
  return [bay?shore[bay.kind]:scenery[strip.kind],detail,town].filter(Boolean).join(' ')
}

function panorama(s:State,x:number){
  if(s.mode==='turn'){
    if(!s.movedStar)return 'One star pulls away from the others above the ridge.'
    if(Math.abs(x)>760)return 'A path of light goes on past the end of the platform. '+(x>0?'The station is to the left.':'The station is to the right.')
    if(Math.abs(x)>138)return 'The line of lamps runs off the edge of the picture. Light ripples under the tracks.'
    if(s.angle<.09)return 'The last lamp shines on the closed piano.'
    if(s.angle<.27)return 'A girl at the keys comes into view beside the empty bench.'
    if(s.angle<.52)return 'Sunset shows through the dark. The girl and the woman with white hair sit under separate lamps.'
    if(s.selected>=0){
      const mark=s.history.traces[s.selected]
      if(mark?.house)return 'The lit kitchen window across the water, now over the station roof. A clothesline catches the light.'
      if(mark?.kind==='collar')return 'Above the piano the cat reaches out a white paw to the stuffed rabbit.'
      if(mark)return [
        'The little girl’s hand lights up.',
        'Light gathers at the young woman’s hand.',
        'The woman who brought a child to the dock lights up.',
        'Light gathers on the fingers of the pianist with white hair.'
      ][mark.age]+' A line runs up over the roof.'
    }
    return 'Under the lamps, the same face at four ages. A gold thread passes through all four hands. The last seat is empty.'
  }
  const who=voiceName(s,s.voice)
  if(s.scale<.11&&Math.abs(x)<400){
    const witness=s.history.whistle?' The observer stands by the telescope.':''
    const child=witnessedStone(s)?' The child from the dock is here too.':''
    return 'The platform seen from farther back.'+witness+child+' Listening to '+who.toLowerCase()+'.'
  }
  const view=s.scale<.23?'A line of lights curves down into the valley.':
    s.scale<.51?'The blue edge of the Earth catches the sun.':
    s.scale<.82?'The spiral fills the sky. The lines of light cross its arms.':
    'Fine lines of different colors bend toward one bright point. Beneath them, a path across the reflections.'
  return view+' Listening to '+who.toLowerCase()+'.'
}

export function describePicture(s:State,resonance=0,playing=false,look=0) {
  const x=world(s.pos)
  switch(s.mode){
    case 'piano':
      if(s.age===0){
        if(!s.tape)return 'At a mountain station a girl in red sits at an upright piano. There’s a cassette recorder on top. A rabbit leans against her backpack.'
        if(playing)return 'The green light is on. The tape is playing.'
        if(tapping(s))return (contacts(s).length===patternSize(s)?'The recorder stops. ':'A red light on the recorder. ')+contacts(s).length+' of '+patternSize(s)+' knocks on the wood.'
        const n=keysOnTape(s)
        return (writingNotes(s)?'The red light is on. ':'The recorder has stopped. ')+
          'Eight piano keys are within reach.'+(n?' '+n+(n===1?' note':' notes')+(s.retaking?' in this take.':' on the tape.'):'')
      }
      return player[s.age]+' She sits at the upright.'
    case 'scope':
      if(s.arc>.06)return 'Curved streaks of starlight surround a spiral in the eyepiece.'
      return inFocus(s)?'A spiral of stars with a bright center.':'A blurry patch of light in the eyepiece. A brass wheel beside her hand.'
    case 'duet':
      if(s.age===2&&s.history.exchange==='watched')return 'On the dock the child holds out a stone.'
      if(s.age===2&&s.returned>0)return 'Two people on the dock, looking out at the water.'
      return 'Wooden planks above the water. A small spiral hangs above the mountains.'
    case 'echo':return 'The woman with white hair lifts her hand to the side of the piano.'
    case 'coda':return 'Her fingers settle on the low keys.'
    case 'exit':
      if(s.modeT<LEAVING.walk)return 'She shuts the lid over the keys and picks up her bag.'
      if(s.modeT<LEAVING.gone)return 'Bag in hand, she walks away from the piano.'
      if(s.modeT<LEAVING.rail||s.modeT>LEAVING.after)return 'An empty platform. Light from the lamp falls on the piano lid.'
      return 'A train passes in front of the empty platform.'
    case 'turn':case 'wide':return panorama(s,x)
    case 'foot':return 'Back in 1997. The girl looks up. Her shoes hang well above the brass pedal.'
    case 'chord':return 'The pedal goes down. The girl plays.'
    case 'credits':return 'Sustain. The tape has stopped.'
  }
  if(viewerPhase(look)>=.28){
    const house=[
      'A red roof. Two little red socks hang beside a sheet.',
      'A birdhouse in the tree, a shirt on the line.',
      'A plank swing hangs from the tree by the front door.',
      'A new metal roof. Two little red socks on the line.'
    ][s.age]
    return 'Through the viewer, a house on the far bank. '+house+
      (resonance>.39?' The kitchen light makes a gold path on the water.':'')
  }
  if(s.lockAt>=0&&!s.inside&&s.t-s.lockAt<.98)return 'Outside the motel. She works the key back and forth in the lock.'
  if(s.inside==='motel'){
    if(resonance>.39)return 'A little rainbow from the ice bucket falls on the wallpaper above the bed. The door is on the left.'
    return 'In the motel room, a small TV faces the bed. '+(s.shadeOff?'The lamp is off.':'The lamp lights the quilt.')+' The door is on the left.'
  }
  if(s.inside==='observatory')return 'Inside the dome. A brass wheel on the telescope, field notes on the desk. The door is on the left.'
  return outdoors(s,x)
}
