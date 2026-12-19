import type { Ctx, Sky } from './types'
import { drawSky, drawWarmAir } from './valley/clouds'
import { drawHills } from './valley/foothills'
import { grain, smooth } from './valley/ink'
import { drawRange } from './valley/range'
export { drawSpiral } from './valley/starlight'
export { drawSky } from './valley/clouds'

/** A pair of swifts bank in the rising air. Long quiet intervals separate
 * passes. Their motion is relative to the valley, independent of walking. */
function swifts(ctx: Ctx, s: Sky, dx: number) {
  if (s.reduced || s.night > .65 || s.shift > 0) return
  const start = 26 + (s.seed % 19)
  const gap = 133 + 11 * s.age + s.seed % 59
  const flight = Math.floor((s.t - start) / gap)
  if (flight < 0) return
  const tick = s.t - start - flight * gap
  if (tick > 27) return
  const west = flight % 2 === 1
  const x0 = flight === 0 ? 322 : 62 + grain(flight, s.seed % 83) * 314
  const active = smooth(0,2,tick) * smooth(27,21,tick) * smooth(.65,.27,s.night)
  const a = ctx.globalAlpha
  ctx.fillStyle = '#42214d'
  for (let j = 0; j < 2; j++) {
    const t = tick - j * 1.86
    if (t <= 0 || t > 22) continue
    const x = Math.round(dx + x0 + (west ? 22 - t : t) * 10 + 4 * Math.sin(t * .72))
    const y = Math.round(152 - 1.42 * t - Math.sin(.39 * t + .48 * j) * 6 - j * 7)
    const flap = t % (4.8 + .53 * j) < .69
    const lift = flap ? Math.round(Math.sin(t * 25) * 1.4) : 0
    const bank = Math.round(Math.sin(t * 1.1 + j) * .89)
    ctx.globalAlpha = a * active * .78 * smooth(0,1,t) * smooth(22,19,t)
    ctx.fillRect(x, y, 2, 1)
    ctx.fillRect(x - 2, y - 1 + lift - bank, 2, 1)
    ctx.fillRect(x + 2, y - 1 + lift + bank, 2, 1)
  }
  ctx.globalAlpha = a
}

// The path wanders along the valley wall. At very long distances its
// bearing bends gently, always keeping the distant pass within sight.
function heading(segment: number, seed: number) {
  const high = Math.floor(segment / 4294967296)
  let n = seed ^ Math.imul(segment, 0x9e3779b1) ^ Math.imul(high, 0x846ca68b)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function bends(camera: number, seed: number) {
  const segment = camera / 3800
  const j = Math.floor(segment)
  const f = smooth(0, 1, segment - j)
  const bearing = heading(j, seed) * (1 - f) + heading(j + 1, seed) * f
  return (bearing - .5) * smooth(2900, 11500, Math.abs(camera))
}

/** Reflections use the same bearing even well beyond the town. */
export function sunX(camera:number,seed:number,bearing=bends(camera,seed)) {
  return 442 + Math.round(-40 * Math.tanh(camera/6000) - 62 * bearing)
}
/** Bellweather's horizon is in logical screen pixels. */
export function drawValley(ctx: Ctx, s: Sky): void {
  ctx.save()
  ctx.imageSmoothingEnabled = false
  const camera = s.reduced ? 0 : s.camera
  const bearing = bends(camera,s.seed)
  const dx = sunX(camera,s.seed,bearing)-442
  const hill = Math.round(-48 * Math.tanh(camera / 3600) - 96 * bearing)
  drawSky(ctx, s, dx)
  drawRange(ctx, s, dx)
  drawHills(ctx, s, hill)
  drawWarmAir(ctx, s, dx)
  swifts(ctx, s, dx)
  ctx.restore()
}
