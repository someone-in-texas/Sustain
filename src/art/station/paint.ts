/**
 * A few small brushes for the station. All paths are rasterised on the stage's
 * integer grid. Cache the pigment separately so each object can be lit
 * from different years without recording or copying a whole scene.
 */
import type { Ctx, Light, Station } from '../types'

export const { floor, round, max, min, abs, sin, cos, sqrt, PI } = Math
export type Color = string | CanvasGradient

export function dice(seed: number) {
  return (n = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed * 2.3283064365386963e-10 * n
  }
}

type Stamp = (x:number,y:number,w:number,h:number,color:Color)=>void
const solids = new Map<string,number>()

// The pines and creepers are mostly individual opaque needles and leaf tips.
// Write those pigments in one pass instead of submitting 100,000 canvas calls.
function pixels(image:ImageData, left:number,top:number): Stamp {
  const {width,height}=image
  const data=new Uint32Array(image.data.buffer)
  const rgba=new Uint8ClampedArray(4), packed=new Uint32Array(rgba.buffer)
  rgba[3]=255
  return (x,y,w,h,c)=>{
    x-=left
    y-=top
    if(x>=width || y>=height || x+w<=0 || y+h<=0) return
    let color=solids.get(c as string)
    if(color===undefined) {
      if(typeof c!=='string'||c.length!==7) throw new Error('Opaque pigments required for foliage')
      const v=parseInt(c.slice(1),16)
      rgba[0]=v>>>16
      rgba[1]=v>>>8&255
      rgba[2]=v&255
      color=packed[0]
      solids.set(c,color)
    }
    const endY=min(height,y+h), endX=min(width,x+w)
    for(let v=max(0,y);v<endY;v++) {
      for(let u=max(0,x);u<endX;u++) data[v*width+u]=color
    }
  }
}

export function ink(ctx: Ctx, stamp?:Stamp) {
  function r(x: number, y: number, w: number, h: number, c: Color) {
    if(stamp) stamp(round(x),round(y),round(w),round(h),c)
    else {
      ctx.fillStyle = c
      ctx.fillRect(round(x), round(y), round(w), round(h))
    }
  }
  function p(x: number, y: number, c: Color) { r(x, y, 1, 1, c) }
  function l(x: number, y: number, X: number, Y: number, c: Color, w = 1, h = 1) {
    const count = max(1, round(max(abs(X - x), abs(Y - y))))
    if(!stamp) ctx.fillStyle = c
    for (let i = 0; i <= count; i++) {
      const u=round(x+(X-x)*i/count), v=round(y+(Y-y)*i/count)
      if(stamp) stamp(u,v,w,h,c)
      else ctx.fillRect(u,v,w,h)
    }
  }
  function path(points: number[], c: Color, w = 1, h = w) {
    for (let i = 2; i < points.length; i += 2) l(points[i-2], points[i-1], points[i], points[i+1], c, w, h)
  }
  // A scan-line fill with closed integer endpoints, including horizontal edges.
  function poly(points: number[], c: Color) {
    let lo = Infinity, hi = -Infinity
    for (let i = 1; i < points.length; i += 2) {
      lo = min(lo, points[i])
      hi = max(hi, points[i])
    }
    if(!stamp) ctx.fillStyle = c
    const hits: number[] = []
    for (let y = Math.ceil(lo); y <= hi; y++) {
      hits.length = 0
      for (let a = 0, b = points.length - 2; a < points.length; b = a, a += 2) {
        const ya = points[a+1], yb = points[b+1]
        if ((ya <= y && y < yb) || (yb <= y && y < ya)) {
          hits.push(round(points[a] + (y - ya) * (points[b] - points[a]) / (yb - ya)))
        }
      }
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length - 1; i += 2) {
        if(stamp) stamp(hits[i],y,hits[i+1]-hits[i]+1,1,c)
        else ctx.fillRect(hits[i], y, hits[i+1] - hits[i] + 1, 1)
      }
    }
    path(points, c)
    l(points[0], points[1], points.at(-2)!, points.at(-1)!, c)
  }
  function e(x: number, y: number, rx: number, ry: number, c: Color) {
    for (let j = -round(ry); j <= round(ry); j++) {
      const dx = round(rx * sqrt(max(0, 1 - (j / ry) ** 2)))
      r(x - dx, y + j, 2 * dx + 1, 1, c)
    }
  }
  function ring(x: number, y: number, radius: number, c: Color) {
    for (let i = 0; i < 7 * radius; i++) p(x + radius * cos(i * .9 / radius), y + radius * sin(i * .9 / radius), c)
  }
  function cut(x: number, y: number, w: number, h: number, c: Color, corners = 1) {
    r(x, y+corners, w, h-2*corners, c)
    for (let j = 0; j < corners; j++) {
      r(x+corners-j, y+j, w-2*(corners-j), 1, c)
      r(x+corners-j, y+h-1-j, w-2*(corners-j), 1, c)
    }
  }
  // Palette ramps, including repeated colors to hold a value.
  function grad(x: number, y: number, dx: number, dy: number, ...colors: string[]) {
    const g = ctx.createLinearGradient(x, y, x + dx, y + dy)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }
  function motes(x: number, y: number, w: number, h: number, count: number, colors: string[], seed: number, dx=1, dy=1) {
    const rand = dice(seed)
    for (let i = 0; i < count; i++) {
      r(x+floor(rand(w)), y+floor(rand(h)), 1+floor(rand(dx)), 1+floor(rand(dy)), colors[floor(rand(colors.length))])
    }
  }
  return { ctx, r, p, e, l, ring, path, poly, grad, cut, motes }
}
export type Brush = ReturnType<typeof ink>

