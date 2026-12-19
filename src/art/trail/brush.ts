/**
 * Small indexed-color studio for the trails. A plate is painted once and
 * retains a pair of opaque exposures. Its clear pixels let the valley through.
 * RGB values with the lamp bit retain their warmth at night.
 */
export const LAMP = 0x1000000
export const HONEY = 0x1ffbc59
export const FLAME = 0x1ffdf8c
export const INK = 0x160f25
export const VIOLET = 0x30213d

export class Random {
  constructor(private value: number) {}
  next(): number {
    let n = this.value = (this.value + 0x6d2b79f5) | 0
    n = Math.imul(n ^ n >>> 15, n | 1)
    n ^= n + Math.imul(n ^ n >>> 7, n | 61)
    return ((n ^ n >>> 14) >>> 0) / 4294967296
  }
  int(min: number, max: number) { return min + Math.floor((max - min + 1) * this.next()) }
  chance(p: number) { return this.next() < p }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)] }
  side() { return this.chance(.5) ? -1 : 1 }
}
export function mix(a: number, b: number, t: number): number {
  return (Math.round((a >> 16 & 255) * (1 - t) + (b >> 16 & 255) * t) << 16)
    | (Math.round((a >> 8 & 255) * (1 - t) + (b >> 8 & 255) * t) << 8)
    | Math.round((a & 255) * (1 - t) + (b & 255) * t)
}
export function tint(c: number, amount: number) {
  return mix(c, amount > 0 ? 0xffb165 : 0x180e2c, Math.abs(amount))
}

export interface Motif {
  kind: 'light' | 'weed' | 'flower' | 'rill' | 'eddy' | 'insect' | 'smoke' |
    'laundry' | 'ribbon' | 'bell' | 'needle' | 'leaf' | 'wisp' | 'sock' | 'pool'
  x: number
  y: number
  size: number
  phase: number
  color: number
}
export interface Image {
  sheet: HTMLCanvasElement
  top: number
  height: number
}

// Canvas backing stores can otherwise outlive evicted paintings until the
// next major collection. Retain just one reusable surface per plate width.
const spare=new Map<number,HTMLCanvasElement>()
const exposure=new Map<number,ImageData>()
export function releaseImage(image:Image) {
  const {sheet}=image
  const old=spare.get(sheet.width)
  if(old) old.width=0
  spare.set(sheet.width,sheet)
}

