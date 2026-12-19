import { INK, Plate, Random, mix, tint } from './brush'

/** Sun is just beyond the ridgeline. Undersides stay purple, needles catch
 * sunset on one face and gold seed heads persist after dark. */
const firShades = [
  [0x17142b,0x231b35,0x302441,0x483046,0x895046,0xd97a43],
  [0x161429,0x201b32,0x28223f,0x473248,0x805049,0xe89451],
  [0x1b1530,0x261a33,0x31233b,0x4b3446,0x795348,0xbe6744],
] as const

export function spruce(p: Plate, r: Random, x: number, y: number, height: number, haze = 0) {
  const lean = r.side() * r.next() * height * .055
  const mass = height * (.1 + r.next() * .094)
  const trunk = Math.max(1,Math.floor(height * .019))
  const top = y - height, skirt = y - height * (.03 + r.next()*.22)
  const side = r.side()
  const [dark,body,mid,light,hot,tip] = r.pick(firShades).map(c=>mix(c,0x9c6485,haze))
  const at = (v: number) => Math.round(x + (y-v) * lean / height)
  p.poly(dark,x-trunk,y,at(top),top,x+trunk,y)
  p.line(at(top),top,x,y,body)
  p.line(x+trunk*side,y,at(skirt)-side,skirt-16,light)
  if (height > 72) {
    p.line(x,y,x+side*(trunk+4),y-1,dark)
    p.line(x-trunk+1,y-1,at(skirt),skirt-9,dark)
    p.line(x,y-3,x+side*(trunk+5),y,mid)
  }
  const small = height < 66
  const step = small ? 2 : height < 120 ? 3 : 5
  for (let v = skirt; v > top; v -= step + r.int(0,step*2)) {
    const depth = (v - top) / (skirt-top)
    const reach = mass * (Math.pow(depth,.78) + .06)
    const cx = at(v)
    if (r.chance(.12)) {
      const w = reach * (.3+r.next()*.5)
      p.line(cx-w,v,cx+w,v+2,dark)
    }
    for (const dir of [1,-1]) {
      const width = Math.ceil(reach * (.52 + r.next() * .68))
      const drop = r.next()*.45+.04
      const shoulder = r.int(-2,1), twigs = Math.max(1,Math.floor(width/(small?1.5:2.25)))
      const branchHigh = side === dir && r.chance(.8)
      const branch = r.chance(.5) ? dark : body
      for (let j=0;j<=twigs;++j) {
        const a = j / twigs
        const tx = Math.round(cx + dir * a * width)
        const ty = Math.round(v + shoulder + Math.sin(a*2.24) * width * drop + r.int(-1,1))
        const w = Math.min(8, Math.round((1-a*.66) * step * (1 + r.next())))
        const h = r.int(1, small ? 3 : 5)
        const hi = branchHigh && r.next() < .12+.74*a
        p.line(tx-dir*w,ty-h,tx+dir,ty+1,branch)
        p.line(tx-dir*w,ty,tx+dir,ty,branch)
        p.line(tx-dir,ty-h-1,tx+dir*(1+r.int(0,2)),ty+1,branch)
        if (!small) {
          p.line(tx-dir*Math.ceil(w*.43),ty-2,tx+dir,ty+3,r.chance(.5)?dark:body)
          p.line(tx,ty-2,tx+dir*2,ty-h-1,hi ? light : mid)
          if (r.chance(.56)) p.dot(tx+dir*2,ty+3,body)
        }
        p.row(tx-1,ty-1,r.int(2,4),hi?light:r.chance(.5)?mid:body)
        if (hi && r.chance(.44)) p.dot(tx+dir,ty-h, r.chance(.22) ? tip : hot)
        if (height > 100 && !haze && hi && r.chance(.041)) p.animate('needle',tx,ty,dir,r.next()*6,hot)
      }
    }
  }
  p.line(at(top),top-3,at(top+6),top+7,dark)
  p.line(at(top)-2,top+1,at(top),top+4,body)
  p.dot(at(top)+1,top-2,tip)
  p.line(at(top)+1,top+3,at(top)+3,top+1,mid)
}

/** Crownlets share a palette within a tree. Their sunward, jagged lower edge
 * is made from individual leaf groups rather than smooth circles. */
export const aspenShades = [
  [0x231833,0x39263b,0x58363b,0xa15d32,0xf59c36,0xffd574],
  [0x20192e,0x34253a,0x504037,0x927235,0xe9a539,0xffdf79],
  [0x211b34,0x34293a,0x584132,0x966032,0xd38936,0xffbf55],
  [0x261835,0x472139,0x753632,0xb6552c,0xf48335,0xffba58],
] as const
export const leafyShades = [
  [0x211831,0x32213a,0x4a3439,0x70583d,0xb57a43,0xffbb4b],
  [0x181930,0x282538,0x443840,0x656041,0xa57a39,0xfba23e],
  [0x231934,0x332136,0x463741,0x735341,0xb68449,0xffc459],
] as const
type Shades = readonly [number,number,number,number,number,number]

