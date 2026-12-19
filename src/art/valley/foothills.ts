import type { Ctx, Sky } from '../types'
import { STAGE, WIDTH } from '../../game/map'
import { clamp, exposure, grain, mix, Print, roll, smooth } from './ink'
import { profile } from './range'

type Palette = readonly [number, number, number, number]
type Pair = { day: Print, night: Print }

const left = -128
const top = 142
const width = 896
const height = 218

const snowline = [
  -130,163, -64,168, -27,143, -10,154, 10,156, 30,164, 51,169,
  77,166, 110,180, 130,178, 160,183, 180,180, 196,184, 231,170,
  250,173, 282,168, 322,182, 351,178, 378,185, 401,183, 414,188,
  429,189, 442,193, 461,188, 475,187, 489,182, 507,181, 520,177,
  539,180, 556,172, 575,174, 604,162, 617,165, 658,149, 676,155,
  704,149, 735,165, 772,160,
]
const bluff = [
  -130,174, -95,178, -63,169, -39,175, 0,180, 55,182, 88,194,
  140,185, 165,193, 195,192, 236,184, 265,185, 275,178, 286,182,
  310,186, 326,193, 344,192, 365,198, 377,194, 394,190, 408,192,
  421,198, 444,200, 461,197, 480,199, 506,186, 522,185, 537,188,
  570,186, 601,171, 614,174, 638,168, 647,171, 675,167, 700,175,
  733,169, 771,175,
]
const pines = [
  -130,186, -86,200, -26,186, 4,195, 41,182, 75,193, 102,187,
  121,191, 154,200, 176,197, 201,207, 229,203, 264,189, 301,192,
  340,204, 360,202, 378,197, 397,201, 415,200, 443,206, 456,205,
  478,201, 490,196, 510,193, 530,194, 553,189, 565,188, 580,190,
  596,181, 610,181, 628,174, 643,170, 678,173, 700,186, 770,190,
]
const spur = [
  -130,204, -82,216, -51,208, -23,212, 2,203, 27,206, 66,201,
  83,213, 110,216, 126,204, 155,207, 204,220, 231,218, 262,215,
  281,208, 303,202, 321,207, 337,206, 369,214, 383,211, 406,211,
  426,215, 440,214, 451,219, 466,215, 489,206, 508,203, 534,199,
  551,194, 574,193, 597,184, 614,181, 634,184, 650,179, 708,183, 771,202,
]

/** Distant spruces form vertical combs at the crest and broken diagonal
 * light on the flanks. Color and brush scale change with distance. */
function hillside(p: Pair, contour: number[], depth: number, day: Palette, night: Palette) {
  const line = profile(contour, left, width)
  const rnd = roll(174867 + depth * 8221)
  const floor = [209,216,228,285][depth]
  for (let i = 0; i < width; i++) {
    const x = i + left
    const h = Math.round(line[i] + (grain(x / 7,6 + depth) - .5) * 2.2 + (rnd() - .5) * .9)
    const form = rnd()
    const tip = Math.round(form * form * (1.3 + depth * .8))
    const windward = x > 442 ? 1 : -1
    const exposure = grain(x / 28, 29 + depth)
    const slope = (line[Math.max(0,i - 9)] - line[Math.min(width - 1,i + 9)]) * windward
    const backlight = clamp(.31 + slope * .053 + (exposure - .5) * 1.2)
    const distance = smooth(226, 5, Math.abs(x - 447))
    for (let y = h - tip; y <= floor; y++) {
      const below = y - line[i]
      const v = y + Math.abs(x - 442) * .36
      const knots = grain(x * .073, v / 4 + depth * 28)
      const trees = grain(x / 2 + 3, y * .23)
      const sunward = below < 1 || (below < 13 && knots > .57 && trees > .56)
      const fleck = backlight * knots * (sunward ? .94 : .53) + (trees - .5) * .37
      const haze = smooth(1, 10 + depth * 3, below + knots * 3)
      const field = grain(x / 43, v / 5) * .28
      const striation = grain(x * .34, v * .13) * .17
      const shade = clamp(field + knots * .47 + trees * .36 + (form - .5) * .10 + .12 * rnd() - .16)
      const gold = fleck > .82 ? .77 : fleck > .64 ? .48 : 0
      const lilac = clamp(haze * (.42 - depth * .038) + distance * .14 + striation)
      const sun = mix(day[0], day[1], shade)
      const moon = mix(night[0], night[1], shade)
      p.day.dot(x,y,mix(mix(sun, day[2], lilac), day[3], gold))
      p.night.dot(x,y,mix(mix(moon, night[2], lilac), night[3], gold * .45))
    }
  }
}

