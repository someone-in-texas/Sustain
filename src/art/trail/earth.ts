import type { Age } from '../types'
import { Plate, INK, Random, mix, tint } from './brush'
import { clamp, drift, hash, railY, trailY, smooth, type Strip } from './route'

const faces = [
  [0x271c35,0x41304a,0x654059,0xb37068,0xf3a664],
  [0x1e172c,0x322544,0x534058,0x815168,0xd78369],
  [0x38263c,0x4a3347,0x614052,0x8c5054,0xd7715a],
  [0x20172e,0x3f2950,0x644b6b,0x8f6373,0xd19882],
] as const

/** Fractured granite, lit from the rim, with shale flecks at the foot. */
export function rock(p: Plate, r: Random, x: number, y: number, w: number, h: number, moss = false) {
  w = Math.max(3, Math.round(w)); h = Math.max(3, Math.round(h))
  x = Math.round(x); y = Math.round(y)
  const [dark,shade,mid,light,rim] = r.pick(faces)
  const a = x - w, b = x + w, top = y - h
  const ax = x-r.int(1,Math.max(1,w-1)), bx = x+r.int(0,Math.round(w*.7))
  const ay = top+r.int(0,Math.floor(h/3)), by = top
  const tx = x+r.int(-Math.floor(w*.5),Math.floor(w*.5)), ty = top + Math.round(h*.42)
  const nx = b-r.int(0,Math.floor(w*.25)), ny = top+Math.round(h*.33)
  p.oval(x-2,y,w+2,Math.max(1,Math.round(h/9)),0x21152e)
  p.poly(dark, a,y-1, a+1,ty, ax,ay, bx,by, nx,ny, b,y-1, x,y+1)
  p.poly(shade, ax,ay, tx,ty+1, tx+Math.floor(w*.14),y-1, a+2,y-2, a+1,ty)
  p.poly(mid, tx,ty, nx,ny, b-1,y-1, tx+1,y-1)
  p.poly(light, ax,ay, bx,by, nx,ny, tx,ty)
  p.line(ax,ay,bx,by,rim)
  if (moss) {
    for (let i=0;i<w;i++) {
      const u = r.int(ax,bx)
      const v = Math.round(ay+(by-ay)*(u-ax)/(bx-ax))+r.int(-1,1)
      p.rect(u,v,r.int(1,3),r.int(1,2),r.pick([0x806d38,0xa58140,0xc18b48,0x655238]))
      if (r.chance(.41)) p.dot(u,v-1,0xf2b94e)
    }
  }
  if (w >= 7) {
    for (let i=0;i<h/2;i++) {
      const u = r.int(a+3,b-3), v = r.int(ty,y-2)
      p.row(u,v,r.int(1,3),r.pick([dark,shade,mid]))
    }
    p.line(tx+1,ty,nx-1,ny,tint(light,.24))
    if (r.chance(.45)) p.loop(shade, tx+1,ty+2, tx+3,ty+4, tx+3,y-1)
  }
}

const pathStops = [
  [-13,0x302039], [-12,0x382239], [-11,0x653049], [-9,0x9a5262],
  [-2,0xce765f], [2,0xd47e61], [12,0xa95353], [17,0x8b414c],
  [19,0x57314a], [21,0x371e37], [28,0x442746], [42,0x281b34], [96,0x171329],
]
function ramp(dy: number) {
  let c = pathStops[0][1]
  for (let i = 1; i < pathStops.length; i++) {
    const [a,b] = pathStops[i-1], [u,v] = pathStops[i]
    if (a <= dy && dy < u) c = mix(b,v,(dy-a)/(u-a))
  }
  return c
}
const groundRamp = Array.from({length:129}, (_,i) => ramp(i-24))
const sunRamp = groundRamp.map(c => mix(c,0xffb960,.44))
const shadowRamp = groundRamp.map(c => mix(c,0x291d3c,.64))

function light(seed: number, x: number) {
  const a = drift(seed ^ 0x6189,x,148), b = drift(seed ^ 0x3737,x,43)
  return clamp(.89 * a + .43 * b - .12) * 2 - 1
}

