import type { Ctx } from '../../art/types'
import { grain, mix as tint, Print } from '../../art/valley/ink'
import { plate } from './atlas'
import { drawEarth } from './earth'
import { clamp, dice, mix, seedOf, smooth, TAU, terrain, windowAt, type Moment, type Point } from './model'
import { dot, halo, imprint, layer, light } from './paint'

const deepStars = plate(function* () {
  const w=816,h=456
  const film=new Print(w,h)
  const random=dice(362426)
  for(let y=0;y<h;y++) {
    if (y%7===0) yield
    for(let x=0;x<w;x++) {
      const wave=grain(x*.009+7,y*.019+6)-.5
      const g = grain(x*.035+14,y*.048+5)-.5
      const grainy = grain(x*.128,y*.121+23)-.5
      const d=y-343+x*.4+22*Math.sin(x/133)+22*wave+6*g
      const haze=Math.exp(-Math.abs(d)/61)
      const gas=clamp(.76*wave+.32*g+.13*grainy+.45)
      const cloud=Math.pow(gas,2)*haze
      const dust=clamp(1.1-Math.abs(d-12+g*13+grainy*5)/13)*haze
      const violet=tint(0x222a63,0x904084,.34+.7*wave)
      let color=tint(0x070c26,0x181742,clamp(gas*.37+haze*.38))
      color=tint(color,violet,clamp(cloud*.96 - dust*.22))
      if (random()>.987-.035*cloud) {
        const M=random()
        const star=random()>.36 ? 0xa1baff : 0xe3c8f7
        color=tint(color,star,.06+.76*M**4+.16*haze)
      }
      film.dot(x,y,color)
    }
  }
  return film.bake()
})

// A painted dust lane projected into the near plane of the tilted disc.
// The two main arms turn with the same pitch as the small eyepiece spiral.
const discW=902, discH=550, discR=420
const spiral = plate(function* () {
  const image=new Print(discW,discH,-discW/2,-discH/2)
  const random=dice(5981)
  const cc=Math.cos(-.3491), ss=Math.sin(-.3491)
  for(let y=-discH/2;y<discH/2;y++) {
    if(y%4===0) yield
    for(let x=-discW/2;x<discW/2;x++) {
      const u=(x*cc+y*ss)/discR,v=(-x*ss+y*cc)/discR/.41
      const r=Math.hypot(u,v)
      if (r>1.11)continue
      const n=(grain(9*u+7,8*v+6)-.5)*.64 + (grain(27*u,24*v)-.5)*.36
      const g=(grain(59*u+11,55*v)-.5)*.58 + (grain(119*u,104*v+5)-.5)*.42
      const a=Math.atan2(v,u)
      const arm=2*a-7.85*Math.log(r+.075)+n*2.4+g*.84
      const spur=Math.sin(3*a-10.7*Math.log(r+.155)+n*4)
      const small=grain(u*250+33,v*219)-.5
      const lane=Math.sin(arm+.53)
      const stars=clamp(.46+.57*Math.cos(arm) + n*.93 + g*.68 + small*.34)**2
      const emission=clamp(.3+spur*.24+Math.cos(arm)*.27+n+g*.5)
      const halo=smooth(1.02,.36,r+n*.22+g*.10)
      const dust=clamp(lane+n*.48+small*.44)**3
      const gas=clamp(.23+stars*.49+spur*.16+n*.42+g*.26+small*.24)
      const center=Math.exp(-4.2*r)
      const bulge=Math.exp(-Math.hypot(u,v*.61)*16)
      const bright=Math.exp(-Math.hypot(u,v*.57)*75)
      const field=random()
      let rgb=tint(0x373877,0x8a90ee,stars*.93)
      rgb=tint(rgb,0x88cdff,emission*.49)
      rgb=tint(rgb,0xf580a9,clamp(n*1.5+.21+g)**2)
      rgb=tint(rgb,0xffb77e,clamp(center*1.59+bulge*.75))
      rgb=tint(rgb,0xffdfa6,bulge*1.84)
      rgb=tint(rgb,0xffffe8,bright*4)
      const opacity=clamp(gas*halo+.11*halo+center*.76+bulge*1.3)
      const nearDust=.55+.38*smooth(-.04,.13,v)
      const cover=clamp(dust*nearDust*(1-smooth(.15,.025,r)))
      const alpha=opacity*(1-.48*cover)
      rgb=tint(rgb,0x2a163d,cover*.74)
      if (field>.984-.11*stars-.087*center) {
        const white = field>.996 ? 0xfff6de : random()>.3 ? 0xe7eaff : 0xffbfb8
        rgb=tint(rgb,white,(.27+random()*.72)*(1-.71*cover))
      } else if (field<.011*emission) {
        rgb=tint(rgb,0xff90b1,.85)
      }
      if(alpha>.005) image.dot(x,y,rgb,alpha)
    }
  }
  const stars=[] as {x:number;y:number;alpha:number;col:string;phase:number}[]
  for(let i=0;i<1850;i++) {
    const r=.05+random()*.77
    const a=3.925*Math.log(r+.075)+Math.PI*(i%2)+(random()+random()-1)*.79
    const u=r*Math.cos(a),v=r*Math.sin(a)*.41+(random()-.5)*.018
    stars.push({x:cc*u-ss*v,y:ss*u+cc*v,alpha:(.22+random()*.74)*smooth(.9,.38,r),phase:random()*TAU,
      col:i%5===0?'#ffb9a9':i%2 ? '#ffffec' : '#acddff'})
  }
  // Keep a dust lane, or a bright star on it, from blinking in and
  // out of a single pixel as the spiral recedes.
  const sheets=[image.bake()]
  for(let i=1;i<=4;i++){
    yield
    const w=Math.round(discW/2**i),h=Math.round(discH/2**i)
    const mini=layer(w,h,true)
    mini.imageSmoothingEnabled=true
    mini.drawImage(sheets[i-1],0,0,w,h)
    sheets.push(mini.canvas)
  }
  return {sheets,stars}
})

