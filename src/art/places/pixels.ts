import type { Age, Ctx } from '../types'

export type Paint = string | CanvasGradient
export const ink = '#190f24'
export const coal = '#140e1d'
export const tau = Math.PI * 2
export const round = Math.round
export const clamp = (x: number, a=0, b=1) => Math.min(b, Math.max(a, x))
export const ease = (t: number) => { const u = clamp(t); return u * u * (3 - 2*u) }
export const pitch = (seed: number) => () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296

/** Single-entry cache per painted layer. No history kept as light or age changes. */
export function plate(w: number, h: number, x=0, y=0) {
  let surface: HTMLCanvasElement | undefined
  let stamp: string | number
  return (key: string | number, draw: (p: Brush) => void) => {
    if (surface && key === stamp) return surface
    if (!surface) {
      surface = document.createElement('canvas')
      surface.width = w
      surface.height = h
    }
    const ctx = surface.getContext('2d')!
    ctx.clearRect(0, 0, w, h)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.translate(-x, -y)
    draw(new Brush(ctx))
    ctx.restore()
    stamp = key
    return surface
  }
}

/** Each exterior has a single set of painted layers. A walking frame
 * advances it by one section. A direct visit drains the same generator
 * before exposing the layers, even if the player turned back halfway. */
export function scenery<T>(paint:(age:Age)=>Generator<void,T>) {
  let year=-1, pending:Generator<void,T>|undefined, finished:T
  function prepare(age:Age) {
    if(age!==year) {
      year=age
      pending=paint(age)
    }
    if(!pending) return true
    const next=pending.next()
    if(!next.done) return false
    finished=next.value
    pending=undefined
    return true
  }
  function get(age:Age) {
    while(!prepare(age)) { /* Cassette or newly restored camera */ }
    return finished
  }
  return { prepare, get }
}

/** Reuse one canvas across ages. A change of age during a partial painting
 * must also discard any unfinished clipping region or saved transform. */
export function stagedPlate(w:number,h:number,draw:(p:Brush,age:Age)=>Generator<void>,x=0,y=0) {
  let surface:HTMLCanvasElement|undefined, interrupted=false
  return function* (age:Age) {
    if(!surface) {
      surface=document.createElement('canvas')
      surface.width=w
      surface.height=h
    } else if(interrupted) surface.width=w
    const c=surface.getContext('2d')!
    c.clearRect(0,0,w,h)
    c.save()
    c.imageSmoothingEnabled=false
    c.translate(-x,-y)
    interrupted=true
    yield* draw(new Brush(c),age)
    c.restore()
    interrupted=false
    return surface
  }
}

