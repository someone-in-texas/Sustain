import type { Age, Ctx, Room } from './types'

export { bounceFeet, otherFeet, BED_TRANSFER, bedTransfer } from './places/motel'
import { observatory, lens } from './places/observatory'
import { ridge, prepareRidge } from './places/ridge'
import { lodge, prepareLodge } from './places/lodge'
import { lake, prepareLake } from './places/lake'
import { motel } from './places/motel'

export function prepareExterior(place:'motel'|'lake'|'ridge',age:Age) {
  return place==='motel'?prepareLodge(age):place==='lake'?prepareLake(age):prepareRidge(age)
}

/** Local stage coordinates. The live horizon can be sampled independently of foreground layers. */
export function drawExterior(ctx:Ctx, s:Room, place:'motel'|'lake'|'ridge', offset:number, valley?:HTMLCanvasElement) {
  ctx.save()
  ctx.imageSmoothingEnabled=false
  if(place==='lake') lake(ctx,s,offset,valley)
  if(place==='motel') lodge(ctx,s)
  if(place==='ridge') ridge(ctx,s,offset,valley)
  ctx.restore()
}

export function drawInterior(ctx:Ctx, s:Room, place:'motel'|'observatory') {
  ctx.save()
  ctx.imageSmoothingEnabled=false
  if (place==='motel') motel(ctx,s)
  else observatory(ctx,s)
  ctx.restore()
}

export function drawLens(ctx:Ctx,s:Room) {
  ctx.save()
  ctx.imageSmoothingEnabled=false
  lens(ctx,s)
  ctx.restore()
}
