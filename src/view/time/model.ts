import { Matrix4, OrthographicCamera } from 'three'
import type { Age, Light } from '../../art/types'
import type { Beyond, History, Trace } from '../../game/memory'

export type Moment = Light & Beyond
export type Point = {x: number, y: number}
export const clamp = (v: number, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v
export const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a))
  return u * u * (3 - 2 * u)
}
/** The controller releases the selected mark at 130px or just below .48
 * turns. Leave two pixels of slack so either release is visually inert. */
export const attention = (s: Moment) => s.selected ?
  smooth(128,10,Math.abs(s.distance))*smooth(.48,.7,s.angle)*(s.selectionLight??1) : 0
export const TAU = 2 * Math.PI
export const ages: Age[] = [0,1,2,3]
export const keyX = 190, keyY = 209

// These are *authored* intervals between sections, not stories invented
// about the missing years.  The last section is the still-empty instrument.
export const pitch = 146
export const year = (i: number) => (i - 4) * pitch
const maxAzimuth = 1.05
const finalZoom = .92
const travelSpan = Math.sin(maxAzimuth) * finalZoom

/**
 * Ordinary positions use logical-pixel x and y-down; negative z recedes
 * into the past.  A little elevation reveals both the deck and its underside
 * and keeps years from lying on the same screen row.  Camera-space depth
 * determines draw order.  The matrix projects into the software pixel grid,
 * including on devices with no WebGL. No image needs to leave Canvas2D.
 */
export class Stage {
  readonly camera = new OrthographicCamera(-320, 320, 180, -180, .1, 6000)
  private readonly view = new Matrix4()
  angle = 0
  pan = 0
  zoom = 1
  anchorX = keyX
  anchorY = keyY
  rise = 0
  open = 0
  width = 1
  height = 1
  skew = 0
  constructor(angle = 0, pan = 0, reduced = false) {
    this.set(angle, pan, reduced)
  }

  set(angle: number, pan: number, reduced: boolean): this {
    this.angle = clamp(angle)
    this.pan = pan
    const yaw = maxAzimuth * this.angle
    const tilt = (reduced ? 0 : .181) * Math.pow(Math.sin(yaw), 1.4) * smooth(0,.21,this.angle)
    const az = Math.sin(yaw), cz = Math.cos(yaw)
    const at = Math.sin(tilt), ct = Math.cos(tilt)
    const camera = this.camera
    const zoom = this.zoom = mix(1, finalZoom, this.angle)
    camera.zoom = zoom
    camera.position.set(keyX - 2400 * az * ct, -keyY + 2400 * at, 2400 * cz * ct)
    camera.lookAt(keyX, -keyY, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.open = az * zoom / travelSpan
    // The camera tracks a point through the keybed as we turn, so the
    // instrument always appears on screen, even at an intermediate angle.
    this.anchorX = keyX + 371 * this.open - pan
    this.anchorY = keyY + pitch * 2 * cz * at * zoom
    this.rise = az < .001 ? 0 : cz * at / az
    // Keep hand-drawn figures facing partially outward to retain their eyes
    // and wrists.  Their roots and contacts have the full depth transform.
    this.width = mix(1, cz, .22) * zoom
    this.height = ct * zoom
    this.skew = this.rise * this.width * .67
    return this
  }

  project(x: number, y: number, z: number) {
    const e = this.view.elements
    return {
      x: this.anchorX + 320 * (e[0]*x - e[4]*y + e[8]*z + e[12]),
      y: this.anchorY - 180 * (e[1]*x - e[5]*y + e[9]*z + e[13]),
      depth: e[2]*x - e[6]*y + e[10]*z + e[14],
    }
  }

  keys(i: number) { return this.project(keyX, keyY, year(i)) }

  /** Point on a partially camera-facing sheet, pinned exactly at its keys. */
  local(i: number, x: number, y: number) {
    const k = this.keys(i)
    return {
      x: k.x + (x-keyX) * this.width,
      y: k.y + (y-keyY) * this.height + (x-keyX) * this.skew,
    }
  }

  /** The keyboard, plankboards, posts and guide share one vanishing plane. */
  plane(x: number, y: number) {
    return this.anchorY + (x - this.anchorX) * this.rise + (y-keyY) * this.height
  }
}

export function seedOf(seed: number, i: number): number {
  const high = Math.floor(i / 4294967296)
  let h = (seed ^ Math.imul(i, 0x9e3779b1) ^ Math.imul(high, 0x3c6ef35f)) | 0
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) >>> 0
}

