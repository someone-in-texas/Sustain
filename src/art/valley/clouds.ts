import type { Ctx, Sky } from '../types'
import { clamp, exposure, grain, mix, Print, ramp, roll, smooth } from './ink'
import { drawStars, movingStar } from './starlight'

type Ramp = readonly (readonly [number, number])[]
type Swath = readonly [number, number, number, number, number, number?]

const sunset: Ramp = [
  [0,0x101549], [27,0x1c2060], [53,0x3b3376], [76,0x65448a],
  [96,0x9e4985], [115,0xca4a75], [134,0xf13e59], [149,0xff5e3f],
  [161,0xff8e32], [172,0xffb03c], [182,0xffaa4e], [191,0xe56854],
]
const dusk: Ramp = [
  [0,0x0c123c], [39,0x191f56], [74,0x3f3679], [103,0x68478c],
  [125,0x954e8b], [146,0xc54e73], [162,0xe8545d], [176,0xff874e],
  [185,0xffb66d], [193,0xe57363],
]
const midnight: Ramp = [
  [0,0x060d30], [52,0x11194b], [94,0x1b285a], [123,0x31366b],
  [149,0x504278], [167,0x7c4c78], [180,0xcc6976], [187,0xe8856c],
]

function horizon(stops: Ramp) {
  const p = new Print(832, 202, -96)
  const rnd = roll(180315)
  for (let y = 0; y < 202; y++) {
    const c = ramp(stops, y)
    const broad = smooth(21, 171, y)
    const blue = stops === midnight ? 0x111b4c : 0x653e83
    for (let x = -96; x < 736; x++) {
      const length = Math.abs(x - 442)
      const cool = broad * smooth(39, 498, length) * (stops === midnight ? .72 : .53)
      const mica = (rnd() - .5) * .018
      p.dot(x, y, mix(mix(c, blue, cool), mica > 0 ? 0xffb088 : 0x101540, Math.abs(mica)))
    }
  }
  return p.bake()
}

// The cloud banks recede toward the notch. Each has a different wind speed.
// Width 1136 lets a whole bank disappear before the next one enters.
const period = 1136
const high: Swath[] = [
  [-76,103, 117,45, 10,.78], [-49,121, 156,81, 17,.83],
  [121,102, 266,61, 10,.82], [199,77, 284,51, 12,.54],
  [251,91, 333,52, 8,.85], [292,69, 394,26, 14,.95],
  [338,55, 407,26, 24], [372,79, 498,40, 24],
  [405,80, 554,37, 12,.93], [475,60, 539,36, 10,.65],
  [522,73, 723,35, 13], [640,67, 791,21, 14],
  [700,103, 920,52, 23], [899,62, 1027,34, 12],
  [851,100, 994,49, 13], [926,106, 1098,58, 11],
  [284,64, 404,40, 10,.71], [366,39, 404,28, 6,.75],
  [395,64, 442,48, 16,.78], [469,53, 518,36, 14],
  [566,75, 688,40, 18], [111,99, 232,77, 26,.67],
]
const gilded: Swath[] = [
  [-105,146, 72,100, 12], [4,117, 132,84, 7,.72],
  [24,131, 144,88, 12], [62,150, 260,109, 7],
  [140,124, 351,72, 12], [234,113, 360,77, 9],
  [263,117, 478,64, 12], [306,103, 465,67, 9],
  [354,98, 551,47, 13], [398,88, 470,63, 10],
  [444,108, 518,89, 6], [498,98, 683,62, 22],
  [522,99, 617,75, 11], [543,82, 671,61, 12],
  [602,107, 820,62, 9], [764,96, 939,54, 15],
  [837,117, 1035,66, 16], [898,114, 1116,62, 7],
  [310,113, 445,80, 5,.86], [365,102, 402,91, 6],
  [389,91, 464,65, 11], [450,105, 563,90, 6],
  [421,85, 476,69, 6], [463,87, 553,69, 6],
  [577,110, 686,86, 8], [93,127, 231,99, 15],
]
const embers: Swath[] = [
  [-33,143, 165,120, 6], [57,159, 314,118, 5],
  [86,145, 344,107, 6], [134,156, 218,148, 5],
  [173,160, 373,140, 4], [210,131, 424,95, 7],
  [239,149, 383,126, 6], [343,134, 442,111, 5],
  [358,151, 545,130, 4], [341,148, 512,119, 6],
  [370,145, 485,129, 4], [380,160, 526,147, 4],
  [438,124, 621,96, 7], [452,114, 530,100, 7],
  [455,130, 697,91, 6], [469,141, 615,121, 4],
  [421,169, 554,157, 3], [412,174, 479,171, 2],
  [304,167, 448,160, 3], [357,156, 423,150, 2],
  [559,140, 776,101, 6], [622,121, 823,77, 7],
  [700,151, 882,117, 6], [747,132, 925,100, 11],
  [786,153, 981,129, 3], [809,162, 970,150, 3],
  [890,146, 1089,108, 8], [991,156, 1192,127, 4],
  [882,158, 1109,145, 4], [882,165, 1100,153, 3],
  [976,124, 1134,100, 5],
  [354,141, 551,108, 8], [279,150, 428,134, 8],
  [357,159, 493,151, 4], [405,162, 533,151, 3],
  [358,146, 482,136, 4], [414,161, 522,148, 3],
  [419,171, 487,167, 2], [489,114, 648,89, 4],
  [525,128, 616,111, 5], [148,158, 288,133, 4],
]

