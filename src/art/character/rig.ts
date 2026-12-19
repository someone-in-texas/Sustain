import type { Actor } from '../types'
import { phonePose } from './phone'
import { keyHand, testingLock, type KeyHand } from './lock'
import { TAU, cross, mix, ramp, sat, type Point } from './raster'
import { share, sipHand, tasting } from './sip'
import { atViewer, leanIn, steady } from './viewer'

const stride = [54, 76, 70, 54, 58, 68]
const hips = [45, 67, 65, 62, 51, 65]
const backs = [26, 33, 33, 32, 26, 35]
const ankles = [6, 8, 8, 8, 8, 8]

/** An animation curve through normalized keys. */
function arc(t: number, ...keys: [number, number, number][]): Point {
  for (let i = 1; i < keys.length; i++) {
    const [a,x,y] = keys[i - 1], [b,u,v] = keys[i]
    if (t <= b || i === keys.length - 1) return cross([x,y], [u,v], ramp(a,b,t))
  }
  return [0,0]
}
function joint(a: Point, b: Point, upper: number, lower: number, bend: number): Point {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const r = Math.hypot(dx,dy) || .001
  const k = sat((upper * upper - lower * lower + r * r) / (2 * r * r))
  const h = Math.sqrt(Math.max(0, upper * upper - (r * k) ** 2)) * bend / r
  return [a[0] + dx * k + h * dy, a[1] + dy * k - h * dx]
}

export interface Leg {
  hip: Point
  knee: Point
  ankle: Point
  angle: number
}
export type Fingers = 'relax' | 'key' | 'wood' | 'button' | 'hold' | 'offer' | 'take' | 'toss' | 'grasp' | 'point' | 'phone' | 'pinch' | 'index' | 'can' | 'palm'
export interface Arm {
  shoulder: Point
  elbow: Point
  wrist: Point
  tip: Point
  fingers: Fingers
  note?: number
  roomKey?: KeyHand
}