export function paintPath(p: Plate, seed: number, age: Age, start: number, town: boolean) {
  const r = new Random(hash(seed,start,0xe131))
  const beds: number[] = []
  const shine: number[] = []
  for (let u = -64; u < p.w + 64; ++u) shine[u+64] = light(seed,start+u)
  for (let x = 0; x < p.w; ++x) {
    const world = x + start
    const y = trailY(seed,age,world)
    beds.push(y)
    const cut = town ? 0 : Math.round((drift(seed ^ 0x8564,world,19) - .5) * 4)
    const crest = y - 13 + cut
    const edge = Math.round((drift(seed ^ 0xad16,world,71) - .5) * 5)
    for (let v = crest; v < 360; v++) {
      const d = v-y
      const idx = d + 24 - (d < -3 ? cut : d > 9 ? edge : 0)
      const a = shine[x+64+Math.round(Math.min(50,d)*.56)] * (1-.83*smooth((d-16)/54))
      p.dot(x,v,a > 0 ? mix(groundRamp[idx],sunRamp[idx],a) : mix(groundRamp[idx],shadowRamp[idx],-a))
    }
  }
  // Fractured ochre striations. The long axis lies along the walking line.
  for (let i = 0; i < p.w * 2; ++i) {
    const x = r.int(0,p.w-1), dy = r.int(-9,18), y = beds[x]+dy
    const a = p.sample(x,y)
    const warm = r.chance(.49)
    const long = r.chance(.1)
    const w = long ? r.int(6,20) : r.int(1,5)
    const z = r.chance(.12) ? .32 : .1
    p.row(x,y,w,tint(a,warm ? z : -z))
    if (long) p.row(x+r.int(-1,2),y+1,Math.floor(w*.48),tint(a,warm?.06:-.15))
    if (r.chance(.36)) {
      p.row(x-2,y,2,tint(a,-.22))
      p.dot(x-1,y-1,mix(a,0xffca76,.6))
    }
  }
  // Scatter a few footprint-like depressions and pale pebble families.
  for (let i=0; i<p.w/22; ++i) {
    const x=r.int(0,p.w-1), y=beds[x]+r.int(-7,15)
    const a=p.sample(x,y)
    for (let j=0;j<r.int(3,9);j++) {
      const u=x+r.int(-8,11), v=y+r.int(-2,2), w=r.int(1,3)
      p.row(u-1,v,w+1,tint(a,-.34))
      p.row(u,v-1,w,tint(a,.4))
    }
  }
  for (let i=0; i<p.w * .11; i++) {
    const x = r.int(0,p.w-1), y = beds[x]+r.int(23,59)
    rock(p,r,x,y,r.int(3,14),r.int(4,12),r.chance(.25))
  }
  for (let i=0; i<p.w * 1.9; i++) {
    const x = r.int(0,p.w-1), y = beds[x]+r.int(22,93)
    const w = r.int(1,5)
    const c = r.pick([0x1c132e,0x3f2646,0x452643,0x58314a,0x312344])
    p.row(x,y,w,c)
    if (r.chance(.44)) p.row(x+1,y-1,r.int(1,3),tint(c,.26))
  }
  if (town) return
  for (let i=0; i<p.w * .15; i++) {
    const x = r.int(0,p.w-1), y = beds[x]+(r.chance(.52)?r.int(18,24):r.int(-13,-10))
    rock(p,r,x,y,r.int(2,6),r.int(2,4))
  }
}

/** The path is scuffed where feet pass, wetter on the shore, covered
 * with ankle-high flowers in the meadow and broken by granite above town. */
