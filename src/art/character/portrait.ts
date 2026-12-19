import type { Ink } from './raster'
import type { Figure } from './rig'
import { eyeRim } from './viewer'
import type { Paint } from './paint'

/** The low camera sees her pause with one of her hands lifted. The
 * eyelashes turn first, then the far eye comes into view. A few compact
 * shapes suggest speech at the same time as the printed question. */
function question(b: Ink, p: Paint, f: Figure, shut: boolean) {
  const { face:s, ink:k, hair:h }=p
  const e=Math.round((1-f.look)*7)
  const n=Math.round(e*.8)
  b.fill(k[0],-10,-17,-7,-22,5,-23,11,-19,12,-15,12,-9,11,-7,9,-5,
    6+n*.4,-4,3+n*.4,-4,-3,-6,-8,-10)
  b.fill(s[2],-9,-16,-5,-21,6,-22,10,-18,11,-15,11,-9,10,-7,8,-6,
    6+n*.4,-5,3+n*.4,-5,-4,-8,-7,-11)
  b.fill(s[4],-5,-17,0,-21,7,-20,10,-18,11,-11,10,-8,7,-6,3,-6,-2,-8,-4,-12)
  b.fill(s[5],0,-17,6,-20,10,-18,11,-11,9,-8,7,-6,3,-6,2,-8,4,-10,1,-12)
  b.fill(s[3],-4+e,-11,-1+e,-11,2+e,-10,1+e,-9,-2+e,-9)
  b.dot(s[2],-2+e,-10,1+e,-10,9,-10)
  b.line(s[6],11,-16,11,-10,10,-8,8,-6,6,-5,4,-5)
  b.dot(s[7],11,-12,10,-9,6,-6)
  b.line(s[3],4+n,-13,5+n,-11)
  b.line(s[2],4+n,-10,5+n,-10)
  b.dot(s[7],5+n,-11)
  // One cool catchlight in each eye. Anchor the very small iris shapes
  // after the head rotation so a rounding step can't erase a pupil.
  const c=Math.cos(f.tilt), d=Math.sin(f.tilt)
  const eye=(x:number,far:boolean)=>{
    b.at(Math.round(f.neck[0])+Math.round(x*c+13*d),Math.round(f.neck[1])+Math.round(x*d-13*c))
    const side=far ? -1 : 1
    b.line(s[1],-2*side,-3,0,-4,2*side,-4)
    if(shut) {
      b.line(k[0],-2*side,0,-side,1,side,1,2*side,0)
    } else {
      b.line(s[6],-2,1,2,1)
      b.line(k[0],-2,-1,-1,-2,1,-2,far ? 1 : 2,-1)
      b.fill(k[0],-1,-1,1,-1,1,0,0,1,-1,0)
      b.dot(h[3],1,1)
      b.dot(s[7],0,-1)
    }
    b.at(...f.neck,f.tilt)
  }
  eye(e,false)
  if(e<3)eye(8+Math.floor(e*.5),true)
  else if(!shut)b.line(k[0],10,-14,11,-14,11,-13)
  else b.dot(k[0],10,-13,11,-13)
  const x=4+n, t=f.phase
  b.at(Math.round(f.neck[0])+Math.round(x*c+7*d),Math.round(f.neck[1])+Math.round(x*d-7*c))
  if(f.speaking && (t<.505 || (t>.544 && t<.628) || (t>.65 && t<.741) || t>.79)) {
    const round=t>.435 && t<.741
    b.line(s[1],round?-1:-2,-1,1,-1)
    b.line(s[0],-1,0,round?0:1,0)
    b.dot(s[2],1,0)
    b.dot(s[6],0,1,1,1)
  } else {
    b.line(s[1],-2,-1,-1,0,1,0,2,-1)
    b.dot(s[6],0,1,1,1)
  }
  b.at(...f.neck,f.tilt)
}

/** Draw in neck space. A handful of expressive pixels stay recognizable
 * across all the changes to her hair, jaw, shoulders and costume. */
