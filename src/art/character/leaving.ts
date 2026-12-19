/** Two short physical transitions between the bench and the walk. These
 * are posed against the same floor, piano and luggage as the rest of play. */
import type { Actor } from '../types'
import { cross, mix, ramp, sat, type Point } from './raster'
import { poseFor, type Arm, type Figure, type Leg } from './rig'

const displaced = (p: Point, x: number, y: number): Point => [p[0]+x,p[1]+y]
const blendLeg = (start: Leg, end: Leg, t: number): Leg => ({
  hip: cross(start.hip,end.hip,t),
  knee: cross(start.knee,end.knee,t),
  ankle: cross(start.ankle,end.ankle,t),
  angle: mix(start.angle,end.angle,t)
})
const blendArm = (start: Arm, end: Arm, t: number): Arm => ({
  shoulder: cross(start.shoulder,end.shoulder,t),
  elbow: cross(start.elbow,end.elbow,t),
  wrist: cross(start.wrist,end.wrist,t),
  tip: cross(start.tip,end.tip,t),
  fingers: t < .5 ? start.fingers : end.fingers,
})
function blend(first: Figure, last: Figure, t: number): Figure {
  return {
    ...(t<.5 ? first : last),
    hip: cross(first.hip,last.hip,t),
    shoulder: cross(first.shoulder,last.shoulder,t),
    neck: cross(first.neck,last.neck,t),
    tilt: mix(first.tilt,last.tilt,t),
    nearArm: blendArm(first.nearArm,last.nearArm,t),
    farArm: blendArm(first.farArm,last.farArm,t),
    nearLeg: blendLeg(first.nearLeg,last.nearLeg,t),
    farLeg: blendLeg(first.farLeg,last.farLeg,t),
    pass: mix(first.pass,last.pass,t),
    curls: mix(first.curls,last.curls,t)
  }
}

/** At the end her feet have moved 12 px toward the bag and she is facing
 * it. The two hands may leave the closed lid at different times. */
export function rising(a: Actor, progress: number): [Actor, Figure] {
  const t = sat(progress)
  const initial = poseFor({...a,pose:'close',phase:1})
  const transfer = ramp(.36,.92,t)
  const dir = t<.82 ? 1 : -1
  const actor: Actor = {...a,x:a.x-12*transfer,face:dir,pose:'stand',phase:0}
  const end = poseFor(actor)
  const up = ramp(.28,.82,t)
  const weight = ramp(.035,.34,t)*ramp(.78,.34,t)
  const f = blend(initial,end,up)
  if (t<.82) {
    f.hip = displaced(f.hip, -2*weight, -1*weight)
    f.shoulder = displaced(f.shoulder, 7*weight, 5*weight)
    f.neck = displaced(f.neck, 10*weight, 7*weight)
    f.tilt += .33*weight
  }
  f.look = ramp(.64,.82,t)*ramp(.99,.82,t)
  f.shoulder[0] *= 1-f.look
  f.neck[0] *= 1-f.look
  f.tilt *= 1-f.look
  f.curls *= 1-f.look
  // Rotate on the planted near foot. The other boot takes the short
  // crossing step. During the turn one heel is always on the floor.
  const leg = (near:boolean): Leg => {
    const from = near ? initial.nearLeg : initial.farLeg
    const to = near ? end.nearLeg : end.farLeg
    const tuck = near ? ramp(.01,.33,t) : ramp(.33,.86,t)
    const unload = Math.sin(tuck*Math.PI)
    const dx = mix(from.ankle[0],-12-to.ankle[0],tuck) + transfer*12
    const ankle: Point = [dir*dx,mix(from.ankle[1],to.ankle[1],tuck) - unload*(near ? 3 : 5)]
    let knee:Point = cross(from.knee,to.knee,up)
    knee[0] = mix(from.knee[0],near?13:20,tuck)
    knee[0] = mix(knee[0],to.knee[0],ramp(.44,.9,t))
    knee[0] = mix(knee[0],ankle[0],f.look)
    knee[1] += unload*(near?1:3)
    return {hip:displaced(f.hip,near?-1:2,near?0:-1),knee,ankle,
      angle:mix(from.angle,to.angle,tuck)+unload*.23}
  }
  f.nearLeg = leg(true)
  f.farLeg = leg(false)
  const arm = (near:boolean): Arm => {
    const from = near ? initial.nearArm : initial.farArm
    const to = near ? end.nearArm : end.farArm
    const release = near ? ramp(.03,.35,t) : ramp(.24,.56,t)
    const lower = near ? ramp(.36,.75,t) : ramp(.55,.8,t)
    const mid:Arm = {
      shoulder: displaced(f.shoulder,near?-2:2,1),
      elbow: displaced(f.shoulder,near?-2:5,17),
      wrist: [near ? 16 : 27,near ? -54 : -57],
      tip: [near ? 20 : 30,near ? -49 : -51],
      fingers: 'relax'
    }
    const arm = blendArm(blendArm(from,mid,release),to,lower)
    arm.shoulder = mid.shoulder
    // Follow the lid for as long as a hand is still resting on it.
    arm.wrist[0]+=transfer*12*(1-release)
    arm.tip[0]+=transfer*12*(1-release)
    // The near sleeve moves beyond the body contour before she turns.
    const sign = near ? -1 : 1
    arm.shoulder[0] = mix(arm.shoulder[0],sign*10,f.look)
    arm.elbow[0] = mix(arm.elbow[0],sign*14,f.look)
    arm.wrist[0] = mix(arm.wrist[0],sign*12,f.look)
    arm.tip[0] = mix(arm.tip[0],sign*12,f.look)
    return arm
  }
  f.nearArm=arm(true)
  f.farArm=arm(false)
  return [actor,f]
}

