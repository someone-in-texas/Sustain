import type { Age, Place, Pose } from '../art/types'
import type { Cue } from './sound'
export type Footprint = { at:number; ground:NonNullable<Cue['ground']> }
export type Mark = 'walk' | 'rest' | 'knock' | 'play' | 'bounce' | 'look' | 'hold' | 'listen' | 'cast' | 'reply' | 'offer' | 'turn' | 'leave' | 'focus' | 'door' | 'tape' | 'bench' | 'pull' | 'ice' | 'collar'
export interface Trace {
  age: Age
  place: Place
  kind: Mark
  t: number               // absolute elapsed playtime from the start
  duration: number        // seconds, long stationary or walking sections stay truthful
  x: number               // world position, interior is local
  endX: number
  face: 1 | -1
  pose: Pose
  key?: number
  house?: boolean         // saw the house across the river through the glass
  contact?: number        // offset to the mattress, only when climbing onto the bed
  steps?: Footprint[]     // first pair, then the first change in the ground
}
export interface History {
  traces: Trace[]
  elapsed: number[]        // seconds spent per movement
  distances: number[]      // pixels walked per movement
  knocks: number[]         // seconds between contacts. Older tapes have two gaps
  keys: number[]           // pitches on the child's tape
  kept?: number            // an explicitly stopped take, even if the player keeps playing
  lake: number             // stationary seconds at water, 0 if none
  bounces: number
  casts: number
  exchange: 'none' | 'watched' | 'joined' | 'both'
  whistle: boolean
}
export interface Beyond {
  history: History
  angle: number            // 0..1 continuous turn
  scale: number            // 0..1 from years at station to deep structure
  distance: number         // signed endless pixel position since last centered
  travel: number           // signed current speed
  voice: number            // selected 0..3 age, 4 observer, 5 companion
  selected?: Trace         // chosen event at any time
  camera?: {
    age:number
    amount:number
    opacity?:number
    previous?:{mark:Trace;inspect:number;opacity:number}
  }
  selectionLight?: number  // rise of light and return to the full platform
  inspect: number          // seconds elapsed since selection
  mode: 'turn' | 'wide'
}