// The tower and its lamps cease to be visible across the valley as the
// road rounds the near ridge. This uses the real route even at low parallax.
const towerLeft = 557
const towerTop = 178
function dome() {
  const p = {
    day: new Print(18, 11, towerLeft, towerTop),
    night: new Print(18, 11, towerLeft, towerTop),
  }
  const steps = [2,4,5,5,6,6,6]
  const x = 564
  for (let i = 0; i < 7; i++) {
    const y = 178 + i
    const r = steps[i]
    p.day.box(x - r,y,r * 2 + 1,1,0x342c59)
    p.night.box(x - r,y,r * 2 + 1,1,0x15163f)
    p.day.box(x - r,y,r + 1,1,i < 2 ? 0xffba7e : 0xac7087)
    p.night.box(x - r,y,r + 1,1,i < 2 ? 0x8f91bd : 0x656592)
    p.day.dot(x - r,y,i < 4 ? 0xffdb91 : 0xff9266)
    p.night.dot(x - r,y,0xaba3c6)
    if (i > 0) {
      p.day.box(x - Math.floor(i * .52), y, 2, 1, 0x372550)
      p.night.box(x - Math.floor(i * .52), y, 2, 1, 0x141334)
    }
  }
  for (const [sheet,day] of [[p.day,true],[p.night,false]] as const) {
    sheet.line(x + 1,178,x + 4,182,day ? 0xb27a96 : 0x4b5184)
    sheet.dot(x + 3,179,day ? 0xc58687 : 0x5b5a8e)
    sheet.box(x + 4,183,1,2,day ? 0x705a90 : 0x373b73)
    sheet.box(x - 7,185,15,1,day ? 0x2f2248 : 0x0f1639)
    sheet.box(x - 5,186,11,3,day ? 0x634163 : 0x22264d)
    sheet.box(x - 4,186,1,2,day ? 0xf59668 : 0x9883a3)
    sheet.box(x - 2,187,2,1,0xffb468)
    sheet.dot(x + 2,187,0xef7068)
    sheet.box(x + 6,187,5,2,day ? 0x58395c : 0x292859)
    sheet.box(x + 5,186,5,1,day ? 0xbb5864 : 0x694863)
  }
  return exposure(p.day.bake(), p.night.bake())
}

function farDomeVisibility(camera: number) {
  const approach = STAGE.ridge.min - WIDTH
  const beyond = STAGE.ridge.max + WIDTH * 3
  return 1 - smooth(approach - 400, approach, camera) + smooth(beyond, beyond + WIDTH, camera)
}