export function scuffs(p: Plate, seed: number, age: Age, scene:Strip) {
  const r=new Random(hash(scene.seed,53))
  const floor=(u:number) => trailY(seed,age,scene.start+u)
  const ridge=age===1 && !scene.gap
  const shore=age===2 && !scene.gap
  const fallen=age===3 && !scene.gap
  const meadow=scene.kind==='glade'||scene.kind==='flowers'
  const k=ridge?17:shore?41:9
  for(let i=0;i<k;i++) {
    const x=r.int(11,p.w-11)
    const v=floor(x)+(r.chance(.53)?r.int(-9,-3):r.int(6,16))
    const c=p.sample(x,v)
    const w=ridge?r.int(6,17):r.int(2,7)
    const tone=shore?0x795272:ridge?0x93617a:0x8e4f58
    const t=mix(c,tone,r.next()*.41+.18)
    const h=w>8?3:1
    p.poly(t,x-w,v,x-w*.48,v-h,x+w*.68,v-h+1,x+w,v,x+w*.28,v+h,x-w*.58,v+h)
    p.line(x-w,v,x-w*.48,v-h,mix(t,0xfbbf8a,.36))
    p.line(x+w,v,x+w*.27,v+h,mix(c,0x301f40,.42))
    p.row(x-w*.45,v+h,w*.65,mix(c,0x392340,.32))
    if(shore && r.chance(.32)) p.dot(x-2,v-1,0xe4a67b)
  }
  if(fallen) {
    for(let i=0;i<4;i++) {
      const center=r.int(9,244),offset=r.chance(.5)?-6:12
      for(let j=0;j<r.int(3,10);j++) {
        const u=center+r.int(-24,24),v=floor(u)+offset+r.int(-4,6)
        const color=r.pick([0xdc6132,0x984233,0xd38a39,0xa43331])
        p.row(u-1,v,5,tint(p.sample(u,v),-.42))
        p.row(u,v-1,3,color);p.dot(u+2,v-2,mix(color,0xffcf62,.72))
        p.dot(u+3,v,0xb95932)
      }
    }
  }
  if(meadow) {
    // Grass folds onto the shoulder in uneven crescents.
    for(let i=0;i<r.int(11,24);i++) {
      const x=r.int(3,249)
      const side=r.chance(.5)?-11:19
      const length=r.int(5,21)
      for(let j=0;j<length;j++) {
        const u=x+j, v=floor(u)+side+r.int(-2,1)
        const height=Math.floor(2+7*Math.sin(Math.PI*j/length)*r.next())
        const green=r.pick([0x634436,0x67403a,0x703d35,0x9a6b34,0x976234])
        p.line(u,v,u+r.int(-1,3),v-height,green)
        if(r.chance(.23))p.dot(u+1,v-height,0xe8a241)
        if(r.chance(.58))p.row(u,v+1,2,0x57313a)
      }
    }
  }
}

export function paintTracks(p: Plate, seed: number, age: Age, start: number) {
  const r = new Random(hash(seed,start,0x89eb))
  const span = (x:number,y:number,c:number,w:number) => p.rect(x,y,1,w,c)
  for (let x=0; x<p.w; ++x) {
    const world=start+x, y=railY(seed,age,world)
    if (y-12 >= 360) continue
    const q = ((world % 36) + 36) % 36
    if (y <= 369) {
      span(x,y-7,0x281a33,47)
      for (let n=-9;n<=39;n+=2) {
        const color = r.pick([0x211329,0x25162d,0x351f3b,0x3f2748,0x56324a,0x41233d,0x2d1c36])
        if (r.chance(.76)) {
          p.rect(x,y+n,r.int(1,4),2,color)
          if (r.chance(.45)) p.row(x+1,y+n-1,2,tint(color,r.next()*.48))
        }
      }
    }
    for (let v = -5; v <= 32; ++v) {
      const tie = (q + Math.round(v*.22)+36) % 36
      if (tie > 13) continue
      let c = (tie === 0 || v === -5) ? 0x8c4654 : tie > 10 || v > 29 ? INK : tie % 7 < 2 ? 0x4b293c : 0x713446
      if (r.chance(.18)) c = tint(c,-.43)
      p.dot(x,y+v,c)
    }
  }
  for (let x = 0; x < p.w; ++x) {
    const world=start+x, y=railY(seed,age,world)
    if (y-6>=360) continue
    const q=((world % 36) + 36) % 36
    const glint = light(seed,world) * .5 + .5
    for (const v of [y,y+20]) {
      const k = (q + (v === y ? 0 : 4)) % 36
      span(x,v-1,INK,11)
      p.dot(x,v-1,mix(0x87596b,0xffaf61,glint))
      const shimmer = drift(seed^0xd43,world+(v-y)*4,17)
      const breaks = drift(seed^0x513d,world,7)
      const reflect = clamp(.24+glint*.74+shimmer*.49+breaks*.28-.5)
      p.dot(x,v,mix(0x8c566a,0xffdc94,reflect))
      if(reflect>.81) p.dot(x,v-1,mix(0xe78456,0xffed96,shimmer))
      p.dot(x,v+1,mix(0x5f324e,0xd36842,glint))
      p.dot(x,v+2,0x51263b)
      p.dot(x,v+5,0x4e263f)
      p.dot(x,v+6,mix(0x422239,0x793846,glint))
      p.dot(x,v+7,0x2c182d)
      if (k < 12) {
        p.dot(x,v+8,0x4a2b40)
        if (k===4 || k===5 || k===6) {
          span(x,v+7,0x311628,3)
          p.dot(x,v+7,k===5?0xdb8550:0x81404c)
        }
      }
    }
  }
}
