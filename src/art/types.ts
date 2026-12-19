/** Logical pixels, seconds, amounts 0..1. Renderers are pure with respect to play. */
export type Ctx = CanvasRenderingContext2D
export type Age = 0 | 1 | 2 | 3
export type Place = 'station' | 'motel' | 'lake' | 'ridge' | 'observatory' | 'trail'
export interface Light {
  age: Age
  t: number              // local scene time, seconds, stops on pause
  night: number          // 0 golden hour to 1 dark
  wind: number           // 0..1 eastbound gust
  glow: number           // 0..1 accessibility ceiling
  sustain: number        // 0..1 pedal pressure including release tail
  reduced: boolean
  seed: number           // uint32
}
export interface Sky extends Light {
  camera: number         // world pixel at left edge
  place: Place
  focus: number          // 0..1 clarity
  trail: number          // 0..1 sky trail length
  shift: number          // 0..1 movement of a single star
}
export type Pose = 'stand' | 'walk' | 'sit' | 'play' | 'knock' | 'listen' | 'reach' | 'close' | 'throw' | 'offer' | 'bounce' | 'turn' | 'look' | 'carry' | 'whistle' | 'rest' | 'point' | 'phone' | 'soda' | 'stoop' | 'pull' | 'ice' | 'unlock'
export interface Actor extends Light {
  projected?: boolean    // a cross-section in the temporal view
  glance?: import('../game/glance').Look
  sip?: number           // seconds after pressing the soda button, movement III
  fromPoint?: number     // interrupted dock gesture, normalized phase at the first cast
  viewer?: {look:number; elapsed:number} // eyecup clock and seconds since stepping away
  returning?: boolean   // last, lower view of the instrument
  pedal?: number
  rabbitLift?: number
  rabbit?: boolean
  x: number               // center of feet, or seat center, screen pixels
  y: number               // floor at feet, even when seated
  face: 1 | -1
  pose: Pose
  phase: number           // full stride or normalized one-shot 0..1; 0 at knock contact
  role?: 'pianist' | 'companion' | 'observer'
  key?: number            // 0..7
}
export interface Station extends Light {
  bluebird?: { elapsed:number; away:number }
  walker?: number       // world x of a visitor standing on the platform
  phone?: number
  rabbit?: boolean
  knock?: number
  soda?: number
  sharing?: boolean      // keep the hatch open for the child
  peachOnShelf?: boolean // open can on the outer lip, in front of the flap
  departing?: boolean
  returned: boolean           // reveal pedal mechanism only in the return framing
  lamp: number            // 0..1
  tape: number            // 0..1 cassette lamp
  playback?: boolean      // green on the player's preview
  fallboard: number       // 0 open to 1 shut
  pedal: number           // 0..1
  key: number             // 0..7
  strike: number          // 1 contact to 0 resting
  ringing?: Float32Array  // reflected light along the eight ivory lips
  luggage: boolean
  train: number           // -1 absent else 0..1 left to right
}
export interface Ripple {
  at: number              // start in t coordinates
  x: number               // lake local x
  by: 'self' | 'friend'
  held: boolean
}
export interface Room extends Light {
  shadeOff?:boolean
  pull?:number             // pull-chain gesture, 0..1
  ice?:number              // seconds since the tap, negative on approach
  look?: number           // seconds at the little viewer, absent when away
  onBed?: boolean
  otherOnBed?: boolean
  otherBounce?:number   // the smaller, delayed jump on the far end
  channel?: number
  page?: number
  bounce: number          // 0 or 0..1 current bounce progress
  bounces: number         // count
  focus: number           // 0..1 clarity
  wheel: number           // 0..1 position
  trail: number           // 0..1 length
  ripples: readonly Ripple[]
}
export interface Walk extends Light {
  walker?: number
  glance?: import('../game/glance').Look
  camera: number             // integer world x at left edge, rebase local geometry in chunks
  place: Place
  travel: number             // current speed in pixels/second, signed
}
