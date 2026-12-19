import type { Age, Ctx, Station } from '../types'
import { cos, dice, floor, halo, heldNear, ink, max, min, PI, painting, place, plate, round, sin, staged, windAt } from './paint'
import type { Brush, Plate } from './paint'

const trees=([0,1,2,3] as const).map(age=>staged(()=>treePlate(age)))
const tips: Plate[] = []
const branches=5
const firs=staged(pinePlate)
const widthByYear = [.162,.46,.73,1]
const heightByYear = [.29,.58,.805,1]
const rind = ['#151024','#23152a','#35192a','#522029','#743128','#b65026','#f3862c','#ffba4d']
// Explicit parent-child paths. The oldest trunk doubles back into a broad arm
// over the piano. The same small fork and elbow can be found in the sapling.
const boughs = [
  [344,271,33, 344,259,30, 341,243,28, 342,220,26, 349,198,25, 353,176,23, 349,156,22, 339,138,19, 338,119,16, 345,98,14, 343,78,12, 332,56,10, 332,40,7, 322,29,4, 319,17,1],
  [350,162,15, 364,141,14, 387,128,12, 400,108,9, 417,99,6, 430,82,4, 447,70,2, 461,52,1],
  [346,155,17, 332,141,14, 316,135,12, 292,127,11, 271,129,9, 255,120,8, 241,115,6, 219,114,5, 205,105,4, 188,103,2, 179,94,1],
  [343,102,10, 362,79,9, 370,67,7, 370,49,6, 390,33,4, 409,31,2, 422,22,1],
  [382,131,8, 402,128,7, 425,134,5, 449,130,3, 465,118,1],
  [397,113,5, 399,88,4, 406,63,2, 402,54,1],
  [362,82,5, 389,74,4, 401,61,3, 427,55,1],
  [339,126,9, 321,111,8, 314,88,7, 301,74,4, 278,65,3, 263,49,1],
  [315,88,4, 311,67,3, 296,51,2, 294,31,1],
  [331,48,4, 348,35,3, 349,19,1],
  [294,127,8, 276,111,7, 267,92,4, 246,89,2, 226,72,1],
  [268,91,4, 259,71,3, 242,64,2, 238,48,1],
  [257,122,5, 245,131,4, 228,128,2, 220,132,1],
  [224,115,4, 211,122,3, 192,125,2, 186,133,1],
  [210,106,4, 209,91,2, 192,79,1],
  [189,103,2, 181,112,1, 164,109,1],
  [346,184,8, 326,167,7, 307,168,5, 293,157,3, 283,145,1],
  [308,168,4, 290,174,3, 277,170,1],
  [451,129,3, 459,139,2, 468,136,1],
  [427,86,4, 447,88,3, 456,99,2, 467,96,1],
  [415,99,3, 436,109,2, 439,122,1],
  [387,36,3, 380,19,2, 377,8,1],
]
const crowns = [
  [173,100,15,11],[191,113,18,12],[215,91,26,17],[241,110,22,14],
  [238,80,23,14],[268,94,20,14],[258,62,27,13],[279,48,25,17],
  [317,26,35,17],[292,37,27,15],[333,23,30,18],[357,14,24,21],
  [378,19,21,15],[402,32,32,28],[430,37,23,17],[358,51,33,20],
  [372,69,31,15],[408,62,29,18],[445,67,27,23],[458,82,20,13],
  [444,94,15,11],[404,88,18,11],[373,108,28,14],[344,89,19,21],
  [322,78,31,23],[280,123,21,9],[243,127,19,9],[279,150,16,13],
  [301,159,17,10],[419,120,30,12],[450,122,25,18],[466,107,13,10],
  [423,133,13,8],[214,128,14,8],[327,104,13,9],[306,107,17,12],
]
const foliage = [
  ['#211528','#2c1b2d','#4b3027','#795124','#b38723','#f6b52a','#ffe361'],
  ['#171427','#262132','#3d3029','#624b27','#9d7429','#d89e2c','#ffd557'],
  ['#1d1429','#2a1c2c','#482229','#763029','#b74620','#ef7b28','#ffb44e'],
  ['#1c132b','#2b1c32','#482327','#773627','#a96122','#e79326','#ffca46'],
]

