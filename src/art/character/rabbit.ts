import type { Paint } from './paint'
import type { Ink } from './raster'
import type { Figure } from './rig'

/** The soft toy from the station. Once its ear takes the weight the head
 * droops, the feet fall one at a time, and the loose ear follows the step. */
export function drawPlush(b:Ink,p:Paint,f:Figure) {
  const toy=f.toy
  if (!toy || toy.pickup<.29) return
  const {ear,stretch:t,flop}=toy
  const m=p.plush
  b.at(...ear,toy.angle)
  // Draw the ellipses in the toy's own axes to preserve the pixel grid
  // through its swing. Integer cuts keep the paws round at this scale.
  const oval=(color:number,x:number,y:number,w:number,h:number)=>{
    const u=w*.4,v=h*.46
    b.fill(color,x-u,y-h,x+u,y-h,x+w,y-v,x+w,y+v,x+u,y+h,x-u,y+h,x-w,y+v,x-w,y-v)
  }
  const x=-5+2*t,y=4+7*t
  const u=-1+flop*t,v=16+8*t
  const bounce=flop*t
  // A floppy arm and the small seam in the far paw.
  oval(m[0],u+4,v,3,5)
  oval(m[4],u+4,v,2,4)
  oval(m[0],u,v,7,8)
  oval(m[4],u,v,6,7)
  oval(m[5],u+1,v-1,4,5)
  const front=5+t*(bounce-2), back=-6+t*(2+bounce)
  const toe=19+12*t, heel=19+13*t*t
  oval(m[1],front,toe,4,5)
  oval(m[4],front,toe,3,4)
  oval(m[5],front+1,toe-1,2,3)
  oval(m[1],back,heel,5,5)
  oval(m[4],back,heel,4,4)
  oval(m[5],back-1,heel-1,3,3)
  b.line(m[2],back+4,heel-1,back+2,heel+1)
  b.dot(m[7],back-2,heel-3,front+1,toe-2)
  b.fill(m[1],u-5,v-5,u-2,v-4,u-7+bounce,v+3,u-10+bounce,v+2)
  b.line(m[4],u-5,v-4,u-8+bounce,v+1)
  b.line(m[5],u-4,v-4,u-7+bounce,v+1)

  // The right ear, drawn taut above the head.
  b.fill(m[1],-2,0,1,-1,3,0,2,y+2,-3,y+1)
  b.fill(m[4],-1,0,1,0,1,y+1,-2,y+1)
  b.line(m[6],1,1,1,y-1)
  oval(m[0],x,y,7,7)
  oval(m[4],x,y,6,6)
  oval(m[5],x+2,y,5,5)
  oval(m[6],x+1,y-4,4,2)
  b.line(m[8],x-4,y+4,x+4,y+7)
  b.line(m[8],x-4,y+5,x+4,y+8)
  b.line(m[9],x-1,y+7,x-2+bounce,y+10)
  b.dot(m[9],x,y+7,x+1,y+8)
  // Loose ear. The tip swings a little past the head on each footfall.
  const e=x-8+bounce*2, z=y+8+2*t
  b.fill(m[1],x-5,y-6,x-8,y-6,x-11,y-2,e-3,z-2,e-2,z+2,e+2,z+2,e+3,z-1,x-3,y-2)
  b.fill(m[3],x-6,y-5,x-8,y-5,x-10,y-2,e-2,z,e+1,z+1,e+2,z-1,x-4,y-2)
  b.line(m[5],x-6,y-4,x-8,y,e-1,z-2)
  b.line(m[2],x-6,y-1,e,z-1)
  b.dot(m[7],x-4,y-3,e-1,z-2)
  b.line(p.ink[0],x,y-1,x,y)
  b.dot(m[0],x+5,y-1,x+3,y+1)
  b.dot(m[2],x+2,y+2,x+3,y+3,x-2,y-2)
  b.at()
}
