import type { Ctx, Sky } from '../types'
import { clamp, exposure, grain, mix, Print, roll, smooth } from './ink'

/** Paint one face-on plate. Tilt and rotation are separate sky coordinates. */
function spiralPlate(diameter: number, unresolved: boolean) {
  const p = new Print(diameter, diameter)
  const rnd = roll(77181)
  const mid = diameter / 2
  for (let y = 0; y < diameter; y++) {
    for (let x = 0; x < diameter; x++) {
      const u = (x + .5 - mid) / mid
      const v = (y + .5 - mid) / mid
      const r = Math.sqrt(u * u + v * v)
      if (r > 1) continue
      if (unresolved) {
        const a = 1 - smooth(0, .94, r)
        p.dot(x, y, mix(0xffc692, 0x9185db, r * 2.15), a * a * .77)
        continue
      }

      // Two main arms and shorter spurs, each edged with a dust lane.
      const angle = Math.atan2(v, u)
      const cloud = grain(u * 8.2 + 42, v * 8.2 + 9) * .64 +
        grain(u * 24.5, v * 24.5) * .36 - .5
      const phase = 2 * angle - 7.85 * Math.log(r + .075) + cloud * 2.4
      const arc = Math.cos(phase)
      const spur = Math.sin(3 * angle - 10.7 * Math.log(r + .155) + cloud * 4)
      const light = clamp(.34 + .66 * arc + cloud) ** 2
      const dust = clamp(Math.sin(phase + .44) - .09) ** 3
      const stars = rnd()
      const knot = stars > .981 - .06 * light - .015 * spur
      const a = smooth(1, .52, r + cloud * .27)
      const core = smooth(.36, 0, r)
      const gas = clamp(.18 + light * .58 + spur * .11 - dust * .17 + cloud * .38 + (stars - .45) * .15)
      const luminosity = clamp(core * .94 + gas * a + (knot ? .35 * a : 0))
      const spectral = mix(0xff9374, 0x7771d2, (r - .11) * 3.5)
      const blue = mix(spectral, 0x7ba6eb, (r - .4) * 2.4)
      let c = mix(blue, 0xffd69a, core * .7 + light * .23)
      c = mix(c, 0xfff5d2, smooth(.14, 0, r))
      if (knot) c = mix(c, rnd() > .2 ? 0xf3ebff : 0xffad8b, .5 + rnd() * .5)
      p.dot(x, y, c, luminosity)
    }
  }
  return p.bake()
}

let diffuse: HTMLCanvasElement | undefined
let resolved: HTMLCanvasElement | undefined
let wide: HTMLCanvasElement | undefined

/** r measures half the major axis. At the eyepiece the same small spiral resolves. */
export function drawSpiral(ctx: Ctx, x: number, y: number, r: number, focus = 1, t = 0, glow = 1): void {
  if (r < 1) return
  const alpha = ctx.globalAlpha * (.86 + .14 * glow)
  const clarity = smooth(.01, .98, focus)
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(-.3491)
  ctx.scale(1, .4)
  ctx.imageSmoothingEnabled = false
  if (clarity < 1 || glow > .04) {
    diffuse ??= spiralPlate(88, true)
    const spread = r * (1.45 - clarity * .46)
    ctx.globalAlpha = alpha * (.79 - clarity * .66 + .09 * glow)
    ctx.drawImage(diffuse, -spread, -spread, spread * 2, spread * 2)
  }
  if (clarity > .01) {
    // Avoid whole-frame shimmer from resampling a subpixel turn at naked-eye scale.
    const turn = t * (r < 53 ? .0015 : .007)
    ctx.rotate(r < 53 ? Math.round(turn * 28) / 28 : turn)
    ctx.globalAlpha = alpha * clarity
    const plate = r > 145 ? wide ??= spiralPlate(420, false) : resolved ??= spiralPlate(160, false)
    ctx.drawImage(plate, -r, -r, r * 2, r * 2)
  }
  ctx.restore()
}

const stars = [
  [24, 38, .65], [43, 10, .98], [83, 23, .7], [114, 12, .8],
  [143, 45, .93], [184, 18, .64], [235, 74, .59], [270, 25, .6],
  [307, 7, .99], [345, 13, .63], [357, 36, .94], [388, 8, .83],
  [402, 53, .65], [422, 28, .71], [449, 51, .8], [459, 22, .98],
  [486, 33, .67], [508, 14, .86], [533, 9, .59], [551, 52, .72],
  [609, 8, .52], [623, 44, .92], [640, 19, .65], [552, 109, .55],
  [210, 111, .6], [82, 130, .54], [349, 114, .5],
] as const