export function crown(p: Plate, r: Random, x:number, y:number, w:number, h:number, colors: Shades, sun:number, play:boolean) {
  const [black,under,leaf,dusk,warm,spark] = colors
  const fill = sun > .5 ? leaf : r.chance(.55) ? under : black
  p.oval(x,y,w*.61,h*.65,fill)
  const count = Math.min(116,Math.floor(w*h*.38))
  for (let i=0; i<count; ++i) {
    const a=r.next()*6.283, radius=.15+Math.sqrt(r.next())*.99
    const u = Math.cos(a)*radius, v = Math.sin(a)*radius
    const bx = x+u*w, by=y+v*h
    const lit = (.34*u - .53*v + sun) + r.next()*.5 - .27
    const c = lit>.86 ? warm : lit>.52 ? dusk : lit>.24 ? leaf : lit<-.03 ? black : under
    const b = r.int(1,3)
    p.row(bx-b,by,2*b+1,c)
    p.rect(bx,by-1,b,r.int(2,4),c)
    p.row(bx-b-1,by+1,r.int(1,3),c)
    if (r.chance(.7)) p.dot(bx+1,by+3,lit>.5?dusk:under)
    if (r.chance(.34)) p.dot(bx+2,by-3,lit>.45?warm:leaf)
    if (lit>.75 && r.chance(.65)) {
      p.row(bx+1,by-2,r.int(1,3),spark)
      p.dot(bx+3,by-1,warm)
    }
    if (play && lit>.6 && radius>.78 && r.chance(.04)) {
      p.animate('leaf',bx,by,r.int(1,3),r.next()*6,warm)
    }
  }
}

function limb(p:Plate, r:Random, x:number, y:number, endX:number, endY:number, width:number, white:boolean) {
  const dx = endX - x, dy = endY - y, n = Math.ceil(Math.hypot(dx,dy))
  const twist = r.side() * Math.min(4,n*.036), angle = r.next()*2
  const light = white ? 0xe3a47b : 0x995544
  const body = white ? 0x985f65 : 0x4b273b
  const shade = white ? 0x603c59 : 0x321e34
  for (let i=0;i<=n;++i) {
    const t = i/(n||1)
    const u = Math.round(x + dx*t + Math.sin(Math.PI*t)*Math.sin(angle+t*4.8)*twist)
    const v = Math.round(y + dy*t)
    const rad = Math.ceil(width * (1 - t*.69))
    p.row(u-rad,v,rad*2+1,INK)
    p.row(u-rad+1,v,rad*2-1,shade)
    p.row(u,v,rad,body)
    if (r.chance(.78)) p.dot(u+rad,v,light)
    if (rad > 2) {
      if (r.chance(.25)) p.row(u-rad+1,v,r.int(2,rad+1),INK)
      if (r.chance(.25)) p.row(u+1,v-1,r.int(1,rad),tint(light,.31))
      if (r.chance(.1)) p.row(u,v,rad-1,shade)
    }
  }
}

export function aspen(p:Plate, r:Random, x:number, y:number, height:number, white=true) {
  const colors = white ? r.pick(aspenShades) : r.pick(leafyShades)
  const lean = r.side() * height * r.next() * .086
  const trunk = height * (white ? .021 : .039)
  const top = y-height, radius = height * (white ? .14 : .205)
  const forkY = top + height * (white?.36:.51)
  const forkX = x + lean*.64
  const crowns: Array<[number,number,number,number,number]> = []
  const count = height>125 ? 12 : 7
  for (let i=0; i<count; ++i) {
    const a = i/count
    const u = (i%2 === 1 ? -1:1) * (.48 + r.next()*.54)
    const v = 1 - a
    const bx = x + lean + u*radius*(.5+v*.74)
    const by = top+height*(.06 + v*(white?.47:.34))
    const w = Math.min(24,Math.max(5,radius*(.28+r.next()*.43)))
    const h = w*(white?1.13:.76)
    const sun = .36*u + .17*a + r.next()*.22
    crown(p,r,bx-4,by+6,w,h,colors,-.35,false)
    crowns.push([bx,by,w,h,sun])
  }
  limb(p,r,x,y,forkX,forkY,trunk,white)
  limb(p,r,forkX,forkY,x+lean,top,trunk*.48,white)
  for (const [bx,by] of crowns) {
    const joinY = Math.min(y-height*.24,by+height*(.15+r.next()*.19))
    const joinX = x+lean*(1-(joinY-top)/height)
    const knuckle = joinX + (bx-joinX)*(.5+r.next()*.27)
    const branchY = joinY+(by-joinY)*(.22+r.next()*.46)
    limb(p,r,joinX,joinY,knuckle,branchY,trunk*.37,false)
    p.line(knuckle,branchY,bx,by,0x281a33)
    p.line(knuckle,branchY,bx+5,by+8,0x261832)
    p.line(knuckle+1,branchY,bx-5,by+3,0x542636)
    if (r.chance(.6)) p.line(knuckle,branchY-7,bx+2,by-5,0x27142a)
  }
  for (const [bx,by,w,h,sun] of crowns) crown(p,r,bx,by,w,h,colors,sun,true)
  crown(p,r,x+lean,top+6,radius*.46,radius*.52,colors,.66,true)
  p.line(x-trunk*2,y+1,x,y-6,0x21192a)
}