/**
 * Six large star-forming structures and the colder wisps between them.
 * The input coordinates are knots in continuous tidal streams. They
 * influence the dust *density*, rather than drawing lines on the sky.
 */
const tides=[
  [1.14,-168,161,-32,132,86,89,155,94,224,59,304,44,381,61,475,116,626,143,796,96],
  [1.26,-181,318,-82,278,64,245,144,223,230,210,297,176,332,126,381,61,447,-71,541,-150],
  [.86,179,-121,166,-32,86,89,61,158,64,245,126,336,118,430,67,525],
  [.91,-122,-41,-66,13,37,48,86,89,151,146,230,210,314,269,417,291,545,232,626,143,669,52,753,-67],
  [1.04,3,485,63,396,126,336,213,314,314,269,366,280,417,291,492,297,545,232,519,166,475,116,511,40,618,-27,737,-83],
  [.86,269,-143,243,-36,224,59,259,95,332,126,394,123,475,116,610,87,669,52,742,17,808,29],
  [.52,-122,-104,-66,13,-58,115,-82,278,19,333,126,336,257,382,302,472],
  [.61,155,94,192,122,243,133,297,176,314,269,344,343,379,388,384,469],
  [.43,179,-121,211,-96,295,-15,381,61,332,126,394,214,417,291,387,387,360,473],
  [.55,624,-92,618,-27,581,60,626,143,608,221,545,232,606,317,725,328,797,366],
  [.52,230,210,201,280,212,315,257,382,379,388,463,373,606,317,751,311],
  [.48,224,59,232,93,192,122,144,223,204,232,297,176,379,169,475,116,526,95,581,60],
]
function tideAt(v:number[],i:number,t:number) {
  const a=v[i-2], b=v[i], c=v[i+2], d=v[i+4]
  const m=(c-a)*.43, n=(d-b)*.43
  return mix(b,c,t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n)
}
const web=plate(function* () {
  const w=978,h=582
  const dx=(w-640)/2, dy=(h-360)/2
  const fine=new Float32Array(w*h)
  const broad=new Float32Array(w*h)
  const random=dice(7448)
  const stars:Point[]=[]
  for(const path of tides) {
    const weight=path[0]
    const oct=random()*80
    for(let j=3;j<path.length-4;j+=2) {
      if(j%4===3) yield
      const length=Math.hypot(path[j]-path[j+2],path[j+1]-path[j+3])
      const steps=Math.ceil(length*1.25)
      for(let i=0;i<steps;i++) {
        const t=i/steps, u=j*.5+t
        const m=grain(oct,2.82*u+.37)
        const k=grain(1.24*u,oct-2.2)
        const mass=(.45+1.6*m)*weight
        const spread=(5+16*k)*(1.32-.72*m)
        const x=tideAt(path,j,t)+dx+(grain(oct+1.4,2.85*u)-.5)*14
        const y=tideAt(path,j+1,t)+dy+(grain(4.12*u,oct+7.1)-.5)*8
        const curl=12*Math.sin(u*5.1+oct)
        for(let n=0;n<41*mass;n++) {
          const branch=n%5===1 ? .61 : n%8===0 ? -.51 : 0
          const width=spread*(branch!==0 ? .45 : (.51+random()**2*1.79))
          const X=x+branch*curl+(random()+random()-1)*width
          const Y=y+branch*spread+(random()+random()-1)*width
          const a=Math.round(X),b=Math.round(Y)
          if(a<1 || b<1 || a>=w-1 || b>=h-1)continue
          fine[a+b*w]+=random()**2
          const s=11+width*2.86
          const A=Math.round(x+(random()+random()-1)*s)
          const B=Math.round(y+(random()+random()-1)*s)
          if(A>=0 && B>=0 && A<w && B<h)broad[A+B*w]+=.23+random()*.67
          if(random()<.005*mass)stars.push({x:X,y:Y})
        }
      }
    }
  }
  const dust=new Print(w,h)
  for(let y=1;y<h-1;y++) {
    if(y%6===0)yield
    for(let x=1;x<w-1;x++) {
      const i=x+y*w
      const f=fine[i], b=broad[i]
      const soft=(fine[i-1]+fine[i+1]+fine[i-w]+fine[i+w])*.25
      if(!(f || b || soft))continue
      const cluster=grain(x*.014,y*.013)
      const small=grain(.053*x+.81,.047*y+3)
      const gas=.43+.56*cluster+.21*small
      const power=clamp(.068*b+.31*Math.sqrt(f)+.18*Math.sqrt(soft))
      const cold=tint(0x30377b,0x8987d1,cluster)
      let color=tint(cold,0xb76993,smooth(.27,.85,grain(.019*x-5,.022*y)))
      color=tint(color,0xffae8b,smooth(1.14,4.1,f+small*.51))
      color=tint(color,0xc7dfff,smooth(2.2,6,f*1.04))
      dust.dot(x,y,color,power*gas)
    }
  }
  const b=layer(w,h)
  b.drawImage(dust.bake(),0,0)
  for(let j=0;j<stars.length;j++) {
    if(j%730===0) yield
    const v=stars[j]
    const col=j%3 ? '#badbff' : '#ffc193'
    b.globalAlpha=.21+.63*random()
    dot(b,v.x,v.y,col)
    if(j%19===0) light(b,v.x,v.y,.43+.39*random(),.66,col)
  }
  b.globalAlpha=1
  return {canvas:b.canvas,dx,dy}
})

