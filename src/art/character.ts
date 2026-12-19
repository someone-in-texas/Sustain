import type { Actor, Ctx } from './types'
import { drawRabbit, drawSatchel } from './station/upright'
import { coat, collar } from './character/coat'
import { drawArm, shawl } from './character/hands'
import { rising, collecting } from './character/leaving'
import { paintFor } from './character/paint'
import { drawReceiver } from './character/phone'
import { portrait } from './character/portrait'
import { drawPlush } from './character/rabbit'
import { FLOOR, H, Ink, LEFT, W } from './character/raster'
import { poseFor, type Figure } from './character/rig'
import { drawLeg } from './character/shoes'

const ink = new Ink()
let stage: Ctx | undefined
let image: ImageData

function backing() {
  if (!stage) {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    // This surface is rewritten immediately after drawImage, sometimes
    // twice for one actor. Keep the tiny upload surface CPU-backed. With
    // deferred WebKit canvas copies the following actor otherwise replaces
    // the previous one, or her front sleeve replaces her whole body.
    // Leave all destination canvases and their acceleration unchanged.
    stage = canvas.getContext('2d',{willReadFrequently:true})!
    image = new ImageData(new Uint8ClampedArray(ink.pixels.buffer), W, H)
  }
  return stage
}

function present(ctx: Ctx, a: Actor, f: Figure, bag: boolean) {
  const layer=backing()
  const p = paintFor(a)
  ink.pixels.fill(0)
  if (f.toy && f.toy.pickup<.29) drawRabbit(ctx,143,a.y)
  drawLeg(ink,p,f,f.farLeg,false)
  if (f.toy && !f.toy.front) drawPlush(ink,p,f)
  drawArm(ink,p,f,f.farArm,false)
  drawLeg(ink,p,f,f.nearLeg,true)
  coat(ink,p,f)
  portrait(ink,p,f)
  collar(ink,p,f)
  if (f.toy?.front) drawPlush(ink,p,f)
  if (f.phone) drawReceiver(ink,p,f.phone)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.translate(Math.round(a.x),Math.round(a.y))
  ctx.scale(a.face,1)
  if (bag) {
    layer.putImageData(image,0,0)
    ctx.drawImage(layer.canvas,-LEFT-(a.face<0?1:0),-FLOOR)
    ink.pixels.fill(0)
    ctx.save()
    ctx.translate(Math.round(f.nearArm.tip[0]),Math.round(f.nearArm.tip[1]))
    ctx.scale(a.face,1)
    if (!a.reduced) ctx.rotate(.079 * f.pass)
    drawSatchel(ctx,a.night)
    ctx.restore()
  }
  drawArm(ink,p,f,f.nearArm,true)
  if (f.elder) shawl(ink,p,f)
  layer.putImageData(image,0,0)
  ctx.drawImage(layer.canvas,-LEFT-(a.face<0?1:0),-FLOOR)
  ctx.restore()
}

/** Draw a character anchored at the sole of the loaded foot or, seated,
 * at the floor directly beneath the piano stool. */
export function drawActor(ctx: Ctx, a: Actor): void {
  present(ctx,a,poseFor(a),a.pose==='carry')
}

/** Follow the physical ear, including its lag, on its own. */
export function toyAtHand(ctx:Ctx,a:Actor) {
  const f=poseFor(a),layer=backing()
  if(!f.toy)return
  ink.pixels.fill(0)
  drawPlush(ink,paintFor(a),f)
  layer.putImageData(image,0,0)
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.translate(Math.round(a.x),Math.round(a.y))
  ctx.scale(a.face,1)
  ctx.drawImage(layer.canvas,-LEFT-(a.face<0?1:0),-FLOOR)
  ctx.restore()
  return {x:a.x+a.face*f.toy.ear[0],y:a.y+f.toy.ear[1]}
}
/** Exit only. Start at (152,278) facing the upright. End at x140 facing left. */
export function drawGettingUp(ctx: Ctx, a: Actor, progress: number) {
  const [actor, figure] = rising(a,progress)
  present(ctx,actor,figure,false)
}
/** At (140,278) facing left. Hide the stationary bag at progress .52. */
export function drawCollect(ctx: Ctx, a: Actor, progress: number) {
  present(ctx,a,collecting(a,progress),progress>=.52)
}
