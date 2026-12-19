import type { Ctx, Sky } from '../types'
import { clamp, exposure, grain, mix, Print, roll, smooth } from './ink'

const left = -96
const top = 104
const width = 832
const height = 110

// The sun sets through the saddle between the long western arête and the
// double shoulder of the high peak. Coordinates stay the same in every year.
const crest = [
  -98,151, -77,139, -71,141, -55,130, -48,135, -26,116, -14,129, -9,125,
  10,139, 17,138, 24,132, 30,135, 38,126, 59,142, 65,138, 72,145,
  81,147, 94,139, 107,151, 114,149, 123,156, 135,158, 153,169, 166,167,
  177,168, 190,156, 194,159, 202,151, 210,157, 218,145, 234,157, 240,155,
  247,159, 256,148, 264,152, 275,139, 289,150, 296,148, 308,159, 319,157,
  326,159, 338,151, 345,160, 354,164, 363,160, 373,167, 384,170, 394,164,
  402,168, 408,168, 417,174, 422,173, 431,178, 436,179, 439,181, 445,181,
  449,179, 459,176, 465,171, 469,172, 477,164, 484,167, 493,161, 498,164,
  506,156, 510,158, 516,151, 522,154, 533,145, 540,147, 546,154, 555,150,
  563,144, 569,146, 573,141, 580,140, 588,131, 592,133, 604,122, 609,127,
  614,126, 621,134, 627,139, 633,132, 649,143, 654,141, 665,150, 677,143,
  697,147, 707,137, 715,146, 722,142, 738,151,
]

export function profile(points: readonly number[], from: number, length: number) {
  let k = 0
  const line = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const x = i + from
    while (k < points.length - 4 && x > points[k + 2]) k += 2
    const t = clamp((x - points[k]) / (points[k + 2] - points[k]))
    line[i] = points[k + 1] * (1 - t) + points[k + 3] * t
  }
  return line
}

/** Painted planes, snow gullies and warm cornices. An eroded edge is applied
 * when the mask is developed. Keep some large areas of shadow uninterrupted. */