/** Broken sandstone bluffs and small ledges above the town. */
function outcrops(p: Pair) {
  const rnd = roll(107311)
  for (const ledge of [
    [257,191, 268,186, 284,188, 306,199, 323,207, 348,211],
    [312,210, 328,206, 356,213, 374,212, 391,219, 410,222],
    [484,205, 496,199, 513,194, 532,196, 544,193, 551,192],
    [522,216, 544,208, 559,198, 577,195, 586,193, 597,187, 617,186, 638,190],
    [576,216, 602,200, 624,198, 643,199, 672,188],
    [75,208, 98,199, 120,195, 149,204, 171,208],
  ]) {
    const start = ledge[0]
    const len = ledge[ledge.length-2] - start
    const ridge = profile(ledge,start,len)
    for (let i = 0; i < len; i++) {
      const x = i + start
      const edge = 1 - Math.abs(i * 2 / len - 1)
      const y0 = Math.round(ridge[i] + (grain(x/4,start) - .5) * 3)
      const face = grain(x * .22, start)
      const floor = y0 + Math.round((8 + grain(x*.12,82)*9) * Math.sqrt(edge))
      for (let y = y0; y < floor; y++) {
        const dy = y - y0
        const stratum = (x < 442 ? -1 : 1) * x * .27 + y
        const crack = grain(x * .32, stratum * .31)
        const vein = grain(x * .093, stratum * .45)
        const haze = smooth(0,6,floor - y)
        const stone = face * .3 + crack * .39 + vein * .23 + rnd() * .08
        if (stone < .42 || haze + rnd() < .88) continue
        const light = smooth(.32,.85,stone) * haze
        const rim = (dy === 0 || (dy < 3 && crack > .75)) && light > .52
        const rose = rim ? 0xb85564 : 0x774878
        const slate = rim ? 0x605576 : 0x403b69
        p.day.dot(x,y,mix(0x352654,rose,light))
        p.night.dot(x,y,mix(0x14173e,slate,light))
      }
      if (rnd() < .39) pine(p,x,y0,Math.round(1 + 3 * rnd()),0x33254d,0x161942,rnd)
    }
  }
}

const bends = [
  204,448, 206,453, 208,438, 210,435, 213,445, 215,446, 218,431,
  220,412, 222,408, 225,420, 230,438, 234,456, 238,465, 241,462,
  245,449, 250,426, 254,429, 259,446, 269,476, 280,448, 297,386,
]

/** Width and phase are in screen pixels, so specular marks stay on the water. */
const water = (() => {
  const rows: { x: number, y: number, half: number }[] = []
  for (let j = 0; j < bends.length - 2; j += 2) {
    const y0 = bends[j], x0 = bends[j + 1]
    const y1 = bends[j + 2], x1 = bends[j + 3]
    const p = j > 0 ? bends[j - 1] : x0
    const q = j < bends.length - 4 ? bends[j + 5] : x1
    for (let y = y0; y < y1; y++) {
      const f = (y - y0) / (y1 - y0)
      const x = .5 * (2 * x0 + f * (x1 - p + f * (2 * p - 5 * x0 + 4 * x1 - q + f * (3 * (x0 - x1) - p + q))))
      const tilt = Math.abs(x - (rows.at(-1)?.x ?? x0))
      const half = Math.max(tilt * .53, (.37 + Math.pow(y - 204, 1.78) * .006) * (1 + tilt * .30))
      rows.push({x,y,half})
    }
  }
  return rows
})()

function aspenRiver(p: Pair) {
  const rnd = roll(2229021)
  for (const { x, y, half } of water) {
    const wide = smooth(215,241,y)
    const h = Math.max(1, Math.round(half + (rnd() - .52) * 1.6))
    const glitter = grain(y * .31, 42)
    const mirror = grain(y * .74, 29)
    const bar = .29 * mirror + .21 * glitter
    const amber = Math.exp(-(((y - 215) / 5.5) ** 2))
    const glint = Math.exp(-(((y - 243) / 6.5) ** 2))
    const reflection = Math.sin(y * .86) * .21 + .3 * Math.cos(y * .19)
    for (let i = -h - 2; i <= h + 2; i++) {
      const margin = Math.abs(i / h)
      const point = x + i
      if (margin > 1.02) {
        if (rnd() > .32) {
          p.day.dot(point, y, mix(0x42294d, 0x844265, rnd() * .78))
          p.night.dot(point, y, mix(0x1c1c42, 0x3d3267, rnd() * .7))
        }
        continue
      }
      const lane = smooth(.9,.02,Math.abs(i / h - reflection))
      const a = clamp(bar + rnd() * .13 - margin * .16 + .49 * amber +
        lane * (.12 + .42 * glint + wide * .045) - smooth(259, 274, y) * .39)
      const edge = mix(0x6d4475,0xb64267,wide)
      const wash = a < .52 ? mix(edge,0xff744b,a * 1.92) : mix(0xff744b,0xffeb8a,(a - .52) * 2.08)
      p.day.dot(point,y,mix(wash,0xab4183,smooth(.77,1,margin) * .32))
      p.night.dot(point,y,mix(0x36396d,0xe3c0ba,a * .93))
    }
  }
}

