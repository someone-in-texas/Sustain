import type { Paint } from './paint'
import { type Ink, type Point, cross } from './raster'
import type { Figure } from './rig'

/** Silhouettes are specific to each age. From the side the hem opens over
 * the leading leg and settles slightly behind the pelvis. */
export function coat(b: Ink, p: Paint, f: Figure) {
  const { coat:r, ink:k, brass:g, teal:m } = p
  const { shoulder, hip, id, kid, seated, walk, wind, pass, small, elder } = f
  if (kid) return raincoat(b,p,f)
  const [x,y] = shoulder, [u,v] = hip
  const [wx,wy] = cross(shoulder,hip,.68)
  const width = small ? 9 : elder ? 12 : 11
  const shift = wind * 1.6 - (walk ? (3 + pass * 2) : 0)
  const depth = seated ? 5 : [12,22,7,11,7,5][id]
  const back:Point = [u-width-4+shift,v+depth]
  const front:Point = seated ? [u+(kid?15:17),v+2] : [u+width+1+Math.abs(pass)*3,v+depth-2]
  const [l,j] = back, [q,z] = front
  b.fill(k[0], x-6,y-5, x+4,y-5,x+8,y-1, x+width,y+9, wx+width-1,wy,
    u+width,v-7,q-1,z-5,q+1,z-1,q-3,z+2,u+1,j+1,l+4,j+1,l-1,j-1,
    u-width-1,v-4,wx-width,wy,x-width,y+9,x-8,y)
  b.fill(r[2],x-6,y-4,x+3,y-4,x+7,y,x+width-1,y+9,wx+width-2,wy,u+width-1,v-7,
    q-2,z-5,q,z-1,q-3,z+1,u+1,j,l+4,j,l,j-1,u-width,v-4,wx-width+1,wy,x-width+1,y+9,x-7,y)
  b.fill(r[3], x-4,y-3,x+4,y-2,x+width-2,y+7,wx+width-3,wy,
    u+width-2,v-6,q-3,z-2,q-6,z-1,u+5,j-2,u+1,v-4,u+1,j-1,l+6,j-1,u-8,v-3,
    wx-width+3,wy-2,x-width+2,y+10)
  b.fill(r[4],x-7,y+4,x-5,y,x-3,y+7,wx-3,wy-3,wx-width+2,wy-2,x-7,y+10)
  b.fill(r[4],x+5,y+3,x+width-2,y+9,wx+width-3,wy-1,u+width-3,v-6,
    q-3,z-1,q-6,z-3,u+4,v-5,wx+4,wy+1)
  b.line(r[5],x+5,y-2,x+width-2,y+6,x+width-1,y+10,wx+width-2,wy,u+width-1,v-7,q-1,z-3)
  b.line(r[6],x+6,y-2,x+width,y+8,x+width,y+11)
  b.line(r[7],x+6,y-2,x+width-1,y+3)
  b.line(r[5],wx-width,wy+3,u-width-1,v-5,l+1,j-2)
  b.line(r[3],l+2,j-1,l+6,j-3,u-2,j-1)
  b.line(r[1],u-6,v-7,u-8,v-1,u-4,j-2)
  b.line(r[2],u-3,v-4,u-5,j-4,u-3,j-2)
  b.line(r[5],u-9,v-2,l+4,j-3,l+6,j-2)
  b.line(r[2],wx-width+2,wy-7,wx-width+4,wy-5,wx-width+7,wy-1)
  b.line(r[5],wx-width+3,wy-4,wx-width+5,wy-2)
  if (id === 1 && seated) {
    // The later coat trails past the bench, with a vent over the boot.
    b.fill(k[0],u-5,v+2,q-3,z-2,q+3,z+16,q+2,z+23,q-1,z+18,u+8,v+25,u-4,v+24,u-7,v+19)
    b.fill(r[2],u-5,v+1,q-4,z-2,q+2,z+15,q+1,z+19,q-1,z+14,u+7,v+24,u-3,v+23,u-6,v+19)
    b.fill(r[3],u-4,v+2,q-6,z,q-1,z+14,u+5,v+22,u+1,v+19,u-3,v+21)
    b.line(r[5],q-4,z,q+1,z+16)
    b.line(r[1],u-4,v+4,u+2,v+10,u+3,v+17)
    b.line(r[4],u+3,v+6,u+6,v+12,u+8,v+19)
  }
  if (kid || id === 1) {
    b.fill(r[0],wx-width,wy-1,wx+width-2,wy-1,wx+width,wy+2,wx-width-1,wy+3)
    b.line(r[3],wx-width+1,wy,wx+width-3,wy)
    b.line(r[2],wx-width+1,wy+1,wx+width-1,wy+1)
    for (let i=-width+2;i<width-2;i+=3) b.dot(r[1],wx+i,wy+1,wx+i-1,wy+2)
    b.dot(g[4],wx+width-3,wy,wx+width-4,wy+1)
    b.line(r[1],u-1,v-5,u+6,v-8,u+7,v-6,u,v-3,u-1,v-5)
    b.line(r[4],u,v-5,u+5,v-7)
    b.dot(g[2],u+5,v-7)
    if (seated) b.line(r[1],u-1,v+2,u+4,v+4,u+10,v+4,u+12,v+2)
  } else if (id === 2 || id === 4) {
    if(id===4&&f.sip?.dip) {
      // When the child folds over both knees, the back of the parka
      // rounds over the spine and stretches taut above the knitted hem.
      const h=f.sip.dip
      const n=x-7, a=y+4-8*h, c=wx-10, d=wy+3-10*h
      const f1=u-11, f2=v-4-2*h
      b.line(k[0],x-5,y-5,n,a,c,d,f1,f2,l,j-1)
      b.fill(r[2],x-4,y-4,n+1,a,c+1,d,f1+1,f2,l+1,j-1,u+7,j-2,x+5,y+5)
      b.fill(r[3],n+2,a+1,c+2,d,f1+2,f2+1,u-8,v+3,u+6,v+2,x+5,y+6)
      b.fill(r[4],n+2,a+1,c+1,d+1,f1+1,f2+1,c+4,d+4,x,y+8)
      b.line(r[5],n+1,a,c+1,d,f1+1,f2)
      b.line(r[4],c+2,d+1,c+4,d+5,c+8,d+6)
      b.line(r[2],u-10,v-5,u-5,v-1,u-4,v+3)
      b.line(r[4],u-10,v-4,u-6,v+1,u-7,v+3)
    }
    b.line(r[1], l+2,j-3,u+1,j-2,q-1,z-2)
    for (let i=-width+1;i<width-2;i+=2) b.line(r[4],u+i,j-2,u+i+1,j)
    b.line(r[2],u+3,v-7,u+7,v-9,u+7,v-6,u+3,v-4,u+3,v-7)
    b.dot(g[4],u+5,v-7)
    b.line(r[2],x+6,y+2,wx+6,wy,u+6,v-2)
    b.dot(g[4],x+7,y+6,wx+7,wy-2,u+7,v)
  } else if (id === 5) {
    b.fill(m[1],x-6,y-4,x-2,y-4,wx+4,wy-8,wx+9,wy-9,u+10,v+4,u-11,v+5,
      wx-9,wy-5,wx-1,wy-6)
    b.line(m[3],x-6,y-2,wx-1,wy-7,wx+9,wy-8)
    b.line(m[3], wx+2,wy-4,wx+7,wy-4,wx+7,wy,wx+3,wy+1,wx+2,wy-4)
    b.dot(g[4], wx+2,wy-7, wx+7,wy-7)
  }
}