function geology() {
  const label = new Uint8Array(width * height)
  function plane(tone: number, ...xy: number[]) {
    let y0 = top + height
    let y1 = top
    for (let j = 1; j < xy.length; j += 2) {
      y0 = Math.min(y0, xy[j])
      y1 = Math.max(y1, xy[j])
    }
    const edges: number[] = []
    for (let y = y0; y <= y1; y++) {
      edges.length = 0
      for (let a = xy.length - 2, b = 0; b < xy.length; a = b, b += 2) {
        const start = xy[a + 1]
        const end = xy[b + 1]
        if ((start > y) !== (end > y)) {
          edges.push(xy[a] + (y - start) / (end - start) * (xy[b] - xy[a]))
        }
      }
      edges.sort((a,b) => a - b)
      const off = (y - top) * width - left
      for (let j = 1; j < edges.length; j += 2) {
        label.fill(tone, off + Math.round(edges[j - 1]), off + Math.round(edges[j]) + 1)
      }
    }
  }

  // Frost crescent on the two northern summits.
  plane(1,604,122, 618,140, 627,155, 632,165, 598,165, 603,150, 598,146, 603,136)
  plane(3,604,122, 599,137, 588,145, 584,147, 577,159, 565,167, 575,148, 589,139)
  plane(5,604,122, 601,131, 598,130, 588,142, 581,144, 568,163, 570,153, 579,140)
  plane(7,604,122, 602,127, 595,131, 587,143, 581,145, 588,133)
  plane(6,601,130, 594,142, 586,145, 582,151, 591,140)
  plane(4,606,125, 610,130, 612,142, 609,139, 606,130, 605,137, 604,131)
  plane(2,613,126, 626,141, 630,148, 620,144)
  plane(4,615,128, 619,142, 613,137, 615,135, 612,127)
  plane(3,631,131, 648,148, 644,148, 638,142, 632,154, 626,157)
  plane(4,633,132, 634,144, 629,143, 626,151, 620,157, 624,142)
  plane(4,599,143, 594,155, 585,158, 583,164, 555,170, 550,176, 540,173, 549,163, 563,161, 572,158, 588,156)
  plane(5,598,145, 594,151, 582,159, 569,163, 577,158)
  plane(1,620,139, 643,159, 623,165, 607,161, 596,164, 612,147)
  plane(6,619,140, 616,148, 609,151, 608,154, 600,155, 590,162, 593,156, 602,152)
  plane(7,616,143, 608,150, 601,153, 607,148)
  plane(4,619,141, 622,154, 620,152, 619,156, 617,154, 616,151, 611,156, 612,151)
  plane(1,589,158, 567,179, 549,181, 562,174, 568,170, 583,161)
  plane(3,587,156, 579,165, 553,177, 567,167)
  plane(3,590,152, 587,160, 575,169, 568,169, 571,166, 582,161)
  plane(4,616,136, 618,143, 612,149, 610,148, 615,142)
  plane(5,612,145, 609,150, 600,155, 593,157, 601,151)
  plane(7,614,144, 609,148, 606,149, 612,144)
  plane(6,600,149, 596,153, 582,161, 594,151)
  plane(2,626,139, 632,151, 657,161, 640,159, 624,149)
  plane(4,631,143, 648,153, 640,151, 631,147)
  plane(5,588,132, 581,142, 572,147, 565,156, 567,148, 581,137)
  plane(6,579,139, 569,150, 570,144)
  plane(1,562,145, 561,157, 553,168, 538,171, 534,164, 547,158)
  plane(4,572,143, 561,161, 544,165, 538,163, 555,158, 565,150)
  plane(5,569,146, 560,156, 544,161, 555,156, 562,154)
  plane(1,534,144, 535,155, 548,165, 542,176, 516,172, 525,167, 530,158)
  plane(3,533,145, 529,160, 515,171, 500,173, 519,158)
  plane(6,533,145, 528,156, 522,159, 522,162, 509,169, 516,159)
  plane(4,535,146, 547,160, 538,156, 535,155)
  plane(4,531,160, 529,168, 513,172, 518,169)
  plane(5,526,162, 514,172, 496,178, 505,172)
  plane(4,550,159, 543,166, 540,164, 531,168, 534,162, 540,162)
  plane(5,534,157, 528,165, 519,169, 527,163)
  plane(1,499,166, 511,173, 501,179, 494,178, 474,184, 482,175)
  plane(5,510,155, 496,172, 488,174, 499,167)

  // The other side of the pass catches the same light from the right.
  plane(1,345,160, 351,168, 327,176, 319,172, 334,160, 338,150)
  plane(4,331,157, 330,165, 316,172, 300,170, 305,166, 310,167, 321,160)
  plane(3,338,151, 342,167, 359,175, 369,175, 358,169)
  plane(6,338,151, 349,161, 349,165, 364,171, 352,169, 339,158)
  plane(5,362,160, 379,171, 366,168)
  plane(1,393,164, 391,177, 365,178, 386,167)
  plane(4,363,164, 370,170, 378,171, 384,176, 389,169, 386,178, 366,174, 352,169)
  plane(4,349,162, 359,168, 361,174, 357,171, 355,167)
  plane(3,335,163, 343,165, 354,173, 358,178, 343,168)
  plane(4,337,154, 334,163, 328,166, 331,161)
  plane(6,394,164, 407,176, 395,170)
  plane(5,400,172, 420,177, 423,182, 412,177)
  plane(1,275,140, 271,155, 260,169, 241,171, 249,159, 264,153)
  plane(4,275,138, 270,152, 266,153, 260,162, 236,168, 249,159, 256,160)
  plane(5,275,139, 291,152, 306,156, 290,157, 283,153, 279,148)
  plane(6,275,139, 293,154, 288,153, 278,146)
  plane(1,215,150, 205,172, 180,170, 195,157)
  plane(4,218,144, 213,154, 208,157, 198,168, 202,160)
  plane(6,218,145, 236,158, 227,156, 222,152)
  plane(3,38,126, 67,146, 81,169, 46,156, 33,144)
  plane(4,38,125, 37,138, 29,145, 26,151, 9,161, 14,152, 21,148, 32,136)
  plane(6,39,125, 59,143, 55,146, 44,142)
  plane(7,40,128, 56,140, 49,139, 43,134)
  plane(5,65,139, 76,149, 94,160, 74,153)
  plane(4,90,143, 84,158, 73,161, 77,156)
  plane(1,-26,116, -32,146, -46,155, -67,157, -44,130)
  plane(6,-26,115, -17,124, -13,135, -8,133, 8,145, -14,136, -21,132)
  plane(7,-24,118, -10,133, -19,130)
  plane(4,-26,116, -38,144, -38,136, -54,145, -48,136)
  return label
}