export class Plate {
  private pixels: Uint32Array
  private points: number[] = []
  readonly motions: Motif[] = []
  constructor(readonly w: number, readonly h: number) {
    this.pixels = new Uint32Array(w * h)
  }
  animate(kind: Motif['kind'], x: number, y: number, size: number, phase: number, color = 0) {
    this.motions.push({ kind, x: Math.round(x), y: Math.round(y), size, phase, color })
  }
  dot(x: number, y: number, c: number) {
    x = Math.round(x); y = Math.round(y)
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.pixels[y * this.w + x] = c
  }
  sample(x: number, y: number): number {
    x = Math.round(x); y = Math.round(y)
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return 0
    return this.pixels[y * this.w + x]
  }
  row(x: number, y: number, w: number, c: number) {
    x = Math.round(x); y = Math.round(y)
    const x0 = Math.max(0,x)
    const x1 = Math.min(this.w,x + Math.round(w))
    if (x1 <= x0 || y < 0 || y >= this.h) return
    const offset = y * this.w
    if (x1 - x0 < 8) {
      for (let i = x0; i < x1; ++i) this.pixels[offset + i] = c
    } else this.pixels.fill(c, offset + x0, offset + x1)
  }
  rect(x: number, y: number, w: number, h: number, c: number) {
    x = Math.round(x); y = Math.round(y)
    const x0 = Math.max(0,x), x1 = Math.min(this.w,x + Math.round(w))
    const y1 = Math.min(this.h, y + Math.round(h))
    if (x1 <= x0) return
    for (let v = Math.max(0,y); v < y1; ++v) {
      if (x1 - x0 <= 8) {
        for (let u = x0; u < x1; ++u) this.pixels[v * this.w + u] = c
      } else this.pixels.fill(c, v * this.w + x0, v * this.w + x1)
    }
  }
  line(x: number, y: number, u: number, v: number, c: number) {
    x = Math.round(x); y = Math.round(y); u = Math.round(u); v = Math.round(v)
    const dx = Math.abs(u - x), dy = -Math.abs(v - y)
    const sx = x < u ? 1 : -1, sy = y < v ? 1 : -1
    let err = dx + dy
    for (;;) {
      if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.pixels[y * this.w + x] = c
      if (x === u && y === v) break
      const e = 2 * err
      if (e >= dy) { err += dy; x += sx }
      if (e <= dx) { err += dx; y += sy }
    }
  }
  loop(c: number, ...xy: number[]) {
    for (let i = 2; i < xy.length; i += 2) this.line(xy[i-2],xy[i-1],xy[i],xy[i+1],c)
  }
  poly(c: number, ...xy: number[]) {
    let lo = this.h, hi = -1
    for (let i = 1; i < xy.length; i += 2) {
      lo = Math.min(lo, Math.ceil(xy[i]))
      hi = Math.max(hi, Math.floor(xy[i]))
    }
    const q = this.points
    for (let y = Math.max(0,lo); y <= Math.min(this.h-1,hi); ++y) {
      q.length = 0
      for (let i = 0, j = xy.length - 2; i < xy.length; j = i, i += 2) {
        const a = xy[i+1], b = xy[j+1]
        if ((a > y) !== (b > y)) {
          const px = Math.round(xy[j] + (xy[i]-xy[j])*(y-b)/(a-b))
          let k = q.length
          while (k > 0 && px < q[k-1]) { q[k] = q[k-1]; --k }
          q[k] = px
        }
      }
      for (let i=1; i < q.length; i += 2) this.row(q[i-1], y, q[i]-q[i-1]+1, c)
    }
  }
  oval(x: number, y: number, rx: number, ry: number, c: number) {
    x = Math.round(x); y = Math.round(y); ry = Math.max(1,Math.round(ry))
    for (let dy = -ry; dy <= ry; ++dy) {
      const w = Math.round(rx * Math.sqrt(1 - (dy/ry) ** 2))
      this.row(x-w, y+dy, w*2 + 1, c)
    }
  }
  expose(): Image {
    const buf = this.pixels
    let lo = 0, hi = buf.length - 1
    while (!buf[lo] && lo < hi) lo++
    while (!buf[hi] && hi > lo) hi--
    const top = Math.floor(lo / this.w), height = Math.floor(hi / this.w) + 1 - top
    let sheet=spare.get(this.w)
    if(sheet) {
      spare.delete(this.w)
      if(sheet.height<height*2) sheet.height=height*2
    } else {
      sheet=document.createElement('canvas')
      sheet.width=this.w;sheet.height=height*2
    }
    const ctx = sheet.getContext('2d')!
    let image=exposure.get(this.w)
    if(!image || image.height<height*2) {
      image=ctx.createImageData(this.w,this.h*2)
      exposure.set(this.w,image)
    }
    const rgba = image.data, length = this.w * height
    rgba.fill(0,0,length*8)
    for (let i = 0; i < length; ++i) {
      const c = buf[top * this.w + i]
      if (!c) continue
      const p = i * 4, q = (i + length) * 4
      const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255
      rgba[p] = r; rgba[p+1] = g; rgba[p+2] = b; rgba[p+3] = 255
      if (c & LAMP) {
        rgba[q] = r; rgba[q+1] = g; rgba[q+2] = b
      } else {
        rgba[q] = .35*r + .04*g + 1
        rgba[q+1] = .46*g + .045*r + 4
        rgba[q+2] = .56*b + .18*r + 13
      }
      rgba[q+3] = 255
    }
    ctx.putImageData(image,0,0,0,0,this.w,height*2)
    return { sheet, height, top }
  }
}