/** A slightly too big, bright raincoat. Its elastic is stitched into the
 * fabric so the orange folds continue over the waist and across the seat. */
function raincoat(b: Ink, p: Paint, f: Figure) {
  const {coat:r,ink:k,brass:g}=p
  const { shoulder,hip,seated,pass,wind,walk,pose }=f
  const [x,y] = shoulder, [u,v] = hip
  const [w,h] = cross(shoulder,hip,.57)
  const flutter = wind*1.6 - (walk ? 2+pass*2 : 0) - f.up*2
  const skirt = seated && pose!=='reach' ? 6 : seated ? 7 : 12
  const l = u-15+flutter, o = u+(seated ? 16 : 12)+Math.abs(pass)*2
  const j = v+skirt
  b.fill(k[0],x-7,y-4,x+6,y-3,x+10,y+2,x+12,y+8,
    w+11,h+3,u+11,v-6,o,v-2,o+1,j-4,o-2,j-1,u+9,j,u+3,j+1,
    u-7,j+1,l,j,l-2,j-2,l+1,j-5,u-13,v-3,w-11,h+2,w-11,h-4,x-10,y+2)
  b.fill(r[1],x-7,y-3,x+6,y-2,x+10,y+4,x+11,y+8,w+10,h+3,
    u+10,v-5,o-1,v-1,o,j-4,o-3,j-2,u+6,j,u-7,j,l+1,j-1,l-1,j-2,
    l+2,j-5,u-12,v-3,w-10,h+2,w-10,h-4,x-9,y+2)
  b.fill(r[2],x-7,y-3,x+6,y-2,x+10,y+5,w+9,h+1,u+10,v-5,o-2,v-1,o-1,j-4,
    o-5,j-2,u+6,j-1,u+3,j-2,u-8,j-1,l+2,j-2,u-11,v-2,w-10,h+3,
    w-8,h-3,x-9,y+1)
  b.fill(r[3],x-3,y+3,x+7,y+2,w+8,h-1,u+9,v-6,o-3,v,o-2,j-4,
    u+8,j-3,u+2,j-2,u-4,v+2,u-1,j-3,u-7,j-2,u-10,v-1,w-8,h+1,x-8,y+8)
  b.fill(r[4], x-8,y+5,x-3,y+1,x-5,y+10,w-1,h-3,w-6,h-2,w-9,h-4)
  b.fill(r[4],w-7,h+2,w-4,h+1,u-7,v,l+6,j-2,l+4,j-3,u-10,v)
  b.fill(r[4],w+4,h+1,w+9,h-1,u+10,v-6,o-2,v,o-2,j-4,u+7,j-4,u+8,v-3)
  b.line(r[5],x+6,y-2,x+9,y+2,x+11,y+8,w+10,h+2,u+10,v-5,o-1,v-2,o,j-4)
  b.line(r[6], x+9,y+1,x+11,y+6,w+11,h)
  b.line(r[7],x+9,y+2,x+11,y+5)
  b.line(r[6],w-10,h+4,u-12,v-2,l+2,j-5,l-1,j-2)
  b.line(r[5],w-9,h+2,u-11,v-1,l+3,j-4)
  b.line(r[2],w-8,h-5,w-5,h-3,w-3,h-3)
  b.line(r[1],w-10,h-1,w-6,h,w+7,h,w+10,h-1)
  b.line(r[3],w-8,h+1,w+9,h)
  for (let i=-9;i<=8;i+=3) {
    b.line(r[2],w+i,h+2,w+i-1,h+4)
    b.dot(r[4],w+i-1,h+2)
  }
  b.line(r[1],u-6,v-6,u-8,v,u-6,v+3,u-2,j-1)
  b.line(r[4],u-5,v-5,u-6,v-1,u-4,v+2)
  b.fill(r[1],u,v-4,u+7,v-8,u+8,v-6,u+1,v-2)
  b.line(r[4],u+1,v-4,u+6,v-7)
  b.dot(g[4],u+6,v-6)
  b.line(r[2],l+2,j-1,u-7,j-1,u-3,j,u+3,j,u+8,j-2)
  b.line(r[1],u+1,j-3,u+5,j-2,o-4,j-4)
  b.line(r[4],u+3,j-4,u+8,j-5)
  if (!seated) {
    b.line(r[1],u+8,v-4,u+9,j-4)
    b.dot(g[4],u+8,v-2,u+9,v+4)
  }
}