// The band curves from the pass, with a dark seam following its bright edge.
// The faint stars are present before the brighter gas is distinguishable.
function skyDust() {
  const early = new Print(768, 192, -64)
  const midnight = new Print(768, 192, -64)
  const rnd = roll(19890507)
  const hue = [0x7d8dff, 0xdbc6ff, 0xadbdff, 0xffcbc1, 0xaa97ff, 0xf4f0ff]
  for (let x = -64; x < 704; x++) {
    const y0 = 158 - x * .35 - .000118 * x * x + 9 * grain(x / 51, 7.3)
    for (let y = 0; y < 192; y++) {
      const d = y - y0
      const seed = rnd()
      if (Math.abs(d) < 69) {
        const n1 = grain(x * .038, d * .08) - .5
        const n2 = grain(x * .14, y * .2) - .5
        const n3 = grain(x * .43, d * .36) - .5
        const f = n1 * .53 + n2 * .3 + n3 * .17
        const c = Math.abs(d + f * 31 + 5 * Math.sin(x / 34))
        const knot = smooth(18, 2, c + n1 * 22)
        const dark = smooth(7, 1, c + n3 * 8)
        const billow = smooth(53, 0, c + n2 * 15)
        const warm = clamp(knot * 1.25 - dark * .6 + f)
        const mass = clamp(billow * (.33 + f * .58) + knot * .19 - dark * .41 + n3 * .31)
        const color = mix(mix(0x30449c, 0x886aac, billow), 0xff9e95, warm)
        const a = mass * (.77 + seed * .42)
        if (seed > .88 - knot * .18 && mass > .085) {
          const bright = hue[Math.floor(rnd() * hue.length)]
          midnight.dot(x, y, mix(color, bright, .3 + rnd() * .7), a + mass * rnd() * 1.4)
        } else if (a > .035) {
          midnight.dot(x, y, color, a)
        }
      }
      if (seed > .98) {
        const c = hue[Math.floor(rnd() * hue.length)]
        const a = rnd() ** 3 * .67 + .13
        midnight.dot(x, y, c, a)
        if (y < 106) early.dot(x, y, c, a * smooth(103, 16, y) * .8)
      }
    }
  }
  const sparkle = new Print(15, 15, -7, -7)
  for (let y = -7; y <= 7; y++) {
    for (let x = -7; x <= 7; x++) {
      const d = x * x + y * y
      const beam = x === 0 || y === 0
      const alpha = .34 * Math.exp(-d / 8) + (beam ? .75 * Math.exp(-d / 2.5) : 0)
      sparkle.dot(x, y, d < 2 ? 0xeaf4ff : 0x6e89ff, alpha)
    }
  }
  return { field: exposure(early.bake(), midnight.bake(), true), sparkle: sparkle.bake() }
}

let dust: ReturnType<typeof skyDust> | undefined

/** One already-present star arcs a little after the train has gone. */
export function movingStar(ctx: Ctx, shift: number, opacity: number, glow: number) {
  const alpha = ctx.globalAlpha
  const x = 499
  const y = 72
  const p = clamp(shift)
  const dx = Math.round(35 * p)
  const rise = (i: number) => Math.round(.56 * i - .0093 * i * i)
  ctx.fillStyle = '#ffddaa'
  for (let i = 0; i < dx; i++) {
    ctx.globalAlpha = alpha * (.14 + i / dx * .67) * opacity
    ctx.fillRect(x + i, y - rise(i), 1, 1)
  }
  const u = x + dx
  const v = y - rise(dx)
  ctx.globalAlpha = alpha * opacity * (.35 + .65 * glow)
  ctx.drawImage((dust ??= skyDust()).sparkle, u - 7, v - 7)
  ctx.globalAlpha = alpha * opacity
  ctx.fillStyle = '#fff3cf'
  ctx.fillRect(u, v, 1, 1)
  if (p > .01) {
    ctx.globalAlpha = alpha * opacity * smooth(0, .36, p) * .8
    ctx.fillStyle = '#ffd995'
    ctx.fillRect(u, v - 1, 1, 3)
    ctx.fillRect(u - 1, v, 3, 1)
    ctx.fillStyle = '#fffbdd'
    ctx.fillRect(u,v,1,1)
  }
  ctx.globalAlpha = alpha
}

// The spiral is on the far wall of the sky. The child can point to the
// same patch of it on the dock, regardless of where the camera settled.
export function spiralCenter(camera:number,reduced:boolean,bearing=0) {
  return {x:578 + Math.round(-6 * Math.tanh((reduced ? 0 : camera) / 9200) + bearing),y:27}
}
export function drawStars(ctx: Ctx, s: Sky, bearing=0) {
  const map = dust ??= skyDust()
  const t = s.reduced ? 0 : s.t
  const n = smooth(.025, .97, s.night)
  const alpha = ctx.globalAlpha
  const spiral=spiralCenter(s.camera,s.reduced,bearing)
  const x0 = spiral.x-578
  ctx.drawImage(map.field(n), x0 - 64, 0)
  ctx.globalAlpha = alpha * (.77 + n * .23)
  drawSpiral(ctx, spiral.x, spiral.y, 33, .68 + s.focus * .32, t, s.glow)
  ctx.fillStyle = '#fff1df'
  for (let i = 0; i < stars.length; i++) {
    const [u, y, size] = stars[i]
    const x = x0 + u
    const twinkle = Math.sin(t * (.62 + i * .032) + u) * .15
    const a = (.78 + twinkle) * smooth(112 + s.night * 107, 9, y) * alpha
    if (a < .02) continue
    if (s.trail > .03 && i % 3 !== 0) {
      const length = Math.round(s.trail * (14 + size * 26))
      ctx.fillStyle = '#8db1ff'
      for (let j = 1; j <= length; j++) {
        ctx.globalAlpha = a * (1 - j / length) * .75
        ctx.fillRect(x - j, y + Math.round(j * (.56 - x * .0006 + .004 * j)), 1, 1)
      }
      ctx.fillStyle = '#fff1df'
    }
    if (size > .69) {
      ctx.globalAlpha = a * (.48 + .52 * s.glow) * size
      ctx.drawImage(map.sparkle, x - 7, y - 7)
    }
    ctx.globalAlpha = a * (size * .67 + .33)
    ctx.fillRect(x, y, 1, 1)
  }
  ctx.globalAlpha = alpha
}