/** In the reach the knuckles bend around the grip at (116,248).
 * A planted foot and an independently swinging arm sell the weight. */
export function collecting(a: Actor, progress: number): Figure {
  const t = sat(progress)
  const rest = poseFor({...a,pose:'stand',phase:0})
  const lift = ramp(.535,.98,t)
  const walk = poseFor({...a,pose:'carry',phase:0})
  const f = blend(rest,walk,lift)
  const bend = ramp(.03,.49,t) * (1-lift)
  f.hip = displaced(f.hip,-5*bend,18*bend)
  f.shoulder = displaced(f.shoulder,11*bend,27*bend)
  f.neck = displaced(f.neck,14*bend,31*bend)
  f.tilt += .48 * ramp(0,.32,t)*ramp(1,.67,t)
  const leg = (near:boolean): Leg => {
    const loaded = near ? rest.nearLeg : rest.farLeg
    const first = near ? walk.nearLeg : walk.farLeg
    const step = near ? ramp(.7,1,t) : ramp(.82,1,t)
    const leg = blendLeg(loaded,first,step)
    leg.hip = displaced(f.hip,near?-1:2,near?0:-1)
    leg.knee = cross(leg.knee,near ? [13,-24] : [21,-29],bend)
    leg.ankle[1] -= Math.sin(step*Math.PI)*(near ? 4 : 0)
    return leg
  }
  f.nearLeg = leg(true)
  f.farLeg = leg(false)
  const grasp = ramp(.035,.49,t) * (1-lift)
  f.nearArm.shoulder = displaced(f.shoulder,-2,1)
  f.nearArm.elbow = cross(f.nearArm.elbow,[13,-47],grasp)
  f.nearArm.wrist = cross(f.nearArm.wrist,[23,-35],grasp)
  f.nearArm.tip = cross(f.nearArm.tip,[24,-30],grasp)
  f.nearArm.fingers = t > .45 ? 'grasp' : 'relax'
  f.farArm.shoulder = displaced(f.shoulder,2,1)
  f.farArm.elbow = cross(f.farArm.elbow,[1,-51],bend)
  f.farArm.wrist = cross(f.farArm.wrist,[-10,-37],bend)
  f.farArm.tip = cross(f.farArm.tip,[-12,-32],bend)
  return f
}