export function portrait(b: Ink, p: Paint, f: Figure) {
  const { id, kid, elder, neck, listen, look, blink, tilt, pose } = f
  const { face: s, hair: h, ink: k, brass: g, salt: silver } = p
  const friend = id === 4, watcher = id === 5
  const turn = look > (kid ? .34 : .53)
  const exchange = pose === 'offer' && f.phase > (friend ? .42 : .65) && f.phase < .96
  const eyes = f.sip && f.sip.t>1.43 && f.sip.t<4.4 ? f.sip.shut : blink
  const shut = eyes || listen > .48 || f.whistle>.44 ||
    (exchange && !friend && f.phase > .805 && f.phase < .85)
  const v = Math.round(f.curls)
  const tail = Math.round(f.wind * 2 - (f.walk ? 1.6 : 0))
  b.at(...neck, tilt)

  if (elder || id === 2) {
    // As she pivots away, the bun slips behind the head, then returns
    // from the other side. It should never jump from shoulder to shoulder.
    const low = elder ? 1 : -2
    b.at(neck[0]+16*look,neck[1]-3*look,tilt)
    // Hair gathered under the nape, one escaped strand and a ribbon.
    b.fill(h[0], -11,-12, -16,-12+low, -20,-10+low, -22,-5+low, -21,-2+low,
      -19,low, -15,1+low, -11,-1+low, -9,-6)
    b.fill(h[2], -15,-11+low, -19,-9+low, -21,-6+low, -20,-3+low,
      -17,low, -14,-1+low, -11,-5)
    b.fill(h[4], -14,-11+low, -18,-10+low, -21,-6+low, -17,-7+low, -17,-3+low,
      -15,-1+low, -16,-5+low, -13,-8)
    b.line(h[6],-20,-8+low, -18,-10+low, -14,-11+low, -12,-10)
    b.line(h[3], -16,-10+low,-19,-7+low,-19,-4+low,-18,-3+low)
    b.line(h[7], -19,-9+low, -16,-10+low)
    b.dot(h[5], -18,-5+low, -15,-7+low, -20,-4+low)
    b.line(h[4],-19,-10+low,-22,-10+low-v,-23,-8+low-v)
    b.line(h[3], -20,-3+low,-19,1+low,-16+tail,3+low-v)
    b.fill(h[2],-16,-9,-9,-12,-9,-6,-15,-5)
    b.line(h[5],-16,-8,-12,-10,-8,-11)
    b.line(h[4],-15,-6,-12,-8,-8,-9)
    b.line(h[0],-13,-11,-10,-3)
    b.line(p.teal[4], -14,-10,-12,-5)
    b.dot(g[4],-13,-10)
    b.at(...neck, tilt)
  } else {
    // Stepped outer contour and curls. The free ends lag the head by a
    // fraction of the stride, and the valley wind moves in world space.
    const e = id === 1 ? 1 : 0
    b.fill(h[0],-8,-19,-13,-16,-15,-10,-14,-8,-17+tail,-5+v,-17+tail,-1+v,
      -14+tail,2+e+v,-11,1+e,-8,3+e,-5,1,-2,2,1,-4,-1,-16)
    b.fill(h[1],-9,-14,-14,-10,-14,-5,-16+tail,-3+v,-14+tail,v,-11,-2,-10,1+e,-8,-4,-4,0,-2,-8)
    b.line(h[3], -15+tail,-1+v, -15+tail,-4+v, -12,-7,-12,-10)
    b.line(h[2], -9,-10,-11,-6,-12,-3,-11,0,-9,1+e)
    b.line(h[3], -13,-11,-15,-7,-18+tail,-5+v,-19+tail,-3+v,-18+tail,-1+v)
    b.line(h[4], -13,-12,-14,-9,-16,-7)
    b.dot(h[6], -16+tail,-5+v)
    b.line(h[4], -10,-6,-9,-3,-7,-2)
    b.dot(h[2],-10,-2,-13,-5,-14,-3+v)
  }
  // Neck falls into the coat, with the light catching a narrow line of skin.
  b.fill(k[0], -5,-12, 6,-9, 5,1, 8,6, -4,5)
  b.fill(s[1], -4,-11, 5,-9, 4,1, 6,5, -3,4)
  b.fill(s[3], 0,-6,4,-7,4,1,6,4,3,3)
  b.line(s[5], 5,-5,5,1,7,4)
  if (turn && elder && look > .83) {
    // A front view only in the few frames that she turns toward her bag.
    b.fill(k[0],-11,-18,-7,-22,6,-22,11,-17,10,-10,8,-6,3,-3,-3,-3,-8,-6,-10,-10)
    b.fill(s[2],-10,-17,-7,-21,6,-21,10,-17,9,-10,8,-7,3,-4,-3,-4,-7,-7,-9,-10)
    b.fill(s[4],-8,-15,-5,-21,5,-21,8,-16,8,-10,4,-6,0,-5,-4,-6,-8,-10)
    b.fill(s[5],1,-19,5,-19,8,-16,7,-11,5,-10,3,-12)
    b.line(s[1],-1,-14,-2,-10,0,-10)
    b.dot(s[6],0,-11,1,-10)
    b.line(s[1],-3,-8,0,-7,3,-8)
    b.line(s[5],-1,-6,1,-6)
    for (const i of [-1,1]) {
      b.line(h[1],i*3,-16,i*5,-17,i*7,-16)
      b.line(k[0],i*3,-14,i*6,-14)
      b.line(k[0],i*4,-14,i*4,-13)
      b.line(s[2],i*4,-12,i*6,-12,i*7,-13)
      b.line(s[2],i*4,-10,i*5,-8)
      b.dot(g[5],i*10,-8)
    }
  } else if (turn && kid) {
    question(b,p,f,shut)
  } else if (turn) {
    // A three-quarter turn on the way to the satchel.
    b.fill(k[0], -10,-17, -7,-22, 4,-23, 11,-19, 12,-11,11,-7,7,-3,
      3,-3,-5,-7,-9,-10)
    b.fill(s[2], -8,-17,-3,-21,5,-21,10,-18,11,-11,10,-8,7,-4,3,-4,-4,-8,-7,-11)
    b.fill(s[4], -3,-16, -1,-20,7,-21,10,-18,11,-11,10,-8,7,-4,4,-4,-1,-8)
    b.fill(s[5], 3,-18,8,-19,10,-16,10,-10,8,-9,7,-6,3,-7,5,-12)
    b.line(s[6], 11,-17,11,-10, 9,-6,7,-4,5,-4)
    b.dot(s[7],11,-13,10,-9)
    b.line(s[3],-2,-10,2,-10)
    b.dot(s[2],-2,-9,1,-9,9,-10)
    b.line(s[1],-2,-16,0,-17,3,-17)
    b.line(s[1],7,-17,10,-16)
    b.line(s[2],5,-13,6,-10,5,-10)
    b.dot(s[7],6,-11)
    if (shut) {
      b.line(k[0],-2,-13,0,-12,2,-12)
      b.line(k[0],7,-12,9,-12,10,-13)
    } else {
      b.line(s[6],-2,-12,2,-12)
      b.line(s[6],7,-12,9,-12)
      b.line(k[0],-3,-14,-1,-15,2,-14)
      b.line(k[0],6,-14,8,-15,9,-14)
      b.fill(k[0],-1,-14,1,-14,1,-12,-1,-12)
      b.fill(k[0],7,-14,8,-14,8,-12,7,-12)
      b.dot(s[7],0,-14,8,-14)
    }
    b.line(s[1],2,-7,4,-7,6,-8)
    b.dot(s[6],5,-6)
    if (elder) {
      b.line(s[2],-1,-11,2,-11)
      b.line(s[2],7,-11,9,-11)
      b.line(s[2],2,-10,1,-8)
      b.line(s[1],1,-8,3,-7,6,-7)
      b.dot(g[5],-7,-8)
    }
  } else if (kid) {
    // The child's cheek meets the jaw without a pronounced chin. Keep the
    // nose only one step beyond the cheek and give the bangs a soft line.
    b.fill(k[0],-8,-18,-4,-23,5,-23,10,-20,12,-17,12,-13,13,-11,12,-10,
      12,-8,10,-5,7,-4,3,-5,-1,-7,-5,-11)
    b.fill(s[2],-7,-17,-2,-22,7,-22,10,-19,11,-16,11,-12,12,-11,11,-9,
      11,-7,9,-6,6,-5,2,-6,-1,-9)
    b.fill(s[4],-3,-16,2,-21,8,-21,11,-18,11,-11,10,-8,8,-6,5,-6,
      1,-8,-2,-11)
    b.fill(s[5],4,-19,9,-19,11,-17,11,-13,12,-11,10,-10,11,-8,9,-6,6,-6,
      5,-8,7,-10,5,-13)
    b.fill(s[3],2,-11,5,-11,7,-10,6,-9,3,-9)
    b.dot(s[2],3,-10,5,-10)
    b.line(s[6],11,-17,11,-13,13,-11,11,-11)
    b.line(s[6],11,-10,11,-8,9,-6,7,-5)
    b.dot(s[7],12,-11,11,-15)
    b.line(s[1],5,-17,8,-18,10,-17)
    if (shut) {
      if(listen>.62){
        // Keep the low, gentle bow even when the one-pixel eyelid
        // lands halfway between grid rows.
        const c=Math.cos(tilt), d=Math.sin(tilt)
        b.at(Math.round(neck[0])+Math.round(8*c+13*d),Math.round(neck[1])+Math.round(8*d-13*c))
        b.line(k[0],-3,0,-1,0,1,-1,2,-2)
        b.dot(h[3],-3,-1)
        b.at(...neck,tilt)
      } else b.line(k[0],5,-14,7,-13,9,-13,10,-14)
      b.dot(s[3],5,-12)
    } else {
      b.line(s[6],5,-13,9,-13)
      b.fill(k[0],7,-15,9,-15,9,-13,8,-12,7,-13)
      b.line(k[0],5,-14,7,-15)
      b.dot(s[7],8,-15)
      b.dot(h[3],8,-12)
    }
    if(pose==='soda' && f.phase>.52 && f.phase<.95) {
      b.line(s[0],7,-9,8,-8,10,-8,11,-9)
      b.dot(s[6],8,-7,9,-7)
    } else {
      b.line(s[1],8,-9,9,-8,11,-8)
      if(listen>.7) b.dot(s[2],7,-9)
    }
    b.dot(s[6],9,-7)
    b.fill(s[1],-3,-12,-1,-13,1,-12,1,-8,-1,-8,-3,-10)
    b.line(s[4],-2,-12,0,-12,1,-11)
    b.line(s[3],-2,-11,-1,-9,0,-9)
    b.dot(s[0],-1,-10)
  } else {
    const bridge = watcher ? 1 : 0
    const d = elder ? -.5 : 0
    b.fill(k[0], -8,-18,-4,-23,4,-24,10,-20,12,-16,11,-13,14+bridge,-10,12,-9,
      12,-6,10,-3+d,6,-3+d,0,-7,-5,-10)
    b.fill(s[2], -7,-17,-4,-21,4,-23,9,-20,11,-16,10,-13,13+bridge,-10,
      11,-9,11,-6,9,-4+d,6,-4+d,0,-8,-4,-10)
    b.fill(s[4], 1,-16,3,-21,9,-20,11,-16,10,-13,13+bridge,-10,11,-9,
      11,-6,9,-4+d,6,-4+d,2,-7)
    b.fill(s[5], 5,-18,9,-18,10,-15,9,-13,12+bridge,-10,10,-9,11,-6,9,-5+d,
      6,-6,8,-9,5,-10,7,-13)
    b.line(s[6], 10,-18,11,-16,11,-13,14+bridge,-10,12,-10)
    b.line(s[6],12,-9,12,-6,10,-4+d,8,-4+d)
    b.dot(s[7],11,-15,13+bridge,-11,11,-6)
    b.line(s[2],6,-15,9,-15)
    b.line(s[3],4,-10,7,-10,6,-9)
    b.dot(s[2],4,-9,7,-10)
    b.line(s[1],5,-17,8,-18,10,-17)
    if (shut) {
      b.line(k[0],5,-14,7,-13,9,-13,10,-14)
      b.dot(h[3],5,-13)
    } else {
      b.line(s[6],6,-13,10,-13)
      b.line(k[0],5,-14,8,-15,10,-14)
      b.line(k[0],8,-14,8,-12)
      b.line(k[0],9,-14,9,-12)
      b.dot(s[7],8,-14)
      b.dot(s[1],7,-12)
      if(f.sip && tilt>.34)b.dot(k[0],9,-11)
    }
    if (exchange || f.sip?.smile) {
      b.line(s[1],7,-9,8,-8,11,-8)
      b.dot(s[6],9,-7,10,-7)
      b.line(s[3],3,-10,5,-11)
      b.dot(s[5],6,-10)
    } else if (friend && f.sip && f.sip.lip>.8) {
      b.line(s[1],9,-7,12,-7)
      b.dot(s[6],11,-6,12,-6)
    } else if (f.whistle>.44) {
      b.line(s[1],9,-8,13,-8,14,-7)
      b.line(s[6],11,-7,13,-7)
    } else {
      b.line(s[1],8,-8,9,-7,11,-7)
      b.dot(s[6],9,-6)
    }
    if (elder || id === 2) {
      b.line(s[2],5,-12,7,-11)
      b.dot(s[1],4,-13,7,exchange ? -9 : -8)
      if (elder) {
        b.line(s[3],10,-10,8,-9,7,-7)
        b.dot(s[2],3,-12,1,-7,4,-15)
        b.line(s[1],1,-6,4,-4)
        b.line(s[1],8,-8,10,-7,11,-7)
      }
    }
    // Helix and earring.
    b.fill(s[1],-3,-12,-1,-13,2,-11,1,-8,-1,-8,-3,-10)
    b.line(s[4],-2,-12,0,-12,1,-10)
    b.line(s[3],-2,-11,-1,-9,1,-9)
    b.dot(s[0],-1,-11,0,-10)
    if (id === 1 || id === 2 || elder) {
      b.line(g[3],-1,-8,0,-7)
      b.dot(g[6],0,-8)
    }
  }

  // Crown. Deep aubergine where the waves turn under, copper at their
  // crests. The side locks are short enough to leave the ear in profile.
  const front = kid ? -Math.round(look*6) : turn ? -6 : 0
  b.fill(h[0],-12,-7,-14,-13,-13,-19,-9,-24,-3,-26,3,-26,9,-24,12,-20,12,-17,
    9,-18,7,-21,5,-19,2+front,-15,2+front,-12,-1+front,-14,-4+front,-10,
    -2+front,-7,-5+front,-4,-8,-5)
  b.fill(h[1],-11,-8,-13,-15,-11,-20,-8,-23,-2,-25,5,-24,9,-22,10,-19,
    6,-22,3+front,-18,1+front,-16,-4+front,-16,-6,-11,-5,-8,-7,-6)
  b.fill(h[2],-12,-15,-10,-21,-5,-23,0,-25,-3,-22,-6,-20,-8,-15,-10,-12)
  b.fill(h[2],-6,-14,-4,-20,2,-25,6,-23,3,-23,0,-20,-2,-16,-4,-13)
  b.line(h[3],-12,-17,-9,-21,-6,-23,-3,-23)
  b.line(h[4],-10,-20,-8,-22,-5,-23)
  b.line(h[3], -11,-12,-9,-15,-8,-18)
  b.line(h[3], -6,-16,-4,-19,-2,-20)
  b.line(h[4],-4,-19,-2,-21,1,-22)
  b.line(h[3],-5,-9,-4,-12,-1,-17,1,-18)
  b.line(h[2],-9,-9,-7,-7,-7,-5)
  b.line(h[3], -2+front,-7,-4+front,-9,-4+front,-12)
  b.line(h[5],-6,-24,-2,-25,3,-25,6,-24)
  b.line(h[6],-2,-26,3,-26,9,-24,11,-21)
  b.line(h[5],-9,-23,-6,-25,-3,-25)
  b.line(h[6],5,-23,7,-22,9,-19,11,-18)
  b.line(h[4],2,-24,4,-22,4,-20,2,-17)
  b.dot(h[7],1,-26,6,-25,11,-20)
  b.dot(h[5],-7,-18,-6,-19,-1,-19,-9,-16)
  b.line(h[4], -2,-25,1,-27,5 + tail,-28-v,8+tail,-26-v)
  b.line(h[6],1,-27,4+tail,-28-v)
  b.line(h[5],7,-24,10+tail,-26-v,12+tail,-25-v)
  if (kid) {
    // The bob has a springy half curl on the lit side, and a few longer
    // unruly waves below the ear on the shadow side.
    b.fill(h[0],-8,-22,-12,-22,-16,-18,-17,-14,-15,-11,-17,-8,
      -16,-4,-12,-2,-9,-4,-10,-12,-6,-20)
    b.fill(h[1],-12,-21,-15,-18,-16,-14,-14,-10,-16,-8,-13,-6,-11,-8,
      -9,-14,-8,-18)
    b.line(h[3],-14,-18,-15,-15,-14,-11,-16,-8)
    b.line(h[4],-16,-17,-14,-20,-10,-23)
    b.line(h[6],-16,-18,-14,-20,-12,-21)
    b.line(h[3],-11,-19,-12,-15,-10,-12,-11,-8,-14,-6)
    b.line(h[5],-13,-16,-13,-15)
    const curl=Math.round(front*.7)
    b.line(h[3],-4+curl,-12,-6+curl,-8,-4+curl,-6,-4+curl,-4,-6+curl,-3)
    b.line(h[4],-4+curl,-12,-5+curl,-9,-3+curl,-7)
    b.line(h[3],-15,-5,-18+tail,-6+v,-20+tail,-4+v,-18+tail,-2+v)
    b.line(h[6],-20+tail,-5+v,-18+tail,-6+v)
    b.line(h[5],-9,-8,-9,-6,-8,-5)
    b.line(h[6],-10,-23,-8,-25,-4,-26)
    b.line(h[6],-4,-23,0,-25,4,-25)
    b.line(h[5],5,-25,7,-23,7,-20,5,-18)
    b.fill(h[1],3,-23,5,-22,5,-19,3,-17,2,-17)
    b.line(h[4],2,-23,3,-21,3,-19,2,-18)
    b.line(h[6],7,-22,9,-20,12,-20,14,-22)
    b.line(h[7],11,-20,13,-21)
    b.dot(h[5],-1,-16,0,-18)
  }
  if (id === 2) {
    b.line(silver[4],-12,-11,-9,-13,-4,-14,-2,-17,0,-18)
    b.line(silver[2],-9,-12,-6,-12,-4,-13)
    b.dot(silver[6],-3,-15)
  }
  if (elder) {
    b.fill(h[4],-10,-18,-7,-21,-2,-24,1,-24,-4,-18,-10,-13,-10,-15)
    b.line(h[5],-12,-16,-8,-20,-5,-22,-2,-23)
    b.line(h[5],-10,-11,-4,-15,-1,-19,3,-22)
    b.line(h[3],-10,-9,-6,-10,-4,-13)
    b.line(h[6],-12,-17,-9,-21,-6,-23)
    b.line(h[5],-2,-14,0,-17,2,-19)
    b.line(h[6],-9,-15,-6,-17,-4,-18)
    b.dot(h[7],-10,-19,-8,-20,-6,-21,-5,-19,-2,-17)
  }
  if (turn && elder) {
    b.fill(h[3],5,-23,11,-21,13,-16,12,-10,10,-8,9,-14,8,-17,4,-20)
    b.line(h[6],6,-23,10,-18,11,-12)
    b.line(h[5],4,-21,7,-19,8,-16)
    b.line(h[6],-7,-20,-9,-15,-9,-11)
    b.line(h[4],-5,-20,-8,-14,-8,-10)
    b.dot(g[6],-9,-8,10,-8)
  }
  if (friend) {
    const m = p.teal
    b.fill(k[0],-15,-11,-16,-16,-14,-24,-8,-29,1,-30,8,-28,12,-21,14,-17,10,-17,-1,-18,-11,-12)
    b.fill(m[3], -15,-14,-14,-22,-10,-26,-6,-28,2,-29,8,-27,12,-20,-2,-20)
    b.fill(m[4],-7,-26,-1,-29,6,-27,10,-23,11,-20,0,-22)
    b.fill(m[2], -15,-13,-14,-17,-8,-20,-1,-22,10,-21,13,-18,3,-19,-3,-18,-11,-13)
    b.line(m[5],-14,-17,-5,-21,2,-22,10,-21)
    for (let j=0;j<7;j++) {
      const x = -9+j*3, y = x < 0 ? -20 - Math.round(x/2) : -20
      b.line(m[4],x,y-1,x+1,y+1)
    }
    b.line(g[5],-3,-30,4,-29,8,-27,12,-21)
    b.fill(g[4], 6,-21,9,-21,9,-18,6,-18)
    b.line(g[0],7,-19,8,-20)
  }
  if (watcher) {
    b.fill(k[0],-14,-15,-11,-23,-6,-27,3,-28,10,-25,12,-20,19,-18,12,-17,-3,-19)
    b.fill(p.wool[1],-13,-16,-10,-23,-5,-26,3,-27,9,-24,11,-20,-4,-20)
    b.fill(p.wool[3], -5,-25,2,-27,8,-24,10,-21,0,-22)
    b.line(p.wool[4],-2,-27,5,-26,9,-24,11,-20,18,-18)
    b.line(k[1],-1,-26,-2,-21)
    b.line(p.wool[2],0,-20,8,-20,15,-18)
    b.line(g[5],13,-19,17,-18)
    b.dot(g[5],-9,-19)
    b.line(s[0],3,-7,5,-5,9,-4)
    b.dot(k[3],4,-9,5,-7,7,-6,9,-8)
  }
  b.at()
  if(f.viewer?.rim)eyeRim(b,p,f.viewer.eye)
}