const violet: Ramp = [[10,0x292164],[58,0x674080],[86,0xa44482],[125,0xd5416c],[152,0xf25b4b],[172,0xff9142]]
const coral: Ramp = [[10,0x4b3679],[50,0xb34281],[79,0xf55473],[118,0xff7056],[153,0xff9337],[174,0xffcc52]]
const gold: Ramp = [[10,0x593b7f],[44,0xe85480],[70,0xff7760],[95,0xffab44],[137,0xffd543],[164,0xffeb79],[179,0xfff3ad]]

function stratocumulus(rows: Swath[], seed: number) {
  const top = Math.max(0, Math.floor(Math.min(...rows.map(r => r[3] - 1.25 * r[4]))))
  const span = Math.ceil(Math.max(...rows.map(r => r[1] + 1.25 * r[4]))) - top
  const day = new Print(period, span, 0, top)
  const dark = new Print(period, span, 0, top)
  const rnd = roll(seed)
  for (const [x0,y0,x1,y1,h,opacity = 1] of rows) {
    const id = rnd() * 112
    const baseLight = (rnd() - .48) * .3
    for (let x = x0; x <= x1; x++) {
      const d = (x - x0) / (x1 - x0)
      const taper = Math.sin(d * Math.PI) ** .55
      const warp = grain(x / 27, id) - .5
      const shaft = y0 + (y1 - y0) * d + warp * h * .48
      const f = x / (h * 1.56)
      const xx = (x + period) % period
      for (let y = Math.floor(shaft - h); y <= shaft + h; y++) {
        const l = (y - shaft) / h
        const swell = grain(f + l * .42, id + l * 1.77) - .5
        const tufts = grain(x * .17 + l * 1.4, id + y * .235) - .5
        const edge = grain(x * .41, y * .45 + id) - .5
        const n = .49 * swell + .35 * tufts + .24 * edge + (rnd() - .5) * .10
        const mass = taper * .245 + n - Math.abs(l + .06) * .35
        if (mass < .072) continue
        const fringe = clamp(.46 + l * .91 + tufts * .31 + edge * .36 + baseLight)
        const shade = ramp(violet, y)
        const lit = ramp(coral, y)
        const flare = ramp(gold, y)
        const color = fringe < .24 ? shade : fringe < .5 ? mix(shade,lit,.65) :
          fringe < .72 ? lit : fringe < .88 ? mix(lit,flare,.62) : flare
        const a = (.62 + .38 * smooth(.08,.21,mass)) * opacity
        day.dot(xx, y, color, a)
        const moonlit = mix(0x242657, 0xcc576c, smooth(74,188,y) * (.2 + fringe * .76))
        dark.dot(xx, y, moonlit, a * (.28 + .64 * smooth(75,187,y)))
      }
    }
  }
  return { top, sky: exposure(day.bake(), dark.bake(), true) }
}

function aureole() {
  const p = new Print(300, 146, -150, -73)
  for (let x = -150; x < 150; x++) {
    for (let y = -73; y < 73; y++) {
      const r = Math.sqrt(x * x + y * y)
      const width = Math.sqrt(x * x * .21 + y * y)
      const center = 1 / (1 + .0017 * r * r)
      const ribbon = Math.exp(-width * .044) * .8
      const c = mix(0xff5837, 0xffdb47, center)
      p.dot(x, y, c, clamp(ribbon + center * .79) * smooth(73, 56, width))
    }
  }
  return p.bake()
}

