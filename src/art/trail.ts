import type { Ctx, Walk } from './types'
import { compose, spanAt, type Painting } from './trail/compose'
import { reflect } from './trail/water'
import { details } from './trail/activity'
import { releaseImage } from './trail/brush'
import { resetDistances, traverse } from './trail/distance'
import { neighbour } from './trail/neighbours'

export { trailY, trailAt } from './trail/route'

const cache = new Map<number,Painting>()
let routeSeed = -1
let routeAge = -1

let pending: { start:number, job:ReturnType<typeof compose> } | undefined

function remember(start:number, frame:Painting) {
  cache.delete(start)
  cache.set(start,frame)
  if(cache.size>9) {
    const oldest=cache.keys().next().value!
    releaseImage(cache.get(oldest)!.plate)
    cache.delete(oldest)
  }
  return frame
}

function tile(s:Walk,start:number) {
  const ready=cache.get(start)
  if (ready) return remember(start,ready)
  const job=pending?.start===start ? pending.job : compose(s.seed,s.age,spanAt(start))
  if (job===pending?.job) pending=undefined
  let step=job.next()
  while(!step.done) step=job.next()
  return remember(start,step.value)
}

function prepare(s:Walk,start:number) {
  if(pending?.start!==start) pending={start,job:compose(s.seed,s.age,spanAt(start))}
  const step=pending.job.next()
  if(step.done) {
    remember(start,step.value)
    pending=undefined
  }
}

/** Every plate uses local pixel coordinates. Only its signed start is large. */
export function drawTrail(ctx: Ctx, s: Walk): void {
  const camera = Math.round(s.camera)
  if (routeSeed !== s.seed || routeAge !== s.age) {
    for(const old of cache.values())releaseImage(old.plate)
    cache.clear()
    pending=undefined
    resetDistances()
    routeAge=s.age
    routeSeed=s.seed
  }
  ctx.save()
  ctx.imageSmoothingEnabled=false
  traverse(ctx,s,false)
  reflect(ctx,s)
  // Smoke and fireflies can drift into the picture before their parent
  // tree or chimney. Include their full excursion at either screen edge.
  const first=spanAt(camera-84).start
  let start=first
  const opacity=ctx.globalAlpha
  while (start<camera+724) {
    const a=tile(s,start)
    const {sheet,top,height}=a.plate
    const offset=start-camera
    if(offset<640 && offset+a.w>0) {
      if(s.night<1) ctx.drawImage(sheet,0,0,a.w,height,offset,top,a.w,height)
      if(s.night>0) {
        ctx.globalAlpha=opacity*s.night
        ctx.drawImage(sheet,0,height,a.w,height,offset,top,a.w,height)
        ctx.globalAlpha=opacity
      }
    }
    start+=a.w
  }
  // Neighbouring plates can catch the same spreading glow.
  for(let x=first; x<start;) {
    const a=cache.get(x)!
    if(!a.town) {
      details(ctx,s,a.motions,x-camera)
      neighbour(ctx,s,a,x-camera)
    }
    x+=a.w
  }
  // Spread one offscreen plate over five frames, ahead of her stride.
  if(s.travel!==0) {
    const before=spanAt(first-1).start
    const a=s.travel<0?before:start, b=s.travel<0?start:before
    if(!cache.has(a)) prepare(s,a)
    else if(!cache.has(b)) prepare(s,b)
  }
  ctx.restore()
}

export function drawTrailFront(ctx: Ctx, s: Walk): void {
  ctx.save()
  ctx.imageSmoothingEnabled=false
  traverse(ctx,s,true)
  ctx.restore()
}
