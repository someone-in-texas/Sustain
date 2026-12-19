import { GROUND, STAGE } from '../../game/map'
import type { Age } from '../types'

export const STRIP = 256
const WEST = STAGE.station.min, EAST = STAGE.ridge.max
export const GAPS = [STAGE.station.max, STAGE.motel.max, STAGE.lake.max] as const
export const DISTRICTS = [
  'fir', 'birch', 'willow', 'glade', 'flowers',
  'water', 'cliff', 'talus', 'trestle', 'porch', 'reed', 'dock',
  'tank','bicycle','camp','windsock','lookout','canoe','angler','hives','orchard',
] as const
export type District = typeof DISTRICTS[number]
export type Visit = 'rabbit' | 'deer' | 'kingfisher' | 'cat' | 'trout' | 'jay' | 'elk' | 'owl'
export interface Strip {
  start: number
  kind: District
  seed: number
  depth: number       // density of enclosing forest
  rail: boolean       // include sleepers wherever the railway is in view
  gap: boolean        // short, hand-composed transition between landmarks
  visitor?: Visit
  poles: boolean
}

export const offsetOf = (strip:Strip) => strip.visitor==='cat' ? 60 : 88+strip.seed%78
/** The same animal at the same bend, looking from either side of it. */
export function resident(seed:number,age:Age,x:number) {
  if(x>=WEST&&x<EAST)return
  const end=x<WEST?WEST:EAST
  const start=end+Math.floor((x-end)/STRIP)*STRIP
  const strip=describe(seed,age,start)
  const kind=strip.visitor
  if(kind)return {kind,x:start+offsetOf(strip),y:trailY(seed,age,start+128)-9}
}
export interface Surface {
  ground: 'wood' | 'gravel' | 'grass' | 'stone' | 'carpet'
  cue?: 'creek' | 'radio' | 'cricket' | 'wind' | 'bell'
}

// Mix both words of a signed coordinate, so even a difference of 2^32
// strips need not repeat. No generator state survives a trip to another bend.
export function hash(seed: number, key: number, salt = 0): number {
  let n = seed ^ Math.imul(key, 0x9e3779b1) ^ Math.imul(Math.floor(key / 4294967296), 0x37d03779) ^ salt
  n = Math.imul(n ^ n >>> 16, 0x7feb352d)
  n = Math.imul(n ^ n >>> 15, 0x846ca68b)
  return (n ^ n >>> 16) >>> 0
}
export function unit(seed: number, key: number, salt = 0): number {
  return hash(seed, key, salt) / 4294967296
}
export function clamp(v: number): number { return v > 1 ? 1 : v < 0 ? 0 : v }
export function smooth(v: number): number {
  const a = clamp(v)
  return a * a * (3 - 2 * a)
}
export function drift(seed: number, x: number, span: number): number {
  const cell = Math.floor(x / span)
  const f = smooth((x - cell * span) / span)
  return unit(seed, cell) * (1 - f) + unit(seed, cell + 1) * f
}
const distance = (x: number) => Math.max(WEST - x, x - EAST, 0)

export function trailY(seed: number, age: Age, x: number): number {
  const d = distance(x)
  if (d < 160) return GROUND
  const offset = (drift(seed ^ 0xd124, x, 411) - .5) * [9, 23, 6, 13][age]
    + (drift(seed ^ 0x26e0, x, 187) - .5) * (age === 1 ? 6 : 3)
  return GROUND + Math.round(offset * smooth((d - 160) / 480))
}

/** The rail descends out of foreground at the bends. Both head heights are
 * exactly flush with the deck in every year when it meets the station. */
export function railY(seed: number, age: Age, x: number): number {
  const turn = x < WEST ? (age === 0 ? 0 : (WEST - x - 248) / 476)
             : x >= EAST ? (age === 0 ? (EAST + 800 - x) / 420 : 1)
             : (x - STAGE.station.max - 212) / 124
  return trailY(seed, age, x) + 49 + Math.round(smooth(turn) * 80)
}

/* A cadence describes the walk from shelter through open country and back.
 * Its meter and shape change with each phrase, with one independent point
 * of interest. Letters specify groupings, never identical literal tiles. */
