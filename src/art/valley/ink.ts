/** Tiny raster tools for painting cached, integer-pixel scenery. RGB is 0xRRGGBB. */
export const clamp = (x: number) => Math.max(0, Math.min(x, 1))
export function smooth(from: number, to: number, x: number): number {
  const a = clamp((x - from) / (to - from))
  return a * a * (3 - 2 * a)
}

export function mix(a: number, b: number, t: number): number {
  if (t <= 0) return a
  if (t >= 1) return b
  const f = 1 - t
  return ((((a >> 16) * f + (b >> 16) * t) + .5) << 16) |
    ((((a >> 8 & 255) * f + (b >> 8 & 255) * t) + .5) << 8) |
    (((a & 255) * f + (b & 255) * t) + .5)
}

export function roll(s: number) {
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

// Bilinear value noise. Hard thresholds give little clusters of related pixels.
const ink = Float32Array.from({ length: 256 * 256 }, roll(19971113))
export function grain(u: number, v: number): number {
  const i = Math.floor(u)
  const j = Math.floor(v)
  const x = u - i
  const y = v - j
  const k = (i & 255) + ((j & 255) << 8)
  const r = ((i + 1) & 255) + ((j & 255) << 8)
  const a = ink[k] + x * (ink[r] - ink[k])
  const b = ink[(k + 256) & 65535] + x * (ink[(r + 256) & 65535] - ink[(k + 256) & 65535])
  return a + y * (b - a)
}

export class Print {
  private rgba: Uint8ClampedArray
  private pixels: ImageData
  constructor(readonly w: number, readonly h: number, readonly left = 0, readonly top = 0) {
    this.pixels = new ImageData(w, h)
    this.rgba = this.pixels.data
  }

  dot(x: number, y: number, rgb: number, alpha = 1): void {
    x = Math.round(x) - this.left
    y = Math.round(y) - this.top
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = (x + this.w * y) * 4
    this.rgba[i] = rgb >> 16
    this.rgba[i + 1] = (rgb >> 8) & 255
    this.rgba[i + 2] = rgb & 255
    this.rgba[i + 3] = alpha * 255
  }

  box(x: number, y: number, w: number, h: number, rgb: number): void {
    for (let v = 0; v < h; v++)
      for (let u = 0; u < w; u++) this.dot(x + u, y + v, rgb)
  }

  line(x0: number, y0: number, x1: number, y1: number, rgb: number): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= n; i++) this.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, rgb)
  }

  bake(): HTMLCanvasElement {
    const c = document.createElement('canvas')
    c.width = this.w
    c.height = this.h
    c.getContext('2d')!.putImageData(this.pixels, 0, 0)
    return c
  }
}

/** Keep only the current twilight mix. Alpha has 256 levels, and dusk
 * can last minutes. The two endpoints need no additional canvas. */
export function exposure(day: HTMLCanvasElement, night: HTMLCanvasElement, translucent = false) {
  let plate: CanvasRenderingContext2D | undefined
  let previous = -1
  return (amount: number): HTMLCanvasElement => {
    const opacity = Math.round(255 * amount)
    if (opacity <= 0) return day
    if (opacity >= 255) return night
    if (!plate) {
      const canvas = document.createElement('canvas')
      canvas.width = day.width
      canvas.height = day.height
      plate = canvas.getContext('2d')!
    }
    if (previous !== opacity) {
      previous = opacity
      plate.clearRect(0, 0, day.width, day.height)
      plate.globalAlpha = translucent ? 1 - opacity / 255 : 1
      plate.drawImage(day, 0, 0)
      plate.globalAlpha = opacity / 255
      plate.drawImage(night, 0, 0)
    }
    return plate.canvas
  }
}

export function ramp(stops: readonly (readonly [number, number])[], y: number): number {
  for (let j = 1; j < stops.length; j++) {
    const [v1, c1] = stops[j]
    if (y <= v1) {
      const [v0, c0] = stops[j - 1]
      return mix(c0, c1, (y - v0) / (v1 - v0))
    }
  }
  return stops[stops.length - 1][1]
}