function village(p: Pair) {
  const rnd = roll(2319836)
  function laneway(x1: number, y1: number, x2: number, y2: number, density: number, strength: number) {
    const len = x2 - x1
    for (let dx = 0; dx <= len; dx++) {
      if (rnd() > density) continue
      const x = x1 + dx, y = Math.round(y1 + (y2 - y1) * (dx / len) + (rnd() - .5) * 2.8)
      const hue = rnd()
      const tint = hue > .82 ? 0xffeb9c : hue > .37 ? 0xffb244 : 0xff7858
      const warm = mix(0x794569, tint, strength * (.44 + rnd() * .65))
      const cool = mix(0x3e3662, tint, strength * (.6 + rnd() * .56))
      p.day.dot(x, y, warm)
      p.night.dot(x, y, cool)
    }
  }
  laneway(348,218,411,224,.29,.54)
  laneway(373,215,417,219,.32,.49)
  laneway(446,213,489,214,.64,.68)
  laneway(455,218,482,216,.53,.7)
  laneway(508,211,537,205,.36,.67)
  laneway(526,214,618,239,.49,.75)
  laneway(584,224,606,212,.38,.67)
  laneway(541,198,556,190,.24,.52)
  laneway(540,198,553,200,.29,.54)
  laneway(516,208,554,200,.25,.51)
  laneway(491,215,550,224,.6,.75)
  laneway(324,214,387,228,.34,.62)
  laneway(164,221,238,225,.32,.64)
  laneway(56,202,119,211,.21,.49)

  for (let j = 0; j < 85; j++) {
    const x = Math.round(458 + (rnd() + rnd()) * 34)
    const y = Math.round(210 + rnd() * 8 + (x - 491) * .04)
    const h = Math.round(1 + rnd() * 1.7)
    const w = Math.round(2 + rnd() * 3)
    const color = rnd() < .43 ? 0x523459 : 0x392d54
    p.day.box(x,y - h,w,h,color)
    p.night.box(x,y - h,w,h,0x141639)
    p.day.box(x,y - h - 1,w,1,0x653859)
    p.night.box(x,y - h - 1,w,1,0x232348)
    const hue = rnd()
    const lamp = hue > .76 ? 0xffcd5d : hue > .34 ? 0xf4854b : 0xba5264
    p.day.dot(x + 1,y - 1,lamp)
    p.night.dot(x + 1,y - 1,mix(lamp,0xffdf8a,.33))
    if (w >= 4) {
      p.day.dot(x + w - 1,y - 1,mix(0x543156,lamp,.65))
      p.night.dot(x + w - 1,y - 1,lamp)
    }
  }
  // The bell tower and a narrow cupola make the settlement legible at this scale.
  for (const x of [474,497]) {
    const y = x === 474 ? 212 : 213
    const h = x === 474 ? 4 : 6
    for (const [plate,day] of [[p.day,true],[p.night,false]] as const) {
      const roof = day ? 0x342449 : 0x12173a
      plate.box(x - 1, y - h, 3, h + 1, roof)
      plate.box(x,y - h - 3,1,3,roof)
      plate.box(x,y - h + 1,1,2,0xffb447)
      plate.dot(x,y - h + 1,0xffe58b)
      plate.dot(x,y,0xf58a4d)
    }
  }
  laneway(448,214,530,218,.68,.93)
  laneway(463,214,510,215,.86,1)
  laneway(479,216,542,221,.42,.92)
  // A short trestle just beyond the bend.
  for (const [sheet,day] of [[p.day,true],[p.night,false]] as const) {
    const beams = day ? 0x3b264b : 0x171535
    sheet.box(422,231,30,1,beams)
    sheet.box(435,231,1,2,beams)
    sheet.box(441,231,1,3,beams)
    sheet.dot(431,230,0xd9675b)
    sheet.dot(443,230,0xffae52)
    sheet.dot(449,230,0xfe9c54)
  }
}