function range() {
  const silhouette = profile(crest, left, width)
  const labels = geology()
  const day = new Print(width, height, left, top)
  const night = new Print(width, height, left, top)
  const rnd = roll(908013)
  const rock = [0x513969,0x2b2357,0x41346a,0x70436e,0x916eaa,0xe77880,0xff8849,0xffdc6c]
  const ice = [0x28315e,0x141c46,0x202951,0x313662,0x4b5688,0x635f93,0x7a6a9b,0x9685ae]
  for (let i = 0; i < width; i++) {
    const x = i + left
    const d = Math.abs(x - 442)
    const edge = silhouette[i]
    const h = Math.round(edge + ((grain(x * .41, 0) - .5) * 3 + (rnd() - .5) * 1.25) * smooth(5,45,d))
    const facing = x < 442 ? -1 : 1
    const light = (silhouette[Math.max(0,i - 2)] - silhouette[Math.min(i + 2,width - 1)]) * facing
    const distance = .46 * smooth(151, 6, d) + .11 * smooth(150, 183, edge)
    for (let y = h; y < top + height; y++) {
      const depth = y - h
      const fall = smooth(6, 37, depth)
      const u = Math.abs(x - 442) + (y - 164) * .8
      const boulder = grain(u * .17, y * .115)
      const rockfall = grain(u * .47, y * .25)
      const gravel = rnd()
      const shadow = boulder * .52 + rockfall * .34 + gravel * .14
      const sampleX = i + Math.round((rockfall - .5) * 3 + gravel - .5)
      const sampleY = y + Math.round((boulder - .5) * 3 + (gravel - .5) * 2)
      let v = labels[sampleX + (sampleY - top) * width]
      if (!v) {
        v = shadow < .38 ? 1 : shadow < .59 ? 2 : 3
        if (shadow > .65 && (depth < 7 || y < 150)) v = 4
        if (shadow > .69 && light > 1 && depth < 11) v = 5
      } else if (v > 3 && shadow < .32) {
        v = 2
      } else if (v < 4 && shadow > .65) {
        v = 4
      } else if (v > 1 && shadow < .44) {
        v = v - 1
      }
      if (depth < 2 && light > 1.9 && (depth === 0 || shadow > .53)) v = light > 2.9 ? 7 : 6
      if (depth === 0 && light < -1.6 && gravel < .61) v = 4
      const haze = clamp(distance + fall * .34 + smooth(164,200,y) * .16)
      const rose = mix(0x995b89, 0xca596f, smooth(.18, .65, distance))
      day.dot(x, y, mix(rock[v], rose, haze))
      night.dot(x, y, mix(ice[v], 0x67517f, haze * .68))
    }
  }
  return exposure(day.bake(), night.bake())
}

let rock: ReturnType<typeof range> | undefined

export function drawRange(ctx: Ctx, s: Sky, dx: number) {
  const mountains = rock ??= range()
  const shade = smooth(.06, .94, s.night)
  ctx.drawImage(mountains(shade), dx + left, top)
}