export function dice(seed: number) {
  let i = 0
  return () => seedOf(seed, ++i) / 4294967296
}

export function windowAt(distance: number, span: number) {
  const first = Math.floor(distance / span)
  return { first, offset: distance - first * span }
}

export function terrain(seed: number, x: number, span: number) {
  const cell = windowAt(x, span)
  const f = smooth(0, 1, cell.offset/span)
  return mix(seedOf(seed, cell.first), seedOf(seed, cell.first + 1), f) / 4294967296
}

export interface Band {
  trace: Trace
  start: number
  end: number
}

/**
 * Project a finite recording into the interior of its century-scale slice.
 * Preserve chronology even when a long rest overlaps a tap. Logarithmic
 * weighting leaves short gestures legible beside a whole evening's walk.
 */
export function score(history: History, age: Age): Band[] {
  const marks = history.traces.filter(m => m.age === age).sort((a,b) => a.t - b.t)
  if (!marks.length) return []
  const edges = Array.from(new Set(marks.flatMap(m => [m.t, m.t + Math.max(0,m.duration)]))).sort((a,b) => a - b)
  const weights = new Map<number,number>()
  let total = 0
  for (let i=0; i<edges.length; i++) {
    if (i) total += Math.log1p(3 * (edges[i] - edges[i-1]))
    weights.set(edges[i], total)
  }
  const z = year(age)
  const map = (t: number) => total > 0 ? z + pitch * .80 * ((weights.get(t) ?? 0) / total - .5) : z
  return marks.map(trace => ({ trace, start: map(trace.t), end: map(trace.t + Math.max(0, trace.duration)) }))
}

/** The first and final beats bracket an echo. Interior spacing is personal. */
export function knocks(history: History): number[] {
  if (!history.knocks.length) return []
  const offsets=[0]
  for(const gap of history.knocks)offsets.push(offsets.at(-1)!+Math.max(0,gap))
  return offsets
}

export { keyTimes, bounceTimes } from '../../game/timeline'

/** A walk folds back across the grain instead of becoming one long line. */
export const travelLength = (pixels: number) => Math.log1p(Math.max(0, pixels) / 190)
export const waterLength = (seconds: number) => Math.log1p(Math.max(0, seconds) * .7)

/**
 * Open the recording under a particular walk. Forward and reverse travel
 * bend opposite ways. Quiet spans retain their elapsed width. A doorway,
 * match cut or missing sample leaves a real break between strokes.
 */
export function itinerary(history: History, mark:Trace) {
  const path=score(history,mark.age).filter(m=>m.trace.kind==='walk' || m.trace.kind==='rest')
  const here=path.find(m=>m.trace===mark)
  if(!here) return []
  const width=Math.min(136,39+19*travelLength(history.distances[mark.age]))
  const start=year(mark.age)
  const length=here.end-here.start
  const time=(z:number)=>{
    const whole=(z-start)/(pitch*.8)
    const local=length>0 ? clamp((z-here.start)/length)-.5 : whole
    return 2*width*mix(whole,local,.29)
  }
  const depth=(x:number)=> -10*Math.tanh(.61*Math.asinh((x-152)/390))
  return path.map(({trace,start,end})=>({
    trace,x:time(start),y:depth(trace.x),u:time(end),v:depth(trace.endX),
  }))
}
