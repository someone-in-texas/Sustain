import type { Ctx } from '../../art/types'
import { halo } from '../../art/station/paint'
import { clamp, type Point } from './model'

export { halo }

export function layer(w=640, h=360, software=false) {
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  const c = sheet.getContext('2d',{willReadFrequently:software})!
  c.imageSmoothingEnabled = false
  return c
}

let focus: Ctx | undefined
/** Change focus over a short span of magnification. Mix the two samples
 * against transparency before laying them over the sky, so stars and the
 * rim of Earth keep the same brightness at the middle of the transition.
 * If a smaller painting is supplied both samples use linear filtering. */
export function imprint(c:Ctx, plate:HTMLCanvasElement, x:number,y:number,w:number,h:number,
  amount:number, smaller?:HTMLCanvasElement) {
  if(amount===0 || amount===1) {
    c.imageSmoothingEnabled=!!smaller || amount===1
    c.drawImage(smaller && amount===1 ? smaller : plate,x,y,w,h)
    c.imageSmoothingEnabled=false
    return
  }
  // Keep the mix on the same accelerated path as the scene. Reading
  // two full-size sky paintings back to the CPU stalls desktop WebKit.
  const b=focus??=layer()
  b.clearRect(0,0,640,360)
  b.globalCompositeOperation='source-over'
  b.globalAlpha=1-amount
  b.imageSmoothingEnabled=!!smaller
  b.drawImage(plate,x,y,w,h)
  b.globalCompositeOperation='lighter'
  b.globalAlpha=amount
  b.imageSmoothingEnabled=true
  b.drawImage(smaller??plate,x,y,w,h)
  c.drawImage(b.canvas,0,0)
}

export function dot(c: Ctx, x: number, y: number, col: string, w=1, h=1) {
  c.fillStyle = col
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

export function line(c: Ctx, x: number, y: number, u: number, v: number, col: string, w=1, h=1) {
  const steps = Math.max(1,Math.ceil(Math.max(Math.abs(x-u), Math.abs(y-v))))
  c.fillStyle = col
  for (let i=0;i<=steps;i++) c.fillRect(Math.round(x+(u-x)*i/steps), Math.round(y+(v-y)*i/steps),w,h)
}

export function light(c: Ctx, x:number, y:number, strength:number, glow:number, col='#ff7244', point='#fff6cb') {
  if (strength < .001) return
  const a = c.globalAlpha
  const s = clamp(strength)
  c.globalAlpha = a * s
  const r = Math.ceil(2 * strength)
  halo(c,x,y,r*6,r*5,col,glow*.55)
  halo(c,x,y,r*2,r*2,col,glow*.72)
  if (strength > .52) {
    c.globalAlpha = a * s * .47
    dot(c,x-r,y,point,2*r+1)
    dot(c,x,y-r,point,1,2*r+1)
    c.globalAlpha = a*s
  }
  dot(c,x,y,point)
  c.globalAlpha = a
}

/** The lit paths share coverage between neighbouring pixels. Keep a
 * narrow glint on the native grid, and the solid ridge without glow. */
export function filament(c: Ctx, path: Point[], color:string, aura:string, opacity:number, glow:number) {
  if (!path.length || opacity < .004) return
  const a = c.globalAlpha, op = c.globalCompositeOperation
  const b = a * clamp(opacity)
  if (glow > .01) {
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(path[0].x+.5, path[0].y+.5)
    for (let i=1; i<path.length; i++) c.lineTo(path[i].x+.5,path[i].y+.5)
    c.strokeStyle = aura
    c.lineWidth = 8
    c.globalAlpha = b * .15 * glow
    c.stroke()
    c.lineWidth = 3
    c.globalAlpha = b * .39 * glow
    c.stroke()
    c.globalCompositeOperation = op
    c.strokeStyle = color
    c.lineWidth = 1.1
    c.globalAlpha = b
    c.stroke()
  }
  c.globalAlpha = glow > .01 && path.length>1 ? b*.22 : b
  c.fillStyle = color
  // Group adjacent pixels on the same row into one fill. A reversal or
  // crossing still paints twice in the original order at the same alpha.
  let px = Math.round(path[0].x), py = Math.round(path[0].y)
  let first = px
  const pixel = (x:number, y:number) => {
    if (y === py && x === px+1) {
      px=x
      return
    }
    c.fillRect(first, py, px-first+1, 1)
    first=px=x
    py=y
  }
  for (let i=1; i<path.length; i++) {
    const x = Math.round(path[i].x), y = Math.round(path[i].y)
    const fromX=px, fromY=py
    const d = Math.max(Math.abs(x-px), Math.abs(y-py))
    for (let j=1; j<d; j++) pixel(Math.round(fromX+(x-fromX)*j/d),Math.round(fromY+(y-fromY)*j/d))
    if (x !== px || y !== py) pixel(x,y)
  }
  c.fillRect(first, py, px-first+1, 1)
  c.globalAlpha = a
}

export function wash(c:Ctx, x:number, y:number, w:number,h:number, colors: string[]) {
  const g = c.createLinearGradient(x,y,x,y+h)
  for (let i=0; i<colors.length; i++) g.addColorStop(i/(colors.length-1), colors[i])
  c.fillStyle = g
  c.fillRect(x,y,w,h)
}