function pine(p: Pair, x: number, y: number, h: number, day: number, night: number, rnd: () => number) {
  const w = .12 + rnd() * .13
  const side = x < 442 ? 1 : -1
  const sideLit = rnd() * .62 + .38
  const light = mix(day, 0xc06868, .16 * sideLit)
  const blue = mix(night, 0x62689b, .13 * sideLit)
  p.day.box(x,y - h,1,h,day)
  p.night.box(x,y - h,1,h,night)
  for (let i = 1; i < h; i++) {
    const span = Math.round(i * w * (.5 + rnd() * .64))
    const s = Math.round(span * (.5 + rnd() * .76))
    p.day.box(x - s,y - h + i,span + s + 1,1,day)
    p.night.box(x - s,y - h + i,span + s + 1,1,night)
    if (rnd() < .27) {
      const u = x + (side === 1 ? span : -s)
      p.day.dot(u,y - h + i,light)
      p.night.dot(u,y - h + i,blue)
    }
  }
}

function forest(p: Pair, first: number, last: number) {
  const rnd = roll(71853 + first * 121)
  const day = [0x3b2b53,0x33274d,0x282043,0x211b3a,0x18152e,0x14122c]
  const night = [0x22224b,0x1d1a45,0x18183b,0x121334,0x0e122d,0x0c0f26]
  for (let j = first; j <= last; j++) {
    const spread = 3 + j * 3
    const floor = 230 + j * 14
    const rate = .94 + j * .31
    for (let i = 0; i < width; i++) {
      const x = i + left
      const valley = smooth(137, 16, Math.abs(x - 458))
      const fold = (grain(x / 62, j * 11) - .5) * 31 + (grain(x / 22, j * 15) - .5) * 7
      const y = Math.round(floor + fold + valley * (14 + j * 2) - 13 * smooth(127,247,Math.abs(x - 414)))
      p.day.box(x,y,1,52,day[j])
      p.night.box(x,y,1,52,night[j])
      if (rnd() > 1 / rate) continue
      const h = 1 + Math.round(spread * (.16 + rnd() * .92))
      const c = mix(day[j],0x723760,.22 * rnd())
      const ink = mix(night[j],0x554274,.16 * rnd())
      pine(p,x,y,h,c,ink,rnd)
    }
  }
}

// Carefully placed screens of trees interrupt the water at bends.
function banks(p: Pair) {
  const rnd = roll(528215)
  for (const [start, end, y0, h] of [
    [384,407,221,3], [406,434,235,5], [469,511,244,6],
    [440,449,239,4], [468,477,239,5], [428,440,246,6],
    [396,424,253,6], [452,486,258,8], [470,509,265,9],
    [363,415,269,8], [399,449,279,14], [442,489,284,17],
  ]) {
    for (let x = start; x < end; x += .72 + rnd() * 1.9) {
      const y = Math.round(y0 + (grain(x / 11, y0) - .56) * h * .67)
      const height = Math.round((.27 + rnd()) * h)
      const level = smooth(218,272,y)
      const c = mix(0x4e3056, 0x221c41, level + rnd() * .19)
      const moon = mix(0x27204b, 0x141638, level + rnd() * .13)
      p.day.box(x - 1,y - 1,3,2,c)
      p.night.box(x - 1,y - 1,3,2,moon)
      pine(p, x, y, height, c, moon, rnd)
    }
  }
}