/** A branch is swept along hand-placed taper points. Break the rim in places
 * where bark covers the edge, with occasional ochre reflected from the platform. */
function branch(b:Brush,pts:number[],age:Age,index:number) {
  const {p,l,e}=b
  const gw=widthByYear[age], gh=heightByYear[age]
  const rng=dice(39*index+7)
  const trunk: number[][]=[]
  const point=(j:number,d:number)=>pts[max(0,min(pts.length-3,j))+d]
  // Interpolate one growth line, then displace longitudinal strips along
  // its normals. Bark remains continuous even around the sharper elbows.
  const spline=(i:number,t:number,d:number)=>{
    const a=point(i-3,d),b=point(i,d),c=point(i+3,d),e=point(i+6,d)
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*b-3*c+e-a)))
  }
  for(let j=0;j<pts.length-3;j+=3) {
    const n=max(1,round(Math.hypot((pts[j+3]-pts[j])*gw,(pts[j+4]-pts[j+1])*gh)))
    for(let i=0;i<n;i++) {
      const x=344+(spline(j,i/n,0)-344)*gw, y=269+(spline(j,i/n,1)-269)*gh
      const w=max(.52,spline(j,i/n,2)*.5*(age===0?.099:gw))
      trunk.push([x,y,w])
    }
  }
  for(let i=0;i<trunk.length;i++) {
    const [x,y,w]=trunk[i]
    const a=trunk[max(0,i-1)],z=trunk[min(i+1,trunk.length-1)]
    const dx=z[0]-a[0],dy=z[1]-a[1]
    const n=max(.1,Math.hypot(dx,dy))
    const nx=-dy/n,ny=dx/n
    trunk[i].push(nx,ny)
    if(w>1.5) e(x,y,w,w,rind[0])
    else p(x,y,rind[0])
  }
  for(let i=0;i<trunk.length;i++) {
    const [x,y,w,nx,ny]=trunk[i]
    const side=nx*.8-ny*.32
    const active=age===0 ? 1 : max(0,min(1,(y-89)/74))
    const width=max(0,w-.8)
    const band=sin(.062*i+index)
    for(let u=-width;u<=width;u+=.85) {
      const n=u/w
      const tilt=band*.18+sin(i*.144+u)*.04
      const furrow=sin((tilt+n)*13+index)+.72*cos((n-tilt*.46)*28-index*.9+i*.024)
      const shadow=1.91+(side*n+1)*.41+furrow*.62+rng(.73)
      const edge=max(0,2.6*((side*n-.36)*2.1))
      const value=round(max(1,min(6,(shadow+edge)*(.67+active*.33))))
      p(x+nx*u,y+ny*u,rind[value])
    }
    if(i%2===0 && w<.8) p(x,y,rind[2+floor(rng(3))])
  }
  for(let j=0;j<max(2,trunk.length/9);j++) {
    const i=floor(rng(trunk.length))
    const [x,y,w,nx,ny]=trunk[i]
    const d=(nx*.8-ny*.3)>=0 ? 1 : -1
    const color=rind[min(7,(d>0?5:4)+floor(rng(3)))]
    let lastX=x+nx*w*d, lastY=y+ny*w*d
    const count=min(trunk.length-i,1+floor(rng(8)))
    for(let k=0;k<count;k++) {
      const [x,y,w,nx,ny]=trunk[i+k]
      const X=x+nx*max(.14,w-.56)*d,Y=y+ny*max(.14,w-.56)*d
      l(lastX,lastY,X,Y,color)
      lastX=X
      lastY=Y
    }
  }
}