/** One distant light no matter where the walk began. */
export function bearing(s:Moment) {
  const w=smooth(.49,1,s.scale)
  const x=s.reduced ? 0 : terrain(s.seed+762,s.distance,1450)-.5
  const y=s.reduced ? 0 : terrain(s.seed+23,s.distance,939)-.5
  return {x:mix(528,475,w)+x*(42+76*w), y:mix(67,116,w)+y*(19+64*w)}
}

export function cluster(s:Moment) {
  const r=289*Math.exp((.646-s.scale)*8.65)
  const x=s.reduced ? 0 : terrain(s.seed+37,s.distance,846)-.5
  const y=s.reduced ? 0 : terrain(s.seed+52,s.distance,971)-.5
  return { x:229+.465*r+x*68,y:211-.148*r+y*39,r }
}

function sky(c:Ctx,s:Moment) {
  const t=s.reduced?0:s.t
  const offset=s.reduced ? 0 : terrain(s.seed+197,s.distance,3400)-.5
  const f=deepStars()
  c.drawImage(f,Math.round(-88+offset*143),-46)
  const spread=smooth(.68,.99,s.scale)
  if(spread>.001) {
    const far=web()
    const v=1+2.34*(1-spread)
    const focus=bearing(s)
    const ox=mix(233,475,spread), oy=mix(210,116,spread)
    const x=mix(cluster(s).x,focus.x,spread)-v*(ox+far.dx)
    const y=mix(cluster(s).y,focus.y,spread)-v*(oy+far.dy)
    c.globalAlpha=spread*.70
    imprint(c,far.canvas,x,y,v*far.canvas.width,v*far.canvas.height,1)
    c.globalAlpha=1
  }
  const d=windowAt((s.reduced ? 0 : s.distance)*.12,176)
  for(let j=-1;j<=4;j++) {
    const rand=dice(seedOf(s.seed+402,d.first+j))
    const x=j*176-d.offset
    for(let i=0;i<84;i++) {
      const u=x+176*rand(),v=rand()*360
      const pulse=.74+.26*Math.sin(.61*t+i)
      const k=(.13+rand()**4*.84)*pulse
      if(u < -9 || u >649)continue
      const col=i%7 ? '#a9c9ff' : '#ffd4b8'
      if(i%24===0) light(c,u,v,.25+k*.56,s.glow,col)
      else {
        c.globalAlpha=k
        dot(c,u,v,col)
        c.globalAlpha=1
      }
    }
  }
}