export function shrub(p:Plate,r:Random,x:number,y:number,size:number,ochre=false) {
  const colors = ochre ? r.pick(aspenShades) : r.pick(leafyShades)
  const w=size*(.51+r.next()*.4)
  p.oval(x,y-2,w+4,3,INK)
  for (let i=0;i<3;i++) {
    const bx = x+(i-1)*w*.58, by = y-size*(.42+r.next()*.36)
    p.line(x,y,bx,by,0x442537)
    crown(p,r,bx,by,w*.62,size*.5,colors,i===2?.25:-.15,false)
  }
}

const grassShades = [
  [0x2f1d37,0x583042,0xa15b3c,0xf6a33d],
  [0x271c33,0x55353c,0x896240,0xeda44a],
  [0x221b34,0x3a2939,0x654142,0xc07b41],
  [0x24192f,0x402337,0x7a3f39,0xc26a38],
] as const

export function tussock(p:Plate,r:Random,x:number,y:number,height:number,sun=false,wind=false) {
  const [shade,a,b,c] = r.pick(grassShades)
  const count=r.int(5,12)
  for (let i=0;i<count;++i) {
    const dx = Math.round((r.next()-.42)*height*.96)
    const dy = Math.ceil(height*(.24+r.next()*.76))
    const u = x+r.int(-3,3), v = y+r.int(-1,1)
    const tint = r.chance(.28) ? b : r.chance(.5) ? shade : a
    p.line(u,v,u+dx*.4,v-dy*.68,tint)
    p.line(u+dx*.4,v-dy*.68,u+dx,v-dy,tint)
    if (r.chance(sun?.48:.18)) {
      p.line(u+dx,v-dy,u+dx-1,v-dy+1,c)
      if (r.chance(.61)) p.dot(u+dx+1,v-dy-1,sun?0xffcc5d:b)
    }
  }
  if (wind) p.animate('weed',x,y,height,r.next()*6,sun?0xffc562:0x925442)
}

export function rushes(p:Plate,r:Random,x:number,y:number,h:number) {
  tussock(p,r,x,y,h*.85,false,true)
  for (let i=0;i<r.int(2,6);++i) {
    const u=x+r.int(-7,6), v=y-r.int(10,h)
    p.line(u-2,y,u,v,0x55303d)
    p.rect(u-1,v-6,2,7,0x321e31)
    p.rect(u,v-6,1,6,0x945148)
    p.dot(u,v-7,0xffad61)
    p.dot(u-1,v-9,0x7b5549)
  }
}

const petals = [
  [0xc55527,0xffaa16,0xffdc46,0xfff7b2],
  [0x773a74,0xac5abc,0xe185cd,0xffb3d2],
  [0x6d447f,0x8763ba,0xb593de,0xf4c5de],
  [0x92243f,0xdf3c38,0xff6c36,0xffb463],
  [0x7a565b,0xed9e73,0xffda99,0xfff8cb],
] as const

export function florets(p:Plate,r:Random,x:number,y:number,specie:number,h:number,wind=false) {
  const [dark,base,mid,hi]=petals[specie]
  const k = r.int(2,5)
  for (let i=0;i<k;i++) {
    const dx=r.int(-6,6), height=r.int(Math.max(3,h-8),h+1)
    const u=x+dx,v=y-height
    p.line(x,y,u,v+1,r.chance(.4)?0x80603c:0x58413b)
    p.line(x+dx*.5,y-height*.5,x+dx*.5-2,y-height*.5-2,0x94633c)
    if (specie === 1 || specie === 2 || specie === 3) {
      const spike = specie === 3 ? 4 : r.int(4,9)
      for (let n=0; n<spike; n++) {
        const side=(n&1)?1:-1
        p.row(u+(side===1 ? 0:-1),v-n,2,n>spike-3 ? mid : n%3 ? dark:base)
        if (n%3===0) p.dot(u+side,v-n,mid)
      }
      p.dot(u,v-spike,hi)
    } else if (i===0 || r.chance(.36)) {
      // Five-petalled cinquefoil. Its shape is echoed in the walnut inlay.
      p.rect(u-1,v-1,3,3,base)
      p.row(u-2,v-1,5,mid)
      p.dot(u,v-2,hi)
      p.dot(u-1,v+1,mid); p.dot(u+1,v+1,mid)
      p.dot(u,v,dark); p.dot(u+1,v-1,hi)
    } else {
      p.row(u-1,v,3,base); p.dot(u,v-1,hi)
      p.dot(u+1,v,mid)
    }
  }
  if (wind) p.animate('flower',x,y,h,r.next()*6,mid)
}