export function collar(b: Ink, p: Paint, f: Figure) {
  const { coat:r, ink:k, brass:g } = p
  const { neck, shoulder, kid, id, elder } = f
  const [x,y] = shoulder
  const [n,t] = neck
  // The hood folds into a saddle rather than a rigid ring. Older collars
  // pick up its two crossing lines even after the garment changes.
  if (kid || id === 4) {
    b.fill(k[0],n-6,t-2, n+4,t, n+7,t+3, n+6,t+9,n+1,t+5,n-8,t+6,x-10,y+8,
      x-14,y+2,x-12,y-3)
    b.fill(r[2],n-6,t-1,n+4,t+1,n+6,t+4,n+3,t+4,n-3,t+4,x-10,y+6,x-13,y+2,x-10,y-2)
    b.fill(r[3],x-11,y+2,n-5,t,n+3,t+1,n-3,t+2,x-9,y+1,x-11,y+4)
    b.line(r[4],x-11,y+2,n-5,t+1,n+1,t+1,n+6,t+4)
    b.line(r[1],x-8,y+2,x-5,y-1,n+2,t+4)
    b.line(r[6],n+3,t+2,n+6,t+4,n+7,t+6)
    b.line(r[5],x-12,y,x-7,y-4,x-3,y-5)
    b.line(r[7],n+3,t+1,n+6,t+3)
    b.dot(g[4],n+5,t+6,n+6,t+7)
  } else {
    const trim = id === 2 ? g : r
    b.fill(k[0],n-7,t-1,n+1,t+2,n+6,t+1,n+8,t+5,n+4,t+10,n-2,t+5,n-9,t+5)
    b.fill(trim[2],n-6,t,n+1,t+3,n+5,t+2,n+7,t+5,n+4,t+8,n-2,t+4,n-8,t+4)
    b.line(trim[4],n-6,t,n+1,t+3,n+6,t+3)
    b.line(g[4],n+5,t+2,n+7,t+5)
    if (elder) b.dot(g[5],n+3,t+4,n+4,t+3)
  }
}