export function poseFor(a: Actor) {
  const id = a.role === 'companion' ? 4 : a.role === 'observer' ? 5 : a.age
  const small = id === 0 || id === 4, elder = id === 3, kid = id === 0
  const pose = a.pose, phase = sat(a.phase)
  const viewer = a.viewer && (pose==='stand'||pose==='walk') ? atViewer(a) : undefined
  const walk = pose === 'walk' || pose === 'carry', throwStone = pose === 'throw'
  const bounce = pose === 'bounce', turn = pose === 'turn'
  const rest = pose === 'rest'
  const stoop = pose==='stoop' ? ramp(0,.21,phase)*ramp(.97,.51,phase) : 0
  const catchStone = pose==='stoop' ? ramp(.04,.27,phase)*ramp(.92,.48,phase) : 0
  const soda = pose==='soda'
  const lock = pose==='unlock' ? testingLock(phase,a.age,a.reduced) : undefined
  const tastingPeach = a.sip!==undefined && a.age===2 && pose==='stand' && id!==5 ?
    tasting(a.sip,id===4,a.reduced) : undefined
  const press = soda ? ramp(0,.23,phase)*ramp(.64,.34,phase) : 0
  const glance = soda ? ramp(.31,.5,phase)*ramp(1,.78,phase) : 0
  // Both objects are close. She shifts her weight to the back foot so
  // there is space for the chain and for her hand in front of her face.
  const lamp = pose==='pull', ice = pose==='ice'
  const poise = lamp || ice ? ramp(0,.23,phase)*ramp(1,.66,phase) : 0
  const handUp = lamp ? ramp(.025,.32,phase)*ramp(.965,.59,phase) :
    ice ? ramp(.02,.25,phase)*ramp(.95,.57,phase) : 0
  const tug = lamp ? ramp(.32,.49,phase)*ramp(.91,.6,phase) : 0
  const rap = ice ? ramp(.25,.36,phase)**2*ramp(.5,.39,phase) : 0
  const settle = lamp ? ramp(.56,.715,phase)*ramp(1,.79,phase) :
    ice ? ramp(.395,.535,phase)*ramp(.98,.65,phase) : 0
  const call = pose === 'phone'
  const toHook = call ? ramp(.01,.13,phase)*ramp(.34,.17,phase) +
    ramp(.67,.83,phase)*ramp(.98,.86,phase) : 0
  const toEar = call ? ramp(.2,.37,phase)*ramp(.81,.69,phase) : 0
  // Find the spiral first. The hand comes up a beat later and falls
  // before her gaze leaves the sky.
  // If a stone is thrown now, fold this gesture into the existing
  // backswing. Both people return to the ordinary throw before release.
  const at = a.fromPoint ?? phase
  const question = pose==='point' ? 1 : a.fromPoint===undefined ? 0 :
    throwStone ? ramp(.15,0,phase*.8) : pose==='stoop' ? ramp(.21,0,phase) : 0
  const leading = id!==4 && question>0
  const seeking = leading ? question*ramp(0,.17,at)*ramp(1,.835,at) : 0
  const raised = leading ? ramp(.05,.34,at)*ramp(.955,.68,at) : 0
  const pointing = raised*question
  // The child follows her finger for an instant. The water wins.
  const following = id===4 && question>0
  const sky = following ? question*ramp(.295,.445,at)*ramp(.71,.51,at) : 0
  const water = following ? question*ramp(.51,.71,at)*ramp(1,.85,at) : 0
  // At the dock one 3.8-second gesture ties the two people together.
  // Their feet are 66px apart. Hands meet over the same pebble, 32px
  // from the pianist, before she turns it in the light.
  const gift = pose === 'offer', giving = gift && id===4
  const offering = giving ? ramp(0,.19,phase)*ramp(.8,.5,phase) : 0
  const taking = gift && !giving ? ramp(.18,.42,phase)*ramp(.68,.52,phase) : 0
  const attention = !gift ? 0 : giving ? .23*ramp(0,.11,phase)*ramp(.56,.26,phase) -
    .21*ramp(.29,.58,phase) : .41*ramp(.04,.19,phase)*ramp(1,.72,phase) +
    .08*ramp(.69,.81,phase)*ramp(.96,.85,phase)
  const whistle = pose === 'whistle' ? ramp(0,.13,phase)*ramp(1,.77,phase) : 0
  const seated = rest || pose === 'sit' || pose === 'play' || pose === 'listen' || pose === 'knock' ||
    pose === 'reach' || pose === 'close' || pose === 'look'
  // Left hand. When she faces us from the other side of the path this
  // changes the order of the layers. Leave the throwing hand free.
  const carriesToy = kid && a.rabbit && (rest || !seated)
  const watch=!viewer && (pose==='stand'||pose==='walk') ? a.glance : undefined
  const study=watch?.down??0
  const show=carriesToy&&watch?watch.show:0
  const nearToy = a.face<0 && !rest && !throwStone && !turn
  const pickup = carriesToy && (walk || pose==='stand') && Math.abs(a.x-152)<44 ?
    sat(a.rabbitLift??1) : 1
  const crouch = ramp(0,.27,pickup)*ramp(.83,.32,pickup)
  const tuck = throwStone ? ramp(0,.19,phase)*ramp(1,.76,phase) : turn ? 1 : 0
  const t = a.t + (id > 3 ? id * 5.43 : .7)
  const motion = a.reduced ? 0 : 1
  const wind = motion * a.wind * a.face
  const wave = Math.sin(t * 1.7) * .6 + Math.sin(t * 3 + .5) * .4
  const breath = Math.sin(t * [1.67,1.39,1.49,1.31,1.69,1.19][id] - 1.2) * .8 * motion
  const blink = ((t + Math.sin(.93 * t) * .28) % 4.93 < .13) || ((t * .9) % 11.3 > 11.16)
  const sit = seated ? 1 : 0
  // She has to get a knee onto the piano stool before she can reach the
  // recorder. The reverse motion seats her before the legs swing free.
  const climbing = pose === 'reach' ? Math.min(phase,1.08-phase) : 0
  const reach = ramp(.18,.49,climbing)
  // The pedal clicks first. Just once, we have an eighth of a second to
  // see her hands fall to the keys before the last chord sounds. She
  // keeps looking toward us a moment longer, then turns toward the sound.
  const answer = kid && !!a.returning && pose==='play'
  const asking = pose==='look'
  const landing = answer ? ramp(.008,.125/1.2,phase) : 1
  const look = asking ? ramp(.056,.26,phase) : answer ? ramp(.32,.095,phase) : 0
  const wait = asking ? look : answer ? 1-landing : 0
  const speaking = asking && phase>.384 && phase<.895
  const questionLift = asking ? motion * ramp(.684,.829,phase)*ramp(1,.887,phase) : 0
  const eyelids = asking && phase < .9 ? phase>.115 && phase<.154 :
    answer ? phase>.125 : lamp && poise>.8 ? phase>.51 && phase<.605 :
      sky+water>.1 ? at>.566 && at<.604 :
      ice && poise>.8 || lock && lock.look>.62 || seeking>.14 ? false : blink
  // A player's note or knock is on the very first frame. Each finger
  // can then release while the pedal is still keeping the sound alive.
  const key = Math.min(7,Math.max(0,a.key ?? 3))
  const play = pose === 'play' ? landing*(1-ramp(.14,.76,phase)) : 0
  const rebound = pose==='play' && !answer ? motion*ramp(.08,.39,phase)*ramp(.99,.44,phase) : 0
  const knock = pose === 'knock' ? 1 - ramp(.02,.62,phase) : 0
  const pressed = Math.max(knock, play * .56)
  const lift = pose === 'knock' ? ramp(0,.29,phase) * (1 - .42 * ramp(.42,.93,phase)) : 0
  const close = pose === 'close' ? phase : 0
  // At the far side of time she is still listening as her fingers
  // play the remembered figure. Keep this pose between consecutive notes.
  const listen = a.projected && seated ? 1 : answer ? ramp(.19,.55,phase) :
    pose === 'listen' ? 1 : pose === 'play' || pose === 'sit' || rest ? sat(a.sustain * 1.18) : 0
  // Keep both the push and the landing on the moving mattress. Use the
  // same release and impact times as bounceFeet in places/motel.ts.
  const up = bounce ? Math.max(0,1-((phase-.5)/.26)**2) : 0
  const load = bounce ? ramp(0,.17,phase) * ramp(.24,.17,phase) + ramp(.76,.82,phase) * ramp(1,.82,phase) : 0
  const cycle = phase * TAU
  const pass = walk ? Math.sin(cycle) : 0
  const bob = walk ? (1 - Math.cos((phase - .065) * TAU * 2)) * .5 : 0
  const step = walk ? motion * Math.sin(2*cycle-.42) : 0
  const travel = throwStone ? arc(phase, [0,0,0],[.21,-6,10],[.44,8,6],[.64,6,4],[1,0,0]) : [0,0]
  const relax = Math.max(listen, seated ? .23 : 0)
  const sway = walk ? Math.sin(cycle - .4) * .75 : motion * Math.sin(.92*t) * .5
  const hip: Point = [
    sway - sit + reach * 6 + travel[0] * .48 - load * 3 - stoop*8 - poise*2,
    seated ? -54 - reach * 19 + (rest ? 1 : 0) : -hips[id] + (walk ? (1 - bob) * [2,2.8,2.6,1.8,2.3,1.9][id] : 0) + load * 9 + travel[1] + crouch*11 + stoop*24
  ]
  const strike = knock*3 + play*(.62 + key*.27)
  const lean = study*6+show*3+(walk ? [2,3,3,2,3,3][id] : 1) + (elder || id === 5 ? 3 : 0) +
    (turn ? (small ? 8 + Math.max(0,Math.sin(cycle))*3 : 4) : 0) +
    offering * 4 + taking * 7 + pointing * 2 + travel[0] * .75 +
    (rest ? 1 : seated ? 3 + strike - listen * 2 - look * 1.5 + reach * 8 + Math.sin(Math.PI * close) * 5 : 0)
  const shoulder: Point = [hip[0] + lean - crouch*4 + toHook*4 - toEar*2 +
    stoop*15 + press*(kid?8:4) + glance*3 - poise*(kid ? 2.4 : elder ? 7 : 4),
    hip[1] - backs[id] + (kid && seated ? -2 : 0) + breath - pressed * .8 - reach * 3 +
      relax + (elder ? 1 : 0) - up * 3 + load * 4 + (walk ? .3 * pass : 0) - pointing*2 +
      taking*3 + crouch*4 + stoop*16 + glance*1.6 - rebound*.65 + study*3.5 +
      handUp*(kid ? -1.5 : 1.1) + tug*2.1 - settle*.6*motion]
  const neck: Point = [shoulder[0] + (elder ? 2 : 1) + travel[0] * .45 + stoop*5 - step*.5,
    shoulder[1] - (kid ? 4 : 5) + step*.4 - listen + stoop*8 - questionLift]
  const gaze = motion * (ramp(.68,.99,Math.sin(t * .38)) + .4 * ramp(.79,.98,Math.sin(t * .84)))
  const tilt = (elder ? .04 : 0) + attention + (turn ? -.18 : 0) + (throwStone ? travel[1]*.02 : 0) +
    (rest ? -.06 - .2*listen - .11*gaze : seated ? .09 + (a.projected ? 0 : pressed * .07) - .49 * listen - look * .245 - reach * .45
      : (walk ? .02 * pass - gaze * (small ? .14 : elder ? .065 : .09) : -.12 * gaze)
        - whistle * (.25-.085*ramp(.3,.5,phase))) - up * .19 + load * .11
  const incline = toHook*(kid?-.17:.26) + toEar*(.05+.15*Math.sin(phase*14)) +
    press*(kid?.06:.23) + glance*.49
  // Follow the bead down, then look up to the shade. The ice tongs
  // get a shorter upward glance after the tap.
  const target = (kid ? (lamp ? .04 : -.11) : lamp ? .415 : .345) +
    tug*.135 - settle*(kid ? .33 : .255)
  let facing=mix(tilt+crouch*.49+incline+study,target,poise)
  if(seeking)facing=mix(facing,-.47,seeking)
  if(following)facing=facing*(1-sky-water)-.56*sky+.4*water
  // A child already looking down keeps looking down as they stoop.
  facing+=stoop*.82
  if(viewer)facing=leanIn(viewer,hip,shoulder,neck,breath,facing)
  if(lock) {
    hip[0]-=lock.look*(kid?2.5:1.5)
    shoulder[0]+=lock.shift
    neck[0]+=lock.shift
    shoulder[1]+=lock.lower
    neck[1]+=lock.lower
    facing=mix(facing,lock.gaze,lock.look)
  }
  if(tastingPeach) {
    const {dip,lean,bend,angle,attention}=tastingPeach
    hip[0]-=7*dip
    hip[1]+=17*dip
    shoulder[0]+=lean-7*dip
    shoulder[1]+=bend+17*dip
    neck[0]+=lean-4*dip
    neck[1]+=bend+21*dip
    facing=mix(facing,angle,attention)
  }
  if (a.projected) {
    // A single source pixel can skip two rows after the portrait is
    // sheared and enlarged. Let the collar take the breath and strike.
    // Retain the deliberate turns of her head. Remove roundoff at
    // half-pixel poses before the portrait is stamped.
    neck[0]=Math.round((neck[0]-sway-strike)*4096)/4096
    neck[1]=Math.round((neck[1]-breath+pressed*.8+rebound*.65)*4096)/4096
  }
  const headAngle = a.projected ? facing : Math.round(facing*14)/14
  const sip = tastingPeach && share(tastingPeach,neck,headAngle)
  const phone = call ? phonePose(phase,neck,headAngle,t,a.reduced) : undefined
  const curls = motion * (wave * .62 + wind * 1.7) + (walk ? 1.05 * Math.sin(2*cycle-.1) : 0)
    + (bounce ? -2 * Math.sin(phase * TAU) : 0)
  const leg = (near: boolean): Leg => {
    const start: Point = [hip[0] + (near ? -1 : 2), hip[1] + (near ? 0 : -1)]
    if (seated) {
      // The foot nearest the viewer has a little pendulum of its own.
      const swing = motion * (Math.sin(t * 2.14 + (near ? 0 : 1.76)) * .6 + .4 * Math.sin(t * 3.26))
      const dx = swing * (kid ? (rest ? 6 : 4) : .6)
      // Her right heel rests just behind the pedal. The sole under the
      // ball of that boot follows the five pixels of travel at the toe.
      const foot = !kid && !near && !rest
      const dip = foot ? Math.round(5*sat(a.pedal??a.sustain)) : 0
      const toe = foot ? Math.asin((-11+dip)/15) : 0
      const c = Math.cos(toe), s = Math.sin(toe)
      const ankle: Point = kid ? [18 + dx + (near ? 0 : 3), -31 + (near ? 0 : -4) - swing * swing] :
        foot ? [37-Math.round(10*c-8*s),-12+dip-Math.round(8*c+10*s)] :
        [rest ? (near ? 24 : 31) : 18, near ? -8 : -11]
      const knee: Point = kid ? [17 + (near ? 1 : -1),-53] : [near ? 24 : 28, -46]
      const tuck = near ? ramp(.16,.39,climbing) : ramp(.04,.2,climbing)
      const folding = Math.sin(tuck * Math.PI)
      return {
        hip: start,
        knee: cross(knee, [near ? 9 : 5, -53], tuck),
        ankle: cross(ankle, [near ? -12 : -17, -55 - folding * 6], tuck),
        angle: mix(kid ? .24 - dx * .031 : foot ? toe : near ? 0 : -.08, 1.03, tuck)
      }
    }
    const u = (phase + (near ? 0 : .5)) % 1
    const swing = sat((u - .54) / .46)
    // Keep the loaded foot planted for a little over half a stride, then
    // bring the heel up before it swings through and meets the ground.
    let dx = near ? -4 : 6
    let angle = 0, lift = 0
    if (walk) {
      dx = stride[id] * (.27 - u + ramp(.54,1,u))
      angle = .67 * ramp(.38,.61,u) * ramp(.84,.63,u) - .24 * (1 - ramp(0,.12,u) + ramp(.82,.97,u))
      lift = Math.sin(Math.PI * swing) * [7.5,9,8,5,8,6][id]
    } else if (bounce) {
      dx += (near ? -11 : 4) * up
      angle = up * (near ? .51 : .26)
      lift = up * (near ? 6 : 3)
    } else if (throwStone) {
      dx += (near ? -7 : 9) * ramp(0,.22,phase) * ramp(1,.72,phase)
      angle = near ? ramp(.19,.47,phase) * ramp(.92,.48,phase) * .53 : 0
    }
    // Contact follows the lowest *actual* outsole pixel as weight rolls
    // from heel to toe. On a planted foot the far boot may not float.
    const c = Math.cos(angle), s = Math.sin(angle)
    const sole = kid ? Math.max(6*c-3*s,6*c+10*s,4*c+11*s) :
      Math.max(8*c-5*s,8*c+10*s,7*c+13*s,5*c+14*s)
    const ankle: Point = [dx, -sole - lift - (near || walk ? 0 : 1)]
    // Load a straight leg quietly at rest. Add compression during
    // passing and toe-off without bending both knees into a crouch.
    const len = (hips[id] - ankles[id]) * (walk ? .499 : .501)
    const knee = joint(start, ankle, len * .98, len * 1.02, 1)
    return { hip: start, knee, ankle, angle }
  }
  const swing = throwStone ? .06 - .83*ramp(0,.165,phase) + 2.62*ramp(.145,.467,phase) - 1.79*ramp(.51,1,phase) : .06
  const arm = (near: boolean): Arm => {
    const side = near ? 1 : -1
    const start: Point = [shoulder[0] - 2 * side, shoulder[1] + 1]
    const upper = [15,20,20,19,16,20][id], lower = [14,18,18,17,15,18][id]
    const relaxed = upper + lower - 1
    let fingers: Fingers = 'relax'
    let note: number | undefined
    let wrist: Point = [start[0]+2, start[1]+relaxed]
    let tip: Point = [wrist[0]+2,wrist[1]+6]
    let elbow: Point | null = null
    if(lock&&near&&lock.ready>0) {
      const roomKey=keyHand(lock,start,relaxed,kid)
      wrist=roomKey.wrist
      tip=roomKey.tip
      elbow=joint(start,wrist,upper,lower,-1)
      return {shoulder:start,elbow,wrist,tip,fingers,roomKey}
    }
    if (sip) {
      const hand=sipHand(sip,near,start,relaxed)
      wrist=hand.wrist
      tip=hand.tip
      fingers=hand.fingers
    } else if (carriesToy && !rest && near===nearToy) {
      const drift = walk ? -Math.cos(cycle-.5)*3.4*motion : wave*motion*.65
      const palm:Point = [hip[0]-18+drift*.78,hip[1]+.2+drift*.34]
      const ear:Point = [(147-a.x)*a.face,-24]
      const grasp = ramp(.02,.26,pickup)*ramp(.59,.31,pickup)
      const fold:Point = [hip[0]-13,hip[1]-2]
      tip = cross(cross(palm,ear,grasp),fold,tuck)
      wrist = [tip[0]+2-tuck*5,tip[1]-6]
      const mid=cross(start,wrist,.55)
      elbow = [mid[0]-2.5-tuck*3,mid[1]-1]
      if(show&&watch) {
        const dip=Math.sin(Math.PI*show)
        // Arc through the low point of her arm before bringing the
        // rabbit up. The open ear is always pinned to the same fingers.
        tip=cross(tip,[watch.hand,watch.high],show)
        tip[1]+=dip*7.2
        wrist[0]=tip[0]+2-6*show
        wrist[1]=tip[1]-6+show
        elbow=cross(elbow,joint(start,wrist,upper,lower,-1),ramp(0,.27,show))
      }
      fingers = pickup<.26?'relax':'grasp'
    } else if (rest) {
      // Fold the wrists on the lap, well short of keyboard height.
      fingers = 'hold'
      tip = [kid ? 16 : 21, kid ? -58 : -55]
      wrist = [tip[0]-6,tip[1]-3-(near ? 0 : 1)]
      elbow = [start[0]+1,start[1]+upper]
    } else if (seated) {
      fingers = 'key'
      const keyX = 26 + key * 3
      const lead = (near && key <= 3) || (!near && key > 3)
      const x = lead ? keyX : near ? 28 : 41
      // In this view she covers four keys with each hand. The wrist
      // travels less than the fingertip. She opens the outer fingers to
      // reach a high note, then lets the hand float back after the key.
      const playing = pose==='play' && !answer
      const hand = lead ? key%4-1.5 : 0
      const span = (kid ? 8 : 9) + hand*1.12
      const restHeight = (answer ? 1-landing : 1-listen) * 2
      const float = lead ? rebound * (kid ? 2.2 : 1.8) : rebound * .6
      const dy = (lead ? (1-play)*restHeight : restHeight) + float +
        (playing && !lead ? play*(1.7+listen) : 0)
      tip = [x,-69-dy]
      const drop = lead && playing ? play*(kid ? .85 : 1.12) : 0
      wrist = [x-span, -72-dy-(lead ? (1-play)*restHeight : 1)-float*.7+drop]
      if ((pose==='play'||pose==='sit'||pose==='listen'||asking) && lead) note = key
      if (pose === 'knock' && near) {
        const wood: Point = [40 - lift * 5, -77 - lift * 10]
        const release = a.projected ? ramp(.43,1,phase) : 0
        if (release<.8) fingers = 'wood'
        tip = cross(wood,tip,release)
        wrist = cross([wood[0]-7,wood[1]-3+lift*3],wrist,release)
      }
      if (pose === 'reach') {
        if (near) {
          fingers = 'button'
          const press = ramp(.48,.55,phase) * ramp(.64,.58,phase)
          const raise = ramp(.11,.48,climbing)
          tip = cross([27,-72], [37,-139 + 3*press], raise)
          wrist = cross([19,-74], [31,-136 + press], raise)
        } else {
          tip = [30,-69]
          wrist = [24,-72]
        }
      }
      if (pose === 'close') {
        fingers = 'hold'
        tip = [42 - 17*Math.sin(close*Math.PI/2) + (near ? 0 : 3),
          -71 - 16*Math.cos(close*Math.PI/2)]
        wrist = [tip[0] - 8, tip[1] - 2]
      }
      if (wait) {
        wrist[1] -= wait * (near ? 3 : 1)
        tip[1] -= wait * (near ? 2 : 1)
      }
      // A relaxed elbow is below the connection to the keys even though
      // the near upper arm foreshortens in this view.
      elbow = joint(start, wrist, upper, lower, -1)
      if (pose === 'reach' && near) {
        const extend = ramp(.09,.45,climbing)
        elbow = cross([8,-70], [26,-118], extend)
        elbow[0] += 6 * Math.sin(extend * Math.PI)
      }
      if (near && pose !== 'reach') {
        elbow[0] = Math.max(start[0] + 2, elbow[0])
        elbow[1] = Math.max(start[1] + upper * .76, elbow[1])
      }
    } else if (pose==='stoop') {
      // Reach past the forward knee to find a smooth stone of their own.
      // The first cast now clears the bent shoulder and knitted cap.
      const reach=near?catchStone:stoop
      wrist=cross(wrist,near?[24,-9]:[15,-22],reach)
      tip=cross(tip,near?[27,-2]:[18,-18],reach)
      if(near && phase>.34)fingers='grasp'
    } else if (handUp && near) {
      // The index draws back from the bucket before the rap. The hand
      // follows the chain through its ten pixels of travel, then opens
      // and falls away independently while the bead springs back up.
      const end:Point = lamp ? [17-settle*3.5,-84+10*tug+settle*5] :
        [18-(kid ? 4 : 5)*(1-rap)-settle, -90+(kid ? 7 : 3)*(1-rap)+settle*1.5]
      const dx=lamp ? (kid ? 4.5 : 6) : kid ? 5 : 8
      const dy=lamp ? (kid ? -5 : -2) : kid ? -6 : -2.5
      const angle=mix(1.36,Math.atan2(dy,dx),handUp)
      const span=mix(6.15,Math.hypot(dx,dy),handUp)
      wrist=cross([start[0]+Math.sin(.06)*relaxed,start[1]+Math.cos(.06)*relaxed],
        [end[0]-dx,end[1]-dy],handUp)
      wrist[0]+=Math.sin(handUp*Math.PI)*(kid ? 6 : 4)
      tip=handUp===1 ? end : [wrist[0]+Math.cos(angle)*span,wrist[1]+Math.sin(angle)*span]
      if (lamp && phase>=.32 && phase<=.56) fingers='pinch'
      else if (handUp>.68) fingers='index'
    } else if (soda && near) {
      const arc=Math.sin(press*Math.PI)
      fingers=press>.6?'button':'relax'
      wrist=cross(wrist,[31,-82],press)
      tip=cross(tip,[39,-80],press)
      wrist[0]+=arc*5
      tip[0]+=arc*8
    } else if (phone && near) {
      const {hand,grip}=phone
      fingers=hand>.79?'phone':'relax'
      const arc=Math.sin(hand*Math.PI)
      wrist=cross(wrist,[grip[0]-2,grip[1]+5],hand)
      tip=cross(tip,grip,hand)
      wrist[0]+=arc*8
      tip[0]+=arc*11
    } else if (turn && near) {
      fingers = 'grasp'
      // Both children stand on the same 23-pixel observatory step.
      tip = [34 + Math.sin(cycle)*10,(small ? -60 : -83) - Math.cos(cycle)*10]
      wrist = [tip[0]-6,tip[1]+3]
    } else if (pointing && near) {
      // Fold the arm in as it passes the child's cap. Only uncurl the
      // index once it can point past them, along the spiral's bearing.
      const down=Math.PI/2-swing
      const angle=mix(down,-.54,question*(1-(1-raised)**1.55))
      const span=relaxed*(1-.33*Math.sin(Math.PI*pointing))+.24*pointing
      wrist=[start[0]+Math.cos(angle)*span,start[1]+Math.sin(angle)*span]
      const aim=mix(mix(down,1.355,question),-.505,ramp(0,.72,pointing))
      const length=7-question+4*ramp(.91,.99,pointing)
      fingers=pointing>.91 ? 'point' : pointing>.29 ? 'grasp' : throwStone ? 'toss' : 'relax'
      tip=[wrist[0]+length*Math.cos(aim),wrist[1]+length*Math.sin(aim)]
    } else if (throwStone && near) {
      // One continuous low swing with a little follow-through above the
      // release. Aim the lifted fingers directly at the first stone sample.
      fingers = 'toss'
      const release:Point = [kid ? 42 : small ? 45 : 54, kid ? -62 : small ? -64 : -77]
      const span = upper+lower+6
      const x = Math.sin(swing), y = Math.cos(swing)
      const aim = ramp(.22,.4,phase)*ramp(.57,.4,phase)
      tip = cross([start[0]+span*x,start[1]+span*y],release,aim)
      wrist = [tip[0] - 7*x, tip[1] - 7*y]
    } else if (giving && near) {
      fingers = offering > .54 ? 'offer' : phase<.3 ? 'grasp' : 'relax'
      const angle = .06 + 1.21*offering
      const arm: Point = [start[0]+Math.sin(angle)*(relaxed-2),start[1]+Math.cos(angle)*relaxed]
      wrist = cross(arm,[30,-68],offering**3)
      tip = [wrist[0]+1+7*offering,wrist[1]+6-8*offering]
    } else if (gift && near) {
      fingers = phase<.24 || phase>.93 ? 'relax' : 'take'
      const meet = ramp(.17,.42,phase)
      const inspect = ramp(.5,.68,phase)
      const pocket = ramp(.745,.93,phase)
      const release = ramp(.93,1,phase)
      const gather = (a:Point,held:Point,examined:Point,away:Point) =>
        cross(cross(cross(cross(a,held,meet),examined,inspect),away,pocket),a,release)
      wrist = gather(wrist,[26,-75],[17,-87],[5,-67])
      tip = gather(tip,[32,-71],[22,-89],[3,-61])
    } else if (pose === 'whistle' && near) {
      fingers = whistle>.7 ? 'hold' : 'relax'
      const c=Math.cos(headAngle), s=Math.sin(headAngle)
      const lip: Point = [neck[0]+13*c+8*s,neck[1]-8*c+13*s]
      const away=Math.sin(whistle*Math.PI)
      tip = cross(tip,lip,whistle)
      wrist = cross(wrist,[lip[0]+1,lip[1]+7],whistle)
      tip[0]+=away*17
      wrist[0]+=away*13
      elbow = cross(joint(start,wrist,upper,lower,-1),[start[0]+14,start[1]+15],whistle)
    } else if (bounce) {
      const amplitude = ramp(.04,.37,phase)*ramp(.96,.61,phase)
      const angle = (near ? -1.7 : 2.1) * amplitude - load * .25
      wrist = [start[0] + Math.sin(angle) * relaxed,start[1]+Math.cos(angle)*relaxed]
      tip = [wrist[0] + Math.sin(angle) * 7,wrist[1]+Math.cos(angle)*7]
    } else {
      const loaded = pose==='carry' && near
      const swing = (loaded ? .11 : elder ? .28 : .46)
      const angle = walk ? -Math.cos(cycle-.16) * swing * side : .06 * side
      const lag = walk ? -Math.cos(cycle-.67) * swing * side : .05
      // A little flexion on the forward swing, strongest in the young
      // child. The weight of the satchel pulls the carrying arm straight.
      const flex = walk && !loaded ? ramp(-.1,swing,angle)*[3.7,2.4,2.8,1.5,3.8,2.2][id] : 0
      wrist = [start[0]+Math.sin(angle)*relaxed+flex*.32,start[1]+Math.cos(angle)*relaxed-flex]
      tip = [wrist[0]+1+Math.sin(lag)*6,wrist[1]+Math.cos(lag)*6]
      if (pose === 'carry' && near) fingers = 'grasp'
      if (throwStone && !near) {
        wrist[0] -= travel[0] * 1.75
        wrist[1] -= travel[1]
        tip = [wrist[0]+2,wrist[1]+5]
      }
    }
    if(viewer && near===(a.face===1)){
      const grip=steady(viewer,start,wrist,tip,upper+lower)
      wrist=grip.wrist
      tip=grip.tip
    }
    return { shoulder:start, elbow:elbow ?? joint(start, wrist, upper, lower, -1), wrist, tip, fingers, note }
  }
  const nearArm=arm(true), farArm=arm(false)
  const toy = carriesToy ? {
    pickup, front:nearToy||rest,
    ear:rest ? [19,-77] as Point : cross((nearToy?nearArm:farArm).tip,[hip[0]-13,hip[1]-23],tuck),
    stretch:rest ? 0 : ramp(.31,.65,pickup),
    angle:rest ? -.08 : ramp(.3,.66,pickup)*(.2+(walk ? Math.sin(cycle-.8)*.22 : wave*.04)*motion-tuck*.12)-show*.3+(watch?.swing??0),
    flop:motion * (walk ? Math.sin(cycle-.95) : .49*wave)+(watch?.swing??0)*2.3
  } : undefined
  return { id, small, kid, elder, seated, walk, pose, phase, blink:eyelids, wind, breath, curls, listen, look, toy, phone,
    play, speaking, whistle, sip, viewer,
    tilt: headAngle, sway, pass, up, hip, shoulder, neck, nearLeg: leg(true), farLeg: leg(false),
    nearArm, farArm }
}
export type Figure = ReturnType<typeof poseFor>