function makeFoothills() {
  const p: Pair = {day:new Print(width,height,left,top),night:new Print(width,height,left,top)}
  hillside(p,snowline,0,[0x4a356a,0x855080,0xb6698c,0xff8d6a],[0x22244f,0x433b6e,0x695487,0x705893])
  hillside(p,bluff,1,[0x352756,0x604077,0x97618c,0xff876a],[0x1c2049,0x353365,0x534777,0x665381])
  hillside(p,pines,2,[0x2a214e,0x4a3369,0x8b547e,0xf0745f],[0x161b44,0x272855,0x3f3869,0x5b5181])
  hillside(p,spur,3,[0x221d43,0x412b5c,0x764775,0xd66361],[0x12163b,0x232047,0x343061,0x534573])
  outcrops(p)
  forest(p, 0, 2)
  aspenRiver(p)
  banks(p)
  village(p)
  forest(p, 3, 5)
  const halo = new Print(15,11,-7,-5)
  for (let y = -5; y < 6; y++) {
    for (let x = -7; x < 8; x++)
      halo.dot(x,y,0xff7438,.44 * Math.exp(-.108 * (x*x + y*y*2.2)))
  }
  return { land:exposure(p.day.bake(),p.night.bake()), dome:dome(), halo:halo.bake() }
}

// The dome used to face a single row of houses. More windows and the long
// switchback appear as the settlement grows, leaving the original lane intact.
const lamps = [
  [562,187,0], [497,208,0], [474,209,0], [460,215,0], [485,217,0], [513,212,0],
  [527,217,0], [432,230,0], [449,230,0], [367,221,0], [195,222,0],
  [551,193,1], [539,202,1], [528,206,1], [583,226,1], [576,228,1],
  [586,224,2], [592,220,2], [600,218,2], [603,215,2], [550,231,2],
  [413,229,3], [405,227,3], [396,228,3], [377,232,3], [354,230,3], [343,228,3],
] as const

let hills: ReturnType<typeof makeFoothills> | undefined
export function drawHills(ctx: Ctx, s: Sky, dx: number) {
  const p = hills ??= makeFoothills()
  const alpha = ctx.globalAlpha
  const shade = smooth(.025, .95, s.night)
  ctx.drawImage(p.land(shade), left + dx, top)
  const visibility = farDomeVisibility(s.camera)
  if (visibility > 0) {
    ctx.globalAlpha = alpha * visibility
    ctx.drawImage(p.dome(shade), towerLeft + dx, towerTop)
  }
  const t = s.reduced ? 0 : s.t
  ctx.fillStyle = s.night < .55 ? '#fff1a4' : '#cdb5fe'
  for (let j = 1; j < 56; j++) {
    if (j + 204 === 231) continue
    const {x,y,half} = water[j]
    const phase = Math.sin(t * .98 + j * .41)
    const offset = Math.round(x + dx + half * (.42 * phase + .16 * Math.sin(t * 1.6 + y)))
    const f = Math.sin(t * 1.2 + (s.reduced ? 0 : 1.6 * s.wind) + j * 82.3)
    const strength = (.4 + .38 * s.sustain) * smooth(-.25,.84,f)
    if (strength > .04) {
      ctx.globalAlpha = alpha * strength
      ctx.fillRect(offset, y, j < 19 ? 1 : 2 + Math.round(1 + phase + s.sustain), 1)
    }
  }
  for (const [x,y,age] of lamps) {
    if (s.age < age) continue
    const burn = .5 + .5 * Math.sin(t * .075 + (s.seed % 121) + x)
    const a = alpha * clamp(.32 + .25 * s.night + .56 * burn) * (y <= 193 ? visibility : 1)
    if (s.glow > 0) {
      ctx.globalAlpha = a * s.glow
      ctx.drawImage(p.halo, x + dx - 7,y - 5)
    }
    ctx.globalAlpha = a
    ctx.fillStyle = age < 2 ? '#ffda79' : '#ffe7a3'
    ctx.fillRect(x + dx,y,1,1)
  }
  if (s.age !== 0 && visibility > 0) {
    ctx.globalAlpha = alpha * visibility
    ctx.fillStyle = '#ff8764'
    ctx.fillRect(dx + 570,185,1,1)
    ctx.fillStyle = '#181431'
    ctx.fillRect(dx + 571,181,1,4)
    ctx.fillRect(dx + 548,197,2,2)
  }
  ctx.globalAlpha = alpha
}