function leaves(b:Brush, age:Age, motion:boolean, region=0) {
  const {p,r,e,l}=b
  const rng=dice(578)
  const gw=widthByYear[age], gh=heightByYear[age]
  const c=foliage[age]
  for(let i=0;i<crowns.length;i++) {
    const [u,v,w,h]=crowns[i]
    // Keep a small sprig recognisable before it has a crown.
    if(age===0 && ![0,3,8,10,13,18,21,27,30].includes(i)) continue
    if(age===1 && i%5===1) continue
    const x = round(344+(u-344)*gw), y=round(269+(v-269)*gh)
    const rx=w*gw, ry=h*gh
    const sun=sin(i*4.778)*.75+.6
    const n=age===0 ? 6 : floor(rx*ry*.146)+6
    if(!motion && age>0) {
      e(x,y,rx*.79,ry*.55,c[0])
      e(x+rx*.16,y-ry*.29,rx*.62,ry*.58,c[1])
    }
    for(let j=0;j<n;j++) {
      const a=rng(PI*2),scale=rng()**.57
      const X=round(x+cos(a)*rx*scale), Y=round(y+sin(a)*ry*scale)
      const sz=1+floor(rng(age===0?2:3))
      const z=-sin(a)*scale+cos(a)*scale*.6
      const t=age===0 ? 3+floor(rng(2)) : min(4,max(0,floor(.4+z*1.78+rng(1.6)+sun)))
      const drift=scale>.48 && t>=2 && j%3===0
      if(drift!==motion) continue
      if(motion && min(branches-1,max(0,floor((u-160)/64)))!==region) continue
      if(!motion) {
        if(age===0) l(x,y,X,Y,c[1])
        if(age>0) {
          r(X-sz,Y-sz,sz*2+1,sz+1,c[max(0,t-1)])
          r(X,Y-sz-1,sz+1,sz+2,c[t])
          r(X+sz,Y,sz,sz+1,c[t])
          r(X-1,Y+1,sz,sz,c[max(0,t-1)])
        } else {
          l(X,Y,X-1,Y+sz,c[1],2)
        }
      }
      const lit = min(6,t+1)
      l(X-sz,Y-1,X,Y-sz,c[lit])
      r(X,Y-sz,sz+1,1,c[lit])
      if(sz>1) r(X+1,Y-sz+1,sz,1,c[t])
      p(X+sz,Y-1,c[min(6,t+2)])
      if(t>=3) {
        p(X+1,Y-sz-1,c[min(6,t+2)])
        p(X-1,Y+1,c[lit])
      }
    }
  }
}