function afterlight() {
  const p = new Print(106, 50, -53, -4)
  for (let y = -4; y < 46; y++) {
    for (let x = -53; x < 53; x++) {
      const f = grain(Math.atan2(y,x) * 15, 18)
      const fade = Math.exp(-Math.sqrt(x * x * .61 + y * y) * .102)
      const a = clamp(fade * (.47 + f * f * 1.85)) * smooth(-4, 1, y)
      p.dot(x, y, mix(0xff4a28,0xff9f30,fade),a)
    }
  }
  return p.bake()
}

function firmament() {
  const sky = horizon(dusk)
  return {
    afternoon: exposure(horizon(sunset), sky),
    night: exposure(sky, horizon(midnight)),
    sun: aureole(),
    afterlight: afterlight(),
    banks: [
      stratocumulus(high, 3100),
      stratocumulus(gilded, 290),
      stratocumulus(embers, 9858),
    ],
  }
}

let vault: ReturnType<typeof firmament> | undefined

/** Draw a complete sky. Mountains occlude the lower edge of the setting sun. */
export function drawSky(ctx: Ctx, s: Sky, xOffset = 0, bearing=0) {
  const map = vault ??= firmament()
  const alpha = ctx.globalAlpha
  const n = clamp(s.night)
  const sunX = 442 + xOffset
  const sunY = 177 + Math.round(n * 17 + n * n * 8)
  const fadeSun = 1 - smooth(.23, .76, n)
  const dark = smooth(.16, .97, n)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#151330'
  ctx.fillRect(0, 198, 640, 162)

  const early = n <= .52
  const fade = early ? n / .52 : (n - .52) / .48
  ctx.drawImage(early ? map.afternoon(fade) : map.night(fade), xOffset - 96, 0)
  drawStars(ctx, s, bearing)
  if (fadeSun > 0) {
    ctx.globalAlpha = alpha * fadeSun * (.48 + s.glow * .52)
    ctx.drawImage(map.sun, sunX - 150, sunY - 73)
  }

  const tracks = [.521, .34, .149]
  const drift = s.reduced ? 0 : -10 * Math.tanh(s.camera / 4950)
  const t = s.reduced ? 0 : s.t
  const initial = (s.seed & 1023) / 162
  // The mist moves at a fraction of a pixel per second. Interpolate its
  // horizontal offset on the logical canvas, never the final pixel scale.
  ctx.imageSmoothingEnabled = !s.reduced
  for (let i = 0; i < map.banks.length; i++) {
    const b = map.banks[i]
    const weather = Math.sin(t / (59 + 13 * i) + i + initial)
    const air = s.reduced ? 0 : .55 * Math.sin(t / 23) + .08 * s.wind
    const position = (t * tracks[i] + s.age * (27 - 6 * i) + air + drift) % period
    const px = Math.floor(position)
    const dx = px + smooth(.11, .89, position - px)
    const cloud = b.sky(dark)
    ctx.globalAlpha = alpha * (.93 + .07 * weather)
    for (let x = dx - period; x < 640; x += period) {
      if (x <= -period) continue
      ctx.drawImage(cloud, x, b.top)
    }
  }
  ctx.imageSmoothingEnabled = false

  if (fadeSun > 0) {
    ctx.globalAlpha = alpha * fadeSun
    ctx.fillStyle = '#fff5bd'
    const widths = [2,3,4,5,5,5,5,5,4,3,2]
    for (let i = 0; i < widths.length; i++) {
      const w = widths[i]
      ctx.fillRect(sunX - w, sunY + i - 5, w * 2 + 1, 1)
    }
    ctx.fillStyle = '#ffe46d'
    ctx.fillRect(sunX - 11, sunY + 1, 7, 1)
    ctx.fillRect(sunX + 2, sunY + 2, 6, 1)
  }
  ctx.globalAlpha = alpha
  movingStar(ctx, s.shift, .18 + smooth(.16, .94, n) * .82, s.glow)
  ctx.restore()
}

/** Atmospheric scattering is local to the pass and fades with the last light. */
export function drawWarmAir(ctx: Ctx, s: Sky, xOffset: number) {
  const opacity = (1 - smooth(.07, .65, s.night)) * (.09 + .23 * s.glow)
  if (opacity <= 0) return
  const alpha = ctx.globalAlpha
  const map = vault ??= firmament()
  ctx.globalAlpha *= opacity
  ctx.drawImage(map.sun, 292 + xOffset, 104 + Math.round(s.night * 16))
  ctx.globalAlpha = alpha * s.glow * .78 * (1 - smooth(.08, .46, s.night))
  ctx.drawImage(map.afterlight, xOffset + 389, 177 + Math.round(s.night * 16))
  ctx.globalAlpha = alpha
}