const lamps = new Map<string, HTMLCanvasElement>()

/** Light textures are independent of radius and emitting animation. */
export function halo(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, amt: number, blend: GlobalCompositeOperation='lighter') {
  if (amt <= .001) return
  let swatch = lamps.get(color)
  if (!swatch) {
    swatch = document.createElement('canvas')
    swatch.width = swatch.height = 129
    const c = swatch.getContext('2d')!
    const g = c.createRadialGradient(64.5,64.5,0,64.5,64.5,64.5)
    g.addColorStop(0, color)
    g.addColorStop(.22, color + 'ad')
    g.addColorStop(.52, color + '48')
    g.addColorStop(.81, color + '0f')
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(0,0,129,129)
    lamps.set(color, swatch)
  }
  const alpha = ctx.globalAlpha, mode = ctx.globalCompositeOperation
  ctx.globalAlpha = alpha * min(1, amt)
  ctx.globalCompositeOperation = blend
  ctx.drawImage(swatch, round(x-w), round(y-h), round(2*w+1), round(2*h+1))
  ctx.globalCompositeOperation = mode
  ctx.globalAlpha = alpha
}

export type Plate = { image: HTMLCanvasElement, dusk: HTMLCanvasElement | null, x: number, y: number }

/** Keep a layer private until its final brush stroke. Both a walking
 * approach and a direct visit consume the very same iterator. The drawing
 * surface, local palette and random stream stay attached across turns. */
export function staged<T>(start:()=>Generator<void,T>) {
  let pending:Generator<void,T>|undefined, complete=false, result:T
  function advance() {
    const next=(pending ??= start()).next()
    if(next.done) {
      result=next.value
      complete=true
      pending=undefined
    }
  }
  function* prepare() {
    while(!complete) {
      advance()
      yield
    }
  }
  function get() {
    while(!complete)advance()
    return result
  }
  return {prepare,get}
}

export function* painting(x:number,y:number,w:number,h:number,paint:(b:Brush)=>Generator<void>|void,shadow=.46,opaque=false):Generator<void,Plate> {
  const image = document.createElement('canvas')
  image.width = w
  image.height = h
  const ctx = image.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.translate(-x, -y)
  const data=opaque?ctx.createImageData(w,h):undefined
  const sections=paint(ink(ctx,data?pixels(data,x,y):undefined))
  if(sections) yield* sections
  if(data)ctx.putImageData(data,0,0)
  let dusk: HTMLCanvasElement | null = null
  if (shadow) {
    dusk = document.createElement('canvas')
    dusk.width = w
    dusk.height = h
    const blue = dusk.getContext('2d')!
    blue.drawImage(image, 0, 0)
    blue.globalCompositeOperation = 'source-atop'
    blue.fillStyle = '#101440'
    blue.globalAlpha = shadow
    blue.fillRect(0,0,w,h)
  }
  return { image, dusk, x, y }
}