function* wood(b:Brush, age:Age) {
  const {p,path,e,l,r}=b
  for(let i=boughs.length-1;i>=0;i--) {
    if(age===0 && ![0,1,2,3,4,5,9,16].includes(i)) continue
    branch(b,boughs[i],age,i)
    if(i%5===0)yield
  }
  if(age===0) {
    // A narrow strip of cambium catches the last direct western light.
    path([344,265,343,254,343,246,346,239,346,234,344,226,344,220,345,216,343,208,343,202,340,196],rind[1],2)
    path([345,261,344,247,347,238,345,229,345,221,346,216,344,210,344,202,341,196],rind[5])
    path([345,230,337,225,331,225,326,222,319,221,316,219],rind[5])
    path([345,233,349,225,354,222,356,215,360,212],rind[6])
    path([350,225,355,226,361,229],rind[4])
    path([345,232,340,236,334,235],rind[5])
    path([344,228,342,222,337,218,335,213],rind[4])
    path([344,214,348,207,351,205,355,200],rind[5])
    for(const [X,Y] of [[319,220],[329,224],[335,213],[339,217],[344,210],[354,221],[361,213],[355,205],[360,229],[340,196]]) {
      l(X,Y,X-3,Y-4,'#ab7321',2)
      l(X,Y-2,X-3,Y-4,'#ebac22',2)
      l(X,Y,X+4,Y-3,'#b67022',1,2)
      p(X+4,Y-3,'#ffd448')
      p(X-3,Y-4,'#ffeb6e')
    }
    // A low pair of nursery stakes and two loops of climbing tape.
    path([331,268,334,244,336,221],rind[0],3)
    path([331,268,334,244,336,221],rind[4])
    path([333,250,335,230,336,221],'#e8802f')
    path([357,269,355,246,352,236],rind[0],3)
    path([357,268,355,245,352,236],rind[5])
    r(335,220,4,2,'#e19a50')
    r(351,236,4,1,'#eba147')
    path([334,233,345,236,345,238,334,235],rind[1],2)
    path([334,233,345,236,345,238,334,235],'#efb766')
    l(334,246,355,243,rind[0],2,2)
    l(334,246,355,243,'#f8bc62')
    l(334,247,355,244,'#bd692d')
    p(342,245,'#fff7ab')
    path([342,245,337,249,336,254],'#edb458')
  } else {
    const W=widthByYear[age]
    for(let i=-2;i<=2;i++) {
      const dx=round(i*6*W)
      path([345+dx,262,344+dx,266,344+dx*1.8,269],rind[0],4)
      path([345+dx,262,344+dx,266,344+dx*1.8,269],rind[3],2)
      path([345+dx,262,344+dx,265,344+dx*1.8,268],rind[5])
    }
    const dx=round(W*5)
    for(let i=0;i<8;i++) {
      const Y=266-i*12*W
      const x=344+(i%2===0 ? -1:1)*dx*.7
      path([x,Y,x-1,Y-4,x+1,Y-7,x,Y-12],rind[i%2===0?1:4])
    }
    if(age>1) {
      // A scar from the tie appears on the same side for decades.
      const Y=round(269-35*W)
      e(348,Y,5*W,9*W,'#68272a')
      e(348,Y,4*W,7*W,'#39152a')
      e(348,Y,2*W,4*W,'#1b1322')
      path([346,Y+5,348,Y+7,351,Y+5,352,Y+2],'#b55c30')
      p(348,Y+7,'#e97734')
    }
  }
  leaves(b,age,false)
}

function* treePlate(a:Age) {
  const x=floor(344-196*widthByYear[a]-4),y=max(0,floor(264-276*heightByYear[a]))
  return yield* painting(x,y,round(349*widthByYear[a]+13),276-y,b=>wood(b,a),.49,true)
}

const centreOf=(a:Age,i:number)=>round(344+(192+i*64-344)*widthByYear[a])
function bough(a:Age,i:number) {
  const key=a*branches+i
  if(!tips[key]) {
    const y=max(0,floor(264-276*heightByYear[a]))
    const half=round(74*widthByYear[a])+6
    tips[key]=plate(centreOf(a,i)-half,y,2*half,276-y,b=>leaves(b,a,true,i),.43,true)
  }
  return tips[key]
}

export function* prepareTrees(age:Age) {
  yield* firs.prepare()
  yield* trees[age].prepare()
  for(let i=0;i<branches;i++) {
    bough(age,i)
    yield
  }
}

export function drawTree(ctx: Ctx,s: Station) {
  const a=s.age
  const W=widthByYear[a], H=heightByYear[a]
  place(ctx,trees[a].get(),s.night)
  const light=heldNear(s,344,134)
  // These are bands of *branches*. A leaf stays on its branch even where
  // two crowns overlap, so there is no visible moving seam in the canopy.
  for(let i=0;i<branches;i++) {
    const centre=centreOf(a,i)
    const dx=round(windAt(s,centre,269-190*H)*(a===0?1:1.58))
    const tip=bough(a,i)
    place(ctx,tip,s.night,dx,0)
    if(light>.005) {
      // Only the fluttering tips catch the light and carry it along with
      // them. They are a small part of the crown in the later years.
      ctx.save()
      ctx.globalAlpha*=light*(.24+.42*s.glow)*(a===0?1:.73)
      ctx.globalCompositeOperation='lighter'
      place(ctx,tip,0,dx,0)
      ctx.restore()
    }
  }
  if(a===0 && light>.005) {
    const b=ink(ctx)
    const alpha=ctx.globalAlpha
    for(const [u,v] of [[319,220],[335,213],[361,213],[360,229],[340,196]]) {
      ctx.globalAlpha=alpha*light
      halo(ctx,u,v-3,15,13,'#ff971d',.36*s.glow)
      b.l(u-1,v-2,u-3,v-4,'#fff6a5')
      b.p(u+4,v-3,'#fffaaa')
    }
    ctx.globalAlpha=alpha
  }
  if(!s.reduced && a!==0) {
    // Single leaf, occasionally catching in the swirl of the lamp.
    const k=(s.t+6)%32.47
    if(k<7.2) {
      const X=round(344+(395-344)*W+sin(k*4)*8+k*5)
      const Y=round(269+(123-269)*H + 146*H*(k/7.2)**1.2)
      const b=ink(ctx)
      const c=foliage[a]
      const alpha=ctx.globalAlpha
      ctx.globalAlpha=alpha*min(1,k*2,(7.2-k)*2)
      b.l(X,Y,X+round(cos(k*9)*3),Y+2,c[4])
      b.p(X,Y,c[6])
      ctx.globalAlpha=alpha
    }
  }
}

