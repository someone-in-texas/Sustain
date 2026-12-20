import type { Age, Place } from '../art/types'

export type Part = Age | 4 | 5
export type SoundPhase = 'walk' | 'piano' | 'focus' | 'duet' | 'reprise' | 'coda' | 'empty' | 'turn' | 'wide' | 'return' | 'credits'
export type SoundCue = 'knock' | 'note' | 'pedal' | 'release' | 'step' | 'bench' | 'tape' | 'stop' | 'whistle' | 'cast' | 'reply' | 'bounce' | 'door' | 'key' | 'lamp' | 'pull' | 'ice' | 'wheel' | 'clear' | 'train' | 'close' | 'chord' | 'coda' | 'phone' | 'soda' | 'tab' | 'sip' | 'tray' | 'wind' | 'bell' | 'creek' | 'radio' | 'bird' | 'cricket' | 'page' | 'collar' | 'offer' | 'trace' | 'hum'
export interface Cue {
  type: SoundCue
  t: number                // game seconds, never includes pauses
  knockIndex?: number      // zero-based position in this performance
  knockTotal?: number      // five on a fresh tape, three on older tapes
  preview?: boolean        // replaying the cassette on the bench
  firstNote?: boolean      // first planned note of a recalled phrase
  key?: number             // 0..7
  strength?: number        // 0..1
  pan?: number             // -1..1
  recalled?: boolean       // the sound of a walk chosen from the cassette
  ground?: 'wood'|'gravel'|'grass'|'stone'|'carpet'
}
export interface SoundState {
  t: number
  age: Age
  part: Part
  phase: SoundPhase
  takingKnocks?: boolean
  preview?: boolean        // bench playback can be interrupted by a live key
  previewUntil?: number    // a second play can replace it without an idle frame
  waitingForStar?: boolean
  sequenceT?: number       // seconds into the memories or the automatic pullback
  memory?: number          // each replay, even of the same moment, is a new performance
  place: Place
  lookT?: number           // seconds at the overlook viewer
  roomT?: number
  codaT?: number
  seed: number
  sustain: boolean
  walking: boolean
  wind: number
  focus: number           // 0..1 lens clarity
  angle: number           // 0..1
  scale: number           // 0..1
  voice: number           // 0..3 age, 4 observer, 5 skipper
  observer?: boolean
  stone?: 'offer'|'reply'
  music: number           // 0..1
  effects: number         // 0..1
  mute: boolean
  underMenu?: boolean
  title?: boolean
}
export interface SoundEngine {
  unlock(): Promise<void>
  blocked(): boolean
  update(s: SoundState): void        // includes t. call every tick before cue
  cue(cue: Cue): void
  pause(): void
  resume(): void
  dispose(): void
  stats(): { voices:number; loaded:number }
}
export type SoundFrame = { state: SoundState; cues: Cue[] }