const cadences = [
  'sshhhevom', 'shhhmmvh', 'ssvgghh', 'shvgmmgs', 'ssshhov', 'smmoovsh',
  'hggsshmmov', 'mhhshgvs', 'svvoog', 'svooomh', 'sshghov', 'ssvgggvhs',
]
const choices: Record<string, readonly (readonly District[])[]> = {
  s: [['fir','birch'], ['fir','fir','cliff'], ['willow','fir','reed'], ['birch','fir','birch']],
  h: [['fir','glade','birch'], ['cliff','talus','fir'], ['reed','willow','water'], ['birch','fir','willow']],
  e: [['glade','flowers'], ['cliff','glade'], ['water','glade'], ['willow','glade']],
  v: [['glade','glade','flowers'], ['cliff','flowers','talus'], ['water','water','reed'], ['glade','flowers']],
  o: [['glade','flowers','willow'], ['talus','cliff','glade'], ['reed','water'], ['flowers','glade','trestle']],
  m: [['flowers','glade','birch'], ['flowers','flowers','glade'], ['reed','water','flowers'], ['flowers','glade','birch']],
  g: [['willow','trestle','fir','birch'], ['talus','fir','cliff'], ['willow','reed'], ['willow','birch','fir']],
  '*': [['porch','porch','tank','bicycle'], ['camp','lookout','windsock','trestle'], ['dock','canoe','angler','trestle'], ['porch','hives','orchard','bicycle']],
}
const approach: readonly (readonly District[])[] = [
  ['flowers', 'porch', 'fir', 'trestle', 'willow', 'bicycle'],
  ['fir', 'cliff', 'flowers', 'camp', 'glade', 'fir'],
  ['flowers', 'reed', 'water', 'canoe', 'willow', 'reed'],
  ['birch', 'birch', 'porch', 'glade', 'fir', 'orchard'],
]
const wildlife: Record<string, readonly Visit[]> = {
  tank:['jay'],bicycle:['rabbit'],camp:['rabbit'],windsock:['jay'],lookout:['elk'],canoe:['kingfisher'],angler:['trout'],hives:['rabbit'],orchard:['jay'],
  porch: ['cat'], trestle: ['kingfisher', 'jay'], reed: ['trout','kingfisher'],
  dock: ['kingfisher','trout'], water: ['trout'], fir: ['deer','owl','elk'],
  birch: ['deer','jay','rabbit'], willow: ['jay','owl'], talus: ['jay','rabbit'],
  flowers: ['deer','rabbit'], glade: ['elk','deer','rabbit'], cliff: ['jay','rabbit'],
}

/** The boundary between rough groups is jittered by up to three strips.
 * Neighbouring sample calls agree without evaluating an entire walk. */
function phrase(seed: number, i: number) {
  const edge = (c: number) => c * 13 + hash(seed, c, 0xf19) % 7 - 3
  let section = Math.floor(i / 13)
  if (i < edge(section)) section--
  if (i >= edge(section + 1)) section++
  const size = edge(section + 1) - edge(section)
  const offset = i - edge(section)
  const id = hash(seed, section, 0xe8)
  const pattern = cadences[id % cadences.length]
  const letter = pattern[Math.floor(offset * pattern.length / size)]
  const special = offset === 2 + hash(id, 35) % (size - 4)
  return { letter, id, special }
}

/** x must be one of the three connector starts or an infinite strip start. */
export function describe(seed: number, age: Age, start: number): Strip {
  const west = start < WEST
  const gap = start >= WEST && start < EAST
  const index = west ? (WEST - start) / STRIP - 1 : (start - EAST) / STRIP
  const bank = hash(seed, age, west ? 0x47f2 : 0xad56)
  const key = hash(bank, start)
  const meter = phrase(bank, index)
  const pool = choices[meter.special && index>7 ? '*' : meter.letter][age]
  let kind = pool[hash(meter.id, index, 5) % pool.length]
  if (gap) kind = start === GAPS[0] ? 'flowers' : start === GAPS[1] ? 'trestle' : 'cliff'
  else if (index < approach[age].length) {
    kind = approach[age][index]
    // The two approaches to town should not be mirrors.
    if (!west) {
      if (age === 0) kind = (['fir','glade','flowers','tank','fir','willow'] as const)[index]
      if (age === 1) kind = (['flowers','cliff','glade','windsock','fir','fir'] as const)[index]
      if (age === 2) kind = (['glade','willow','water','angler','dock','water'] as const)[index]
      if (age === 3) kind = (['flowers','fir','glade','birch','hives','willow'] as const)[index]
    }
  }
  // A single chance for a small creature per cluster. Neighbouring
  // clusters cannot place creatures cheek by jowl.
  const band = Math.floor(index / 8)
  const visit = hash(bank, band, 0x424)
  const invite = (!gap && (index === 1 || (index > 3 && index - band * 8 === 1 + visit % 6 && (visit >>> 4) % 6 !== 0)))
  const candidates = wildlife[kind]
  const depth = drift(bank, start + STRIP / 2, STRIP * 1.7)
  const rail = gap ? start === GAPS[0] : age === 0 || (west && index < 3)
  const overhead = index<4 || (hash(bank,Math.floor(index/9),0x71ac)%10 < 5 && shelter(seed,age,start+128).level<.68)
  const poles = rail && !gap && age === 0 && overhead && index % 2 === 0
  return { start, kind, seed: key, depth, rail, gap, poles,
    visitor: invite ? candidates[hash(key, 73) % candidates.length] : undefined }
}