/** Small layers are finished in one call. */
export function plate(x: number, y: number, w: number, h: number, paint: (b: Brush) => void, shadow = .46, opaque = false): Plate {
  const iterator=painting(x,y,w,h,paint,shadow,opaque)
  let next=iterator.next()
  while(!next.done)next=iterator.next()
  return next.value
}

export type Region = readonly [number,number,number,number]
export function place(ctx: Ctx, a: Plate, night=0, offsetX=0, offsetY=0, region?:Region) {
  const x=a.x+round(offsetX), y=a.y+round(offsetY)
  const draw=(canvas:HTMLCanvasElement)=>{
    if(!region) ctx.drawImage(canvas,x,y)
    else {
      const [u,v,w,h]=region
      ctx.drawImage(canvas,u-a.x,v-a.y,w,h,u+x-a.x,v+y-a.y,w,h)
    }
  }
  const light=min(1,max(0,night))
  if (!light || !a.dusk) {
    draw(a.image)
    return
  }
  const alpha=ctx.globalAlpha
  // Source-over compositing would otherwise make a translucent layer more
  // opaque as dusk approaches, then snap back at nightfall.
  if(light<1) {
    if(alpha<1) ctx.globalAlpha=alpha*(1-light)/(1-alpha*light)
    draw(a.image)
  }
  ctx.globalAlpha=alpha*light
  draw(a.dusk)
  ctx.globalAlpha=alpha
}

/** A single eastbound wave visits each stem, twig and crown in succession. */
export function windAt(s:Light,x:number,y:number) {
  if(s.reduced) return 0
  const swish=.42*sin(1.43*s.t-.023*x+.008*y)+.185*cos(.81*s.t-.011*x-.016*y)
  return min(1,max(-1,s.wind*1.71-.54+swish))
}

/** A held note catches only light that already belongs to a place. Changes
 * of pose, the empty platform and time views never recruit a second player. */
export function heldNear(s:Station,x:number,radius:number) {
  if(s.walker===undefined || s.sustain<.002) return 0
  const u=min(1,abs(s.walker-x)/radius)
  return s.sustain*(1-u*u*(3-2*u))
}

/** Finger-sized object signs, painted at three pixels per capital. */
const letters: Record<string, number[]> = {
  A:[2,5,7,5,5], B:[6,5,6,5,6], C:[3,4,4,4,3], D:[6,5,5,5,6],
  E:[7,4,6,4,7], F:[7,4,6,4,4], G:[3,4,5,5,3], H:[5,5,7,5,5],
  I:[7,2,2,2,7], J:[1,1,1,5,2], K:[5,5,6,5,5], L:[4,4,4,4,7],
  M:[5,7,7,5,5], N:[5,7,7,7,5], O:[2,5,5,5,2], P:[6,5,6,4,4],
  Q:[7,5,5,7,1], R:[6,5,6,5,5], S:[3,4,2,1,6], T:[7,2,2,2,2],
  U:[5,5,5,5,7], V:[5,5,5,5,2], W:[5,5,7,7,5], X:[5,5,2,5,5],
  Y:[5,5,2,2,2], Z:[7,1,2,4,7], '0':[7,5,5,5,7], '1':[2,6,2,2,7],
  '2':[6,1,2,4,7], '3':[6,1,2,1,6], '4':[5,5,7,1,1], '5':[7,4,6,1,6],
  '6':[3,4,7,5,7], '7':[7,1,1,2,2], '8':[7,5,7,5,7], '9':[7,5,7,1,1]
}
export function sign(b: Brush, x: number, y: number, msg: string, color: string) {
  for (const char of msg) {
    const mask = letters[char]
    if (mask) for (let j=0;j<5;j++) for(let i=0;i<3;i++) if(mask[j] & (4>>i)) b.p(x+i,y+j,color)
    x += 4
  }
}