export class Brush {
  constructor(readonly c: Ctx) {}
  fill(x:number,y:number,w:number,h:number,s:Paint) {
    if (!w || !h) return
    this.c.fillStyle = s
    this.c.fillRect(round(x), round(y), round(w), round(h))
  }
  dot(x:number, y:number, s:Paint) { this.fill(x,y,1,1,s) }
  h(x:number,y:number,w:number,s:Paint) { this.fill(x,y,w,1,s) }
  v(x:number,y:number,h:number,s:Paint) { this.fill(x,y,1,h,s) }
  box(x:number,y:number,w:number,h:number,s:Paint,edge:Paint=ink) {
    this.fill(x-1,y-1,w+2,h+2,edge)
    this.fill(x,y,w,h,s)
  }
  /** Nipped corners on enameled appliances, boxes, lettering. */
  bevel(x:number,y:number,w:number,h:number,s:Paint,n=1) {
    this.fill(x,y+n,w,h-n*2,s)
    for (let i=0; i<n; i++) {
      this.h(x+n-i, y+i,w-2*(n-i),s)
      this.h(x+n-i, y+h-i-1,w-2*(n-i),s)
    }
  }
  line(x:number,y:number,bx:number,by:number,s:Paint,n=1) {
    x=round(x); y=round(y); bx=round(bx); by=round(by)
    if (x===bx) return this.fill(x,Math.min(y,by),n,Math.abs(by-y)+n,s)
    if (y===by) return this.fill(Math.min(x,bx),y,Math.abs(bx-x)+n,n,s)
    const dx=Math.abs(bx-x), sx=x<bx?1:-1
    const dy=-Math.abs(by-y), sy=y<by?1:-1
    let e=dx+dy
    this.c.fillStyle=s
    for (;;) {
      this.c.fillRect(x,y,n,n)
      if (x===bx && y===by) break
      const d=e*2
      if (d>=dy) { e+=dy; x+=sx }
      if (d<=dx) { e+=dx; y+=sy }
    }
  }
  path(pts: number[],s:Paint,n=1) {
    for(let i=2;i<pts.length;i+=2) this.line(pts[i-2],pts[i-1],pts[i],pts[i+1],s,n)
  }
  oval(x:number,y:number,rx:number,ry:number,s:Paint) {
    x=round(x); y=round(y); rx=round(rx); ry=round(ry)
    if (!ry) return this.h(x-rx,y,2*rx+1,s)
    this.c.fillStyle=s
    for (let i=-ry;i<=ry;i++) {
      const dx=Math.floor(Math.sqrt(1 - (i/(ry+.4))**2) * (rx+.45))
      this.c.fillRect(x-dx,y+i,2*dx+1,1)
    }
  }
  /** Fill by half-open scanlines, with no SVG/subpixel antialiasing. */
  poly(pts:number[],s:Paint) {
    let y0=1e5,y1=-1e5
    for (let i=1;i<pts.length;i+=2) { y0=Math.min(y0,pts[i]); y1=Math.max(y1,pts[i]) }
    const xs:number[]=[]
    this.c.fillStyle=s
    for(let y=Math.ceil(y0);y<y1;y++) {
      xs.length=0
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2) {
        const ya=pts[i+1],yb=pts[j+1]
        if((ya>y)!==(yb>y)) xs.push(round(pts[i]+(pts[j]-pts[i])*(y-ya)/(yb-ya)))
      }
      xs.sort((a,b) => a-b)
      for (let k=0;k<xs.length;k+=2) this.c.fillRect(xs[k],y,xs[k+1]-xs[k],1)
    }
  }
  grad(x:number,y:number,w:number,h:number,...s:string[]) {
    const g=this.c.createLinearGradient(x,y,x+w,y+h)
    s.forEach((c,i)=>g.addColorStop(i/(s.length-1),c))
    return g
  }
  down(y:number,h:number,...s:string[]) { return this.grad(0,y,0,h,...s) }
  across(x:number,w:number,...s:string[]) { return this.grad(x,0,w,0,...s) }
  /** Low-frequency lighting over integer-cut solids. */
  light(x:number,y:number,rx:number,ry:number,s:string,alpha=1, op:GlobalCompositeOperation='screen') {
    if (alpha<=0 || rx<=0 || ry<=0) return
    const c=this.c
    c.save()
    c.globalCompositeOperation=op
    c.globalAlpha*=clamp(alpha)
    c.translate(x,y); c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,s)
    g.addColorStop(.47,s+'61')
    g.addColorStop(1,s+'00')
    c.fillStyle=g
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  /** Paint a tiny hand-coded sprite with spaces or dots for transparent cells. */
  stamp(x:number,y:number,rows:readonly string[],pal:Record<string,string>,n=1) {
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++) {
        const color=pal[row[i]]
        if(color) this.fill(x+i*n,y+j*n,n,n,color)
      }
    })
  }
  cinquefoil(x:number,y:number,lit='#ffe9ac', mid='#ffc14b',shade='#b65d36') {
    this.stamp(x-4,y-4,[
      '...hh...','..hmmh..','hh.mm.hh','hms..smh','sm.hh.ms','..mssm..','.hm..mh.','.ms..sm.','..s..s..'
    ],{h:lit,m:mid,s:shade})
  }
}
