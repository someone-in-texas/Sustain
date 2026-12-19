import type { Age, Ctx, Station } from './types'
import { drawCanopy, drawDepartures, drawLamp, drawWaitingBench, drawWall, prepareDepot } from './station/depot'
import { prepareIronwork } from './station/ironwork'
import { drawPlatform, drawDrift, drawFringe, preparePlatform } from './station/deck'
import { drawTree, drawNearPines, prepareTrees } from './station/tree'
import { drawTrain } from './station/train'
import { drawUpright, prepareUpright } from './station/upright'

export { drawCanopy, drawLamp, drawWaitingBench, drawWall, drawPlatform, drawTree, drawUpright }
export { drawRabbit } from './station/upright'

const approaches:Generator<void>[]=[]
function* approach(age:Age) {
  // As in drawStation, paint the firs first. Keeping their original place
  // in the drawing order also preserves WebKit's dusk rounding.
  yield* prepareTrees(age)
  yield* preparePlatform()
  yield* prepareIronwork(age)
  yield* prepareDepot(age)
  yield* prepareUpright(age)
}

/** The moving camera advances at most one piece of local scenery per
 * frame. A cut to the station can always finish the same work on demand. */
export function prepareStation(age:Age):boolean {
  return (approaches[age] ??= approach(age)).next().done===true
}

export function drawStation(ctx: Ctx, s: Station) {
  ctx.save()
  ctx.imageSmoothingEnabled = false
  drawNearPines(ctx, s)
  drawTree(ctx, s)
  drawPlatform(ctx, s)
  drawWaitingBench(ctx, s)
  drawDepartures(ctx, s)
  drawWall(ctx, s)
  drawCanopy(ctx, s)
  drawLamp(ctx, s)
  drawUpright(ctx, s)
  drawDrift(ctx, s)
  ctx.restore()
}

export function drawStationFront(ctx: Ctx, s: Station) {
  ctx.save()
  ctx.imageSmoothingEnabled = false
  drawFringe(ctx, s)
  if (s.train >= 0 && s.train <= 1) drawTrain(ctx, s)
  ctx.restore()
}
export { drawPost } from './station/ironwork'