// The near spruces sit on the lip of the valley. Each top is slightly lost
// against the foothills, on a separate plane from the growing tree.
function spruce(b: Brush,x:number,base:number,h:number,span:number,seed:number,sun:number) {
  const {l,r,p,path}=b
  const rng=dice(seed)
  const top =base-h
  const d=x>440?-1:1
  const f=['#151227','#1e172b','#2d2131','#482632','#793726','#ad5128','#e98a31']
  const peak=x+floor(rng(5))-2
  l(x,base,peak,top,f[0],2)
  l(x+d,base,peak+d,top+4,f[3])
  for(let i=0;i<h*.43;i++) {
    const Y=round(base-i*2.2-rng(4))
    const w=span*((Y-top)/h)**.72
    const X=round(x+(peak-x)*(base-Y)/h)
    for(const dir of [-1,1]) {
      const len=max(1,w*(.35+rng(.76)))
      const xx=X+dir*len
      const yy=Y+len*(.21+rng(.34))+rng(5)
      const lit=(dir===d?1:.24)*sun
      const ht=max(1,round(len*.25))
      path([X,Y,X+dir*len*.43,Y+ht,xx,yy-1],f[0],2)
      l(X,Y+1,xx-dir*2,yy+3,f[1],2,2)
      for(let j=0;j<len*.98;j++) {
        const a=rng(), dx=round(X+a*dir*len),dy=round(Y+a*(yy-Y))
        const size=1+floor(rng(4)), color=round(min(4,rng(1.5)+a*lit*2))
        r(dx,dy-1,size,size+1,f[color])
        l(dx,dy-2,dx+dir*2,dy+1,f[color])
        if(rng()<.59*a*lit) p(dx+dir*2,dy-2, f[4+floor(rng(3))])
        if(rng()<.34) p(dx,dy+2,f[1])
      }
      if(lit>.45 && rng()<.6) {
        p(xx,yy-2,f[5])
        p(xx+dir,yy-3,f[6])
      }
    }
  }
  p(peak,top-1,sun>.6 ? f[5] : f[2])
}

function* pinePlate() {
  return yield* painting(-128,97,896,172,function* (b) {
    let count=0
    for(const [x,h,w,z] of [
      [-112,90,26,.43],[-88,110,29,.9],[-18,89,19,.8],[80,90,18,.35],
      [105,62,17,.82],[122,41,13,.63],[163,23,9,.39],
      [249,45,11,.4],[272,73,18,.72],[308,75,17,.68],[382,49,15,.81],[406,30,9,.36],
      [570,47,11,.56],[598,72,18,.69],[628,98,22,.78],[654,64,13,.47],[681,134,30,.76],
      [723,76,22,.38],[745,94,24,.64],[687,46,12,.5],[605,42,9,.57],
    ]) {
      spruce(b,x,275,h,w,x*47,z)
      if(++count%4===0)yield
    }
  },.38,true)
}

export function drawNearPines(ctx:Ctx,s:Station) {
  place(ctx,firs.get(),s.night)
}