function galaxy(c:Ctx,s:Moment) {
  const a=smooth(.407,.56,s.scale)
  if(a<.001)return
  const {x,y,r}=cluster(s)
  const q=r/discR
  const {sheets,stars}=spiral()
  c.save()
  c.globalAlpha=a
  const w=discW*q,h=discH*q
  halo(c,x,y,r*.9,r*.51,'#4043a2',.34*s.glow)
  const stop=Math.log2(1/q)
  const level=clamp(Math.round(stop),1,sheets.length-1)
  imprint(c,sheets[level-1],x-w/2,y-h/2,w,h,smooth(level-.23,level+.23,stop),sheets[level])
  if(r>46) {
    const t=s.reduced?0:s.t*.18
    const strength=smooth(46,127,r)
    for(let i=0;i<stars.length;i++) {
      const point=stars[i]
      const X=x+point.x*r,Y=y+point.y*r
      if (X<0 || X>=640 || Y<0 || Y>=360)continue
      const pulse=.81+.17*Math.sin(t+point.phase)
      c.globalAlpha=strength*a*point.alpha*pulse
      if(i%38===0) light(c,X,Y,.74*pulse,s.glow,'#e1c5f9')
      else {c.fillStyle=point.col;c.fillRect(X,Y,1,1)}
    }
  }
  c.globalAlpha=a
  // The cooler rim and a small warm core separate as the whole disc
  // comes into view. Leave the eyepiece colours and the arms intact.
  const whole=smooth(550,295,r)*smooth(64,186,r)
  halo(c,x,y,r*.69,r*.32,'#657cf9',.095*whole*s.glow)
  halo(c,x,y,r*.29,r*.19,'#fb7e41',(.22+.056*whole)*s.glow)
  halo(c,x,y,r*.13,r*.08,'#ff944b',.42*s.glow)
  if (r<155) light(c,x,y,.83*smooth(155,84,r),s.glow,'#ffeac4')
  c.restore()
}

/** As the observer walks, lean dust lanes, elliptical globes and little
 * irregular galaxies travel past the same distant field at separate rates. */
function distant(c:Ctx,s:Moment) {
  if(s.scale<.52)return
  const zoom=smooth(.54,.99,s.scale)
  const drift=s.reduced ? 0 : s.distance
  const q=1.8-.96*zoom
  for(let layer=0;layer<2;layer++) {
    const cell=windowAt(drift*(layer===0?.17:.32),137)
    for(let j=-2;j<7;j++) {
      const base=137*j-cell.offset
      const n=cell.first+j
      const rand=dice(seedOf(s.seed+235+layer,n))
      for(let i=0;i<3;i++) {
        const X=base+rand()*137
        const Y=rand()*355
        const x=320+(X-320)*q,y=180+(Y-180)*q
        const kind=Math.floor(rand()*4)
        const radius=2+rand()**3*(10+10*layer)
        const r=radius*q
        const color=rand()>.55?'#f2a9ab':'#b1c7ff'
        const rotation=rand()*TAU
        const stretch=kind===1 ? .16+rand()*.22 : .33+rand()*.61
        const pitch=rand()*2+2.36
        if(x < -54 || x>694 || y < -54 || y>414) continue
        const sprinkle=dice(seedOf(n+83,layer*4+i))
        c.save()
        c.translate(x,y)
        c.rotate(rotation)
        c.scale(1,stretch)
        c.globalAlpha=zoom*(layer===0?.54:.79)
        halo(c,0,0,r*1.3,r*1.3,color,.57*s.glow)
        halo(c,0,0,r*.52,r*.51,'#ffcfaa',.76*s.glow)
        const value=c.globalAlpha
        // Changing the count with the zoom re-seeded every arm.
        const N=Math.ceil(5*radius)
        for(let k=0;k<N;k++) {
          const rho=r*(.12+.84*k/N)
          const phase=(kind===2?pitch*Math.log(rho/r+.12)+Math.PI*(k%2):k*5.18)+sprinkle()*.42
          const xx=Math.cos(phase)*rho
          const yy=Math.sin(phase)*rho
          c.globalAlpha=value*(.22+.57*sprinkle())*q
          if(kind!==1 || Math.abs(yy)>r*.18){
            c.fillStyle=k/N<.3?'#ffd5a2':color
            c.fillRect(xx,yy,1,1)
          }
        }
        c.restore()
      }
    }
  }
}

export function drawSpace(c:Ctx,s:Moment) {
  c.save()
  sky(c,s)
  distant(c,s)
  galaxy(c,s)
  drawEarth(c,s)
  c.restore()
}