/** Used in the step scheduler and by tests. Never depends on traversal order. */
export function trailAt(seed: number, age: Age, x: number): Surface {
  if (x >= STAGE.station.min && x < STAGE.station.max || x >= STAGE.lake.min && x < STAGE.lake.max)
    return { ground: 'wood' }
  if (x >= STAGE.motel.min && x < STAGE.motel.max) return { ground: 'gravel' }
  if (x >= STAGE.ridge.min && x < STAGE.ridge.max) return { ground: 'stone', cue: 'wind' }
  const start = x < WEST ? WEST + Math.floor((x - WEST) / STRIP) * STRIP
    : x >= EAST ? EAST + Math.floor((x - EAST) / STRIP) * STRIP
    : x < STAGE.motel.min ? GAPS[0] : x < STAGE.lake.min ? GAPS[1] : GAPS[2]
  const { kind } = describe(seed, age, start)
  if (kind === 'trestle') return { ground: x - start >= 22 && x - start < 234 ? 'wood' : 'gravel', cue:'creek' }
  if (kind === 'dock') return { ground: x - start >= 22 && x - start < 234 ? 'wood' : 'gravel', cue:'bell' }
  if (kind === 'angler' || kind === 'canoe') return { ground:'gravel', cue:'creek' }
  if (kind === 'lookout' || kind === 'windsock' || kind === 'camp') return { ground:'stone', cue:'wind' }
  if (kind === 'bicycle') return { ground:'gravel', cue:'bell' }
  if (kind === 'porch') return { ground:'gravel', cue:'radio' }
  if (kind === 'cliff' || kind === 'talus') return { ground:'stone', cue:'wind' }
  if (kind === 'flowers' || kind === 'glade') return { ground:'grass', cue:'cricket' }
  return { ground:'gravel', cue: age === 1 ? 'wind' : 'cricket' }
}

/** Larger than a strip or a phrase. Each side of town has its own sequence
 * of woodland and stone cuttings, with an open apron before the next bend. */
export type Cover = 'spruce' | 'aspen' | 'stone' | 'inlet'
const shelters: readonly (readonly Cover[])[] = [
  ['spruce','aspen','spruce','stone'],
  ['stone','spruce','stone','stone'],
  ['inlet','spruce','inlet','aspen'],
  ['aspen','spruce','aspen','stone'],
]
export function shelter(seed:number,age:Age,x:number) {
  const d=distance(x)-1060
  const key=hash(seed,age,x<WEST?0x66f:0x17da)
  const edge=(i:number)=>i*4864+(i===0?0:hash(key,i,0x851c)%1501-750)
  let index=Math.floor(d/4864)
  if(d<edge(index)) index--
  if(d>=edge(index+1)) index++
  const from=edge(index), length=edge(index+1)-from
  const id=hash(key,index,0x644f)
  const kind=shelters[age][(index+(id%4)+4)%4]
  const shift=id%471-235
  const centre=length*.5 + shift
  const width=Math.min(length*.5-348-Math.abs(shift),1030+hash(id,age)%1233)
  const rim=540+hash(id,11)%429
  const raw=(width-Math.abs(d-from-centre))/rim
  const level=d<0?0:smooth(raw)
  return { kind, level, id, width, distance:1060+from+centre }
}
