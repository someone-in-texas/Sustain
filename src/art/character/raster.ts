/**
 * Small integer raster for the people. Every edge ends on the same grid as
 * the floor and keys, including the line around a turning head. No costumes
 * or layers are scaled to get the younger ages.
 */
export type Swatch = number
export type Point = [number, number]
export const W = 160, H = 174, LEFT = 80, FLOOR = 170
export const TAU = Math.PI * 2
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sat = (x: number) => Math.max(0, Math.min(1, x))
export const ramp = (from: number, to: number, x: number) => {
  const t = sat((x - from) / (to - from))
  return (3 - 2 * t) * t * t
}
export const cross = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

/** Coordinates in this file are in the character's own space with their
 * floor at zero. Portrait and shoes use one extra local transform. */
export class Ink {
  readonly pixels = new Uint32Array(W * H)
  private tx = LEFT
  private ty = FLOOR
  private c = 1
  private s = 0
  private readonly xx = new Int16Array(96)
  private readonly yy = new Int16Array(96)
  private readonly row = new Float64Array(96)

  at(x = 0, y = 0, angle = 0) {
    this.tx = LEFT + Math.round(x)
    this.ty = FLOOR + Math.round(y)
    this.c = Math.cos(angle)
    this.s = Math.sin(angle)
  }
  private set(x: number, y: number, color: Swatch) {
    if (x >= 0 && y >= 0 && x < W && y < H) this.pixels[y * W + x] = color
  }
  private edge(x: number, y: number, u: number, v: number, color: Swatch) {
    if (!Number.isFinite(x+y+u+v)) return
    const dx = Math.abs(u - x), dy = -Math.abs(v - y)
    const sx = x < u ? 1 : -1, sy = y < v ? 1 : -1
    let error = dx + dy
    for (;;) {
      this.set(x, y, color)
      if (x === u && y === v) break
      const e = 2 * error
      if (e >= dy) { error += dy; x += sx }
      if (e <= dx) { error += dx; y += sy }
    }
  }
  dot(color: Swatch, ...xy: number[]) {
    for (let i = 0; i < xy.length; i += 2) {
      const x = xy[i], y = xy[i + 1]
      this.set(this.tx + Math.round(x * this.c - y * this.s), this.ty + Math.round(y * this.c + x * this.s), color)
    }
  }
  line(color: Swatch, ...xy: number[]) {
    let u = 0, v = 0
    for (let i = 0; i < xy.length; i += 2) {
      const a = xy[i], b = xy[i + 1]
      const x = this.tx + Math.round(a * this.c - b * this.s)
      const y = this.ty + Math.round(b * this.c + a * this.s)
      if (i) this.edge(u, v, x, y, color)
      u = x
      v = y
    }
  }
  /** Closed polygon, fill to the center of each boundary pixel. */
  fill(color: Swatch, ...xy: number[]) {
    const n = xy.length / 2
    const { xx, yy, row, pixels } = this
    let top = H, bottom = -1
    for (let i = 0; i < n; i++) {
      const a = xy[2 * i], b = xy[2 * i + 1]
      xx[i] = this.tx + Math.round(a * this.c - b * this.s)
      const y = yy[i] = this.ty + Math.round(b * this.c + a * this.s)
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
    for (let y = Math.max(0, top); y < bottom && y < H; y++) {
      let count = 0
      for (let i = 0, prev = n - 1; i < n; prev = i++) {
        if ((yy[i] > y) === (yy[prev] > y)) continue
        const x = xx[i] + (xx[prev] - xx[i]) * (y - yy[i]) / (yy[prev] - yy[i])
        let k = count++
        while (k && row[k - 1] > x) { row[k] = row[k - 1]; k-- }
        row[k] = x
      }
      const off = y * W
      for (let k = 1; k < count; k += 2) {
        const l = Math.max(0, Math.ceil(row[k - 1]))
        const r = Math.min(W - 1, Math.floor(row[k]))
        for (let x = l; x <= r; x++) pixels[off + x] = color
      }
    }
    for (let i = 0, prev = n - 1; i < n; prev = i++) this.edge(xx[i], yy[i], xx[prev], yy[prev], color)
  }
  spot(color: Swatch, x: number, y: number, rx: number, ry = rx) {
    x = this.tx + Math.round(x)
    y = this.ty + Math.round(y)
    for (let j = -Math.floor(ry); j <= ry; j++) {
      if (y + j < 0 || y + j >= H) continue
      const w = Math.round(rx * Math.sqrt(1 - j * j / (ry + 0.35) ** 2))
      const off = (y + j) * W
      for (let i = Math.max(x - w, 0); i <= Math.min(x + w, W - 1); i++) this.pixels[off + i] = color
    }
  }
  /** Two circles with a tapered bridge. Dress layers, not the outline,
   * determine which part of the joint is into shadow. */
  band(color: Swatch, a: Point, b: Point, start: number, end = start) {
    const ax = a[0], ay = a[1], bx = b[0], by = b[1]
    const size = Math.hypot(ax - bx, ay - by) || 1
    const u = (by - ay) / size, v = (ax - bx) / size
    this.fill(color, ax + start * u, ay + start * v, bx + end * u, by + end * v,
      bx - end * u, by - end * v, ax - start * u, ay - start * v)
    this.spot(color, ax, ay, start)
    this.spot(color, bx, by, end)
  }
}
