import type { Age, Ctx, Station } from '../types'
import { cos, dice, floor, halo, ink, max, min, PI, painting, place, plate, round, sin, staged, windAt } from './paint'
import type { Brush, Plate } from './paint'

const dark='#130e20', metal='#2e192d', rust='#682d29', copper='#b75128', gold='#ffac47'
const roofs=([0,2] as const).map(age=>staged(()=>painting(-114,14,453,271,b=>canopy(b,age),.5)))
const arbors: Plate[] = []
// The joints lie along natural breaks in the vine.
const curls=[
  [-110,0,60,228],[-50,0,55,228],[5,0,48,71],[5,71,48,157],[53,0,52,228],
  [105,0,65,66],[105,66,65,162],[170,0,75,228]
] as const
let shade: Plate | undefined

function fluted(b: Brush, x: number, y: number, base: number, scale: number, lit: boolean) {
  const { r, p, cut, path, grad, motes } = b
  const w = round(5*scale)
  const colors = lit ? [dark,'#27132a','#462439','#2d192c','#542b32','#97422c','#d36a31',dark] : [dark,'#27152b','#372037','#2c182e','#5b2e30','#7e3b33',dark]
  const light = lit?gold:'#c87232', middle=lit?copper:'#894537'
  const length = base-y
  r(x-w,y,2*w+1,length,grad(x-w,y,2*w+1,0,...colors))
  r(x-w+2,y+12,1,length-14,'#100c20')
  r(x+w-1,y+24,1,length-39,grad(x,y+24,0,length-39,middle,light,middle,'#f48f43','#9c4231'))
  r(x+1,y+17,1,length-41,'#82432c77')
  motes(x-w+1,y+18,w*2-3,length-34,round(length*.26),['#e76c3358','#210e23b2','#f3a04145'],x*7,1,3)
  path([x-w+1,y+8,x-w+1,y+16,x-w+2,y+17,x-w+2,y+28],'#844034')
  for(const [dy,span,h] of [[0,8,5],[8,6,3],[length*.43,6,3],[length-78,7,4],[length-71,8,5],[length-21,8,4],[length-17,8,4]]) {
    const size=round(span*scale), Y=round(y+dy)
    cut(x-size-1,Y-1,size*2+3,h+2,dark)
    r(x-size,Y,size*2+1,h-1,grad(x-size,Y,size*2+1,0,'#29152a','#442236',metal,'#7a3225',middle))
    r(x-size+1,Y,size*2-2,1,'#703429')
    r(x+2,Y,size-2,1,light)
    p(x+size,Y+1,light)
    p(x-size,Y+1,'#9c5036')
    p(x+size-2,Y,'#ffe294')
    if(h>3) r(x-size+1,Y+h-2,size+2,1,dark)
  }
  // Slotted iron base, hand-cast foot and square bolts.
  r(x-w-1,base-66,w*2+3,45,dark)
  r(x-w,base-65,w*2+1,44,grad(x-w,base-65,2*w+1,0,metal,'#382338','#653135','#281731','#a25a33'))
  for(const d of [-w+1,1]) {
    cut(x+d,base-62,3,38,dark)
    r(x+d+2,base-60,1,34,lit?rust:metal)
    p(x+d+2,base-25,middle)
  }
  r(x+w,base-65,1,42,light)
  const s=round(scale*9)
  cut(x-s,base-15,s*2+1,16,dark)
  cut(x-s+1,base-14,s*2-1,13,grad(x-s+1,base-14,s*2,0,metal,'#533034','#39202e','#271729',middle))
  r(x-s+2,base-14,2*s-4,1,middle)
  r(x+s-1,base-14,1,11,light)
  for (const h of [-11,-5]) for(const d of [-s+3,s-4]) {
    r(x+d,base+h,2,2,'#221328')
    p(x+d,base+h, d>0 ? light : '#99603d')
  }
  r(x-s-1,base-1,s*2+3,2,dark)
  r(x+s-4,base-1,6,1,middle)
}

// Each bracket is an actual quarter arch with continuous cut-through spaces.
function bracket(b: Brush, x:number,y:number,d:1|-1,s:number,bright:boolean) {
  const { path,l,ring,p,r }=b
  const X=(u:number)=>x+d*round(s*u), Y=(v:number)=>y+round(s*v)
  const accent=bright?'#f08232':'#b65c31'
  const hi=bright?'#ffd170':'#e68c45'
  const mid=bright?'#8b3929':'#653129'
  l(X(2),y,X(55),y,dark,1,5)
  l(X(2),y+1,X(54),y+1,mid)
  l(X(3),y+3,X(52),y+3,'#411f29')
  r(x-2,y,5,round(47*s),dark)
  r(x,y+2,1,round(41*s),mid)
  const arc:number[]=[]
  for(let i=0;i<=22;i++) {
    const a=i*PI/44
    arc.push(X(51-48*cos(a)),Y(51-48*sin(a)))
  }
  path(arc,dark,4)
  path(arc,mid,3)
  path(arc.map((n,i)=>n+(i%2===0&&d===1?2:i%2?2:0)),accent)
  for (const [u,v,rad] of [[15,14,9],[9,29,3.7],[29,8,3.4],[38,7,1.6],[7,38,1.8]]) {
    const cx=X(u),cy=Y(v),rr=round(rad*s)
    for(let j=rr+1;j>rr-2;j--) ring(cx,cy,j,dark)
    ring(cx,cy,rr,mid)
    for(let j=0;j<round(rad*1.9);j++) {
      const a=PI*.1+j*.95/rad
      p(cx+cos(a)*rr,cy+sin(a)*rr,accent)
    }
    p(cx+rr,cy,hi)
  }
  // Five spokes echo both the blossom and the tracks of the sky wheel.
  for(let i=0;i<5;i++) {
    const a=i*2*PI/5 - PI/2
    l(X(15),Y(14),X(15+cos(a)*8),Y(14+sin(a)*8),dark,2,2)
    l(X(15),Y(14),X(15+cos(a)*8),Y(14+sin(a)*8),mid)
    p(X(15+cos(a)*7),Y(14+sin(a)*7),accent)
  }
  r(X(15)-1,Y(14)-1,3,3,accent)
  p(X(15),Y(14),hi)
  for(const v of [2,5,15,22,44,50]) {
    p(X(1),Y(v),hi)
    p(X(v),Y(1),accent)
  }
  for (const i of [3,8,9,12,17,20]) p(arc[i*2]+(d===1?2:0),arc[i*2+1]+2,hi)
}
function* canopy(b: Brush, age: Age) {
  const {r,p,l,path,poly,grad,motes,cut,ctx}=b
  const rng=dice(71)
  // Receding soffit and rafters. The boards' ends lead toward the lamp.
  poly([-112,20,332,20,329,37,309,69,289,83,-78,83],dark)
  poly([-100,30,329,30,293,80,-77,80],grad(0,34,0,48,'#301929','#170c1b','#351626','#2a121f'))
  for(let y=37; y<79; y+=7) {
    const a=-100+(y-37)*.45, z=329-(y-37)*.73
    l(a,y,z,y,'#0f0d19')
    l(a+1,y+1,z-1,y+1,rust)
    l(a+1,y+2,z-1,y+2,'#4c2023')
    for(let i=0;i<70;i++) {
      const x=a+rng(z-a-10)
      r(x,y+1+floor(rng(5)),1+floor(rng(8)),1,rng()<.54?'#160c2077':'#a54c2844')
    }
  }
  for(let x=-98;x<324;x+=41) {
    const vanish=round(x+(160-x)*.19)
    poly([x,37,x+9,37,vanish+7,81,vanish,81],'#150d1c')
    l(x+8,38,vanish+6,81,'#733126',2)
    l(x+7,38,vanish+5,81,'#35151c',1)
    l(x+1,40,vanish,81,'#4c1e23')
  }
  for(const [y,x,z,h] of [[76,-78,292,7],[60,-88,303,6],[45,-98,318,6]]) {
    r(x,y,z-x,h,dark)
    r(x,y,z-x,h-2,grad(x,y,z-x,0,'#42202a','#241124','#592321','#271120','#773129'))
    r(x,y+1,z-x,1,'#803924')
    motes(x,y,z-x-12,h-2,74,['#2e1320','#873623','#da772d63'],y,9,1)
    for(let u=x+17;u<z;u+=44) {
      r(u-1,y,5,2,'#2b1220')
      p(u+2,y,'#b0552d')
    }
    r(z-4,y,4,h-2,copper)
  }
  halo(ctx,176,72,101,28,'#e76928',.16)
  yield
  // Rear post and smaller, darker iron bracing.
  bracket(b,280,82,-1,.69,false)
  fluted(b,280,119,267,.69,false)
  r(276,81,9,41,dark)
  r(277,83,6,36,grad(277,80,6,0,'#4c2530','#2c1826','#753325'))
  r(282,85,1,33,copper)
  bracket(b,102,82,1,.7,false)
  fluted(b,102,119,268,.65,false)
  r(99,80,7,39,'#2c1829')
  r(103,80,2,37,'#81422c')
  yield
  // Front columns, seen from below.
  fluted(b,297,101,281,1,true)
  bracket(b,294,52,-1,1,true)
  bracket(b,51,52,1,.99,true)
  for(const x of [49,297]) {
    const edge=x===49?1:-1
    poly([x-8,49,x+8,49,x+5,100,x+4,103,x-5,103,x-7,74],dark)
    r(x-4,53,9,48,grad(x-4,52,9,0,metal,'#3a202f','#251427','#421e29','#904629'))
    r(x-3,54,1,43,'#0d0c19')
    r(x+3,54,1,44,'#bf5b2e')
    l(x+6*edge,54,x+4*edge,93,'#a34629')
    r(x-8,51,17,3,'#532132')
    r(x-7,52,13,1,'#a2482a')
    r(x-2,54,5,2,'#2c1626')
    for(const d of [-6,5]) p(x+d,52,gold)
  }
  cut(41,99,17,6,dark)
  r(43,100,13,1,'#bb5a26')
  r(44,105,9,40,dark)
  r(45,106,7,38,grad(45,106,7,0,'#361930','#452235','#692d27','#a9442a'))
  r(46,107,1,37,'#251528')
  r(51,106,1,38,'#bc5227')
  r(53,109,1,34,'#e47c33')
  for(const y of [108,125,140]) {
    r(42,y,13,3,dark)
    r(43,y,11,1,'#984329')
    p(53,y,gold)
  }
  // The aged return gets a deep enamel standing-seam cap over the original iron.
  yield
  const newRoof=age>=2
  const fascia = newRoof ? ['#23243e','#2d3444','#4c4a50','#6a5251'] : ['#2c172d','#432439','#512942','#65343d']
  r(-112,23,444,12,dark)
  r(-111,24,442,7,grad(-111,24,442,0,...fascia))
  r(-111,30,442,2,dark)
  r(-110,34,441,2,'#69302a')
  r(-111,37,437,3,dark)
  r(-110,37,438,1,'#8c3728')
  r(-108,39,433,6,'#1b111f')
  r(-105,42,429,1,'#5d2422')
  r(-101,46,420,5,'#21101c')
  r(-101,50,419,1,'#8c3d2a')
  for(let x=-109;x<323;x+=42) {
    poly([x,39,x+11,39,x+9,48,x+1,48],dark)
    r(x+1,40,10,3,'#391823')
    r(x+1,43,9,4,'#532324')
    r(x+2,46,6,1,'#933c27')
    r(x+8,42,1,5,'#a74724')
    p(x+3,44,'#221121')
    p(x+9,46,copper)
    motes(x+2,40,7,5,5,['#3c1524','#88402a'],x+5,2)
  }
  for(let x=-103;x<328;x+=64) {
    path([x,24,x+3,29,x-1,30,x+2,35],dark)
    r(x+4,25,1,3,'#9f5241')
    r(x-2,27,2,1,'#241123')
    p(x+1,28,'#c46e44')
  }
  motes(-107,25,429,10,430,['#0e10208a','#ef66422b','#ff944226','#24102288'],age+3,6,1)
  for(let i=0;i<115;i++) {
    const x=-102+rng(423)
    r(x,35+round(rng(2)),1+floor(rng(6)),1,rng()<.3?'#af4624':'#572128')
  }
  r(-111,20,445,4,dark)
  r(-111,21,444,2,newRoof ? '#374c5c':'#4a2942')
  r(-109,21,442,1,newRoof ? '#7b7570':'#88514f')
  r(311,21,22,1,'#ce6a30')
  if(newRoof) {
    for(let x=-108;x<=326;x+=26) {
      r(x,18,4,7,dark)
      r(x+1,18,3,5,'#725357')
      r(x+1,18,3,1,'#be7241')
    }
  }
  path([333,21,333,25,331,29,331,33,329,35,329,38,315,56,310,67,303,81,302,93,301,99],dark,2)
  path([333,21,333,25,331,29,331,33,329,35,329,38,315,56,310,67,303,81,302,93,301,99],gold)
  path([330,25,329,31,326,37,321,42,314,52,304,71],copper)
  r(329,21,5,1,'#ffe289')
  for(const [x,y] of [[331,29],[329,35],[322,46],[310,67],[303,81],[301,99]]) r(x,y,1,2,'#ffe385')
  // Chipped paint reveals warm primer along the flange and pockets of iron
  // deep in the joints. The sun only reaches the edge of each uneven lip.
  for(const [x,y,span,spacing] of [[-105,23,414,23],[-92,36,408,17],[-94,46,397,22],[-89,50,388,13],[-30,62,314,17],[80,77,203,20]]) {
    for(let j=x;j<x+span;j+=spacing) {
      const X=j+floor(rng(spacing))
      const h=round(rng(1.6))
      r(X,y-1-h,1+floor(rng(4)),1,'#110d1f95')
      r(X-3,y-h,3+floor(rng(5)),1,rng()>.45?'#b556246d':'#e4783545')
      p(X+3,y-h,'#be542f')
      p(X+2,y+1,'#1a0d1f')
      if(rng()<.38) p(X+2,y-1,'#f28f48')
    }
  }
  // Surface catches only at the rounded corners of the near molding.
  for(const [x,y] of [[56,65],[67,59],[80,56],[267,58],[280,66],[287,81],[291,97]]) {
    p(x,y,'#ffc377')
    p(x+1,y,'#c75c2f')
  }
  // Defensive ironwork around the near free corner.
  yield
  path([315,50,310,51,307,55,306,60,304,68,302,71], '#321420',2)
  path([315,50,310,51,307,55,306,60,304,68,302,71], '#ad4927')
}

// The few leaves within arm's reach are drawn individually. Their stems carry
// the wind from the far corner of the ticket office to the lamp.
const leaves = [
  [
    '     2 33   ',
    '  2 3322433 ',
    ' 2323211223 ',
    '  21221112  ',
    ' 211121212  ',
    '11 11212234 ',
    '    112 221 ',
    '     11  1  ',
    '      1     '
  ],
  [
    '      2    ',
    '  12  23   ',
    ' 23212343  ',
    '1211122333 ',
    ' 1111223244',
    ' 112112 22 ',
    '  21212    ',
    '   1122    ',
    '    12     ',
    '     1     '
  ],
  [
    '    2 3  ',
    '  2223433',
    ' 3212212 ',
    '1211122  ',
    ' 11121 2 ',
    '   12    ',
    '    1    '
  ]
]
const leavesLit = [
  ['','#140f20','#24182a','#44242b','#7c3f26'],
  ['','#201127','#3c2430','#6e3b1f','#ab5b24'],
  ['','#2d2025','#574023','#835120','#d27825'],
  ['','#4d2b21','#89531e','#c9841f','#f4ad26'],
  ['','#71351a','#b76318','#ed991a','#ffda56']
]
function leafSpray(b: Brush, wind:number) {
  const {p,path,l}=b
  const sprigs = [
    [-38,2,-5,2,14,16,40,13,62,7,89,12,118,6,134,10,154,7,170,14],
    [-27,6,3,17,28,27,37,36,32,53,36,65,28,74,32,87,38,98],
    [-13,3,3,31,4,47,14,61,18,69],
    [26,9,46,14,46,27,65,21,79,27,91,21],
    [104,2,142,3,171,9,191,5,209,13],
    [-70,22,-43,28,-35,43,-19,61,-10,77],
    [106,143,115,122,117,110,125,103,132,110,143,103]
  ]
  const rng=dice(15)
  for(let j=0;j<sprigs.length;j++) {
    const f=sprigs[j]
    path(f,'#160e20',2)
    path(f,'#633228')
    for(let k=0;k<f.length-2;k+=2) {
      const n=1+floor(Math.hypot(f[k+2]-f[k],f[k+3]-f[k+1])/8)
      for(let i=0;i<n;i++) {
        const u=i/n
        const x=f[k]+(f[k+2]-f[k])*u,y=f[k+1]+(f[k+3]-f[k+1])*u
        const d=i%2===0?-1:1
        const dx=round(x+d*(2+rng(6))),dy=round(y+rng(5)-1)
        const move=(k+i*2+j)%4===0 ? wind : 0
        l(x,y,dx,dy,'#2a1728')
        const kind=j===6||x>170?2:floor(rng(3))
        const stencil=leaves[kind]
        const bright=x>108&&y<22||y>50&&x>20
        const t= min(4,max(0,floor(rng(3)+(bright?1.9:0))))
        const palette=leavesLit[t]
        for(let row=0;row<stencil.length;row++) {
          const str=stencil[row]
          for(let col=0;col<str.length;col++) {
            const n=+str[col]
            if(n===0) continue
            p(dx+(col-floor(str.length/2))*d+(row>2?move:0),dy+row,palette[n])
          }
        }
      }
    }
  }
}

// Close leaves on the leading shoots have three lobes. A single break in
// the rim on the lower side keeps the highlighted veins from outlining them.
const hanging=[
  '       4  5    ',
  '    3 434544   ',
  '   2433342344  ',
  '  232232221234 ',
  ' 13212322211245',
  ' 212112322 123 ',
  '1211111222 112 ',
  '1 11  1232  12 ',
  '       123   1 ',
  '       122     ',
  '        12     ',
  '        1      ',
]
const sprays=[
  ['','#151020','#2b1c29','#46302b','#574129','#ae6321'],
  ['','#261622','#492823','#6b451c','#9d601c','#d77b1e'],
  ['','#402021','#75501b','#966c12','#d78e11','#f8ae21'],
  ['','#693917','#a36510','#cc8113','#f5a215','#ffd84c']
]
function leadingLeaf(b:Brush,wind:number) {
  const {l,p}=b
  for(const [x,y,d,lit] of [
    [0,6,-1,0],[15,2,1,1],[23,12,-1,0],[5,20,-1,1],[14,21,1,0],
    [29,24,1,1],[47,9,1,2],[56,3,-1,3],[64,12,1,1],[83,2,1,3],
    [89,11,-1,1],[101,10,-1,2],[69,24,1,2],[81,25,-1,1],[94,24,1,2],
    [133,5,-1,2],[149,-3,1,3],[173,-3,-1,1],[229,2,-1,3],
    [4,40,1,0],[18,44,-1,0],[26,52,1,2],[8,55,1,1],[12,70,-1,1],
    [27,68,-1,0],[33,80,1,2],[37,104,-1,3],[30,120,1,1],[42,129,1,3]
  ]) {
    const offset=x%3===0?0:wind
    l(x-d,y-5,x,y+1,'#291527',2)
    l(x,y-5,x+d,y+1,lit>1?'#ac5a19':'#603620')
    for(let j=0;j<hanging.length;j++) {
      const line=hanging[j]
      for(let i=0;i<line.length;i++) {
        const pigment=+line[i]
        if(pigment) p(x+d*(i-7)+(j>6?offset:0),y+j,sprays[lit][pigment])
      }
    }
  }
}

function arbor(b: Brush, wind:number) {
  const {r,l,e,path,p,poly}=b
  const rng=dice(231)
  const colors = [
    ['#171228','#271832','#3a2034','#562730','#874321'],
    ['#20172c','#282134','#423431','#704225','#b46521'],
    ['#311929','#4b2a23','#785127','#ca7624','#eca425'],
    ['#382128','#6f3d25','#a37121','#e69828','#ffcf54']
  ]
  function leaf(x:number,y:number,size:number,t:number,d:number) {
    const c=colors[t]
    const sway=(round(x+2*y)%3===0 || size<3) ? wind : 0
    const X=round(x)+sway,Y=round(y)
    if(size<3) {
      r(X-1,Y-1,3,3,c[1])
      r(X-1,Y-1,2,2,c[3])
      p(X,Y,c[2])
      p(X+1,Y-1,c[4])
      return
    }
    const tip=X+d*round(size*.4)
    poly([X-size*.8,Y+1,X-size*.65,Y-1,X-1,Y-1,X,Y,X+size*.4,Y-2,X+size*.85,Y,X+size*.75,Y+2,X+2,Y+2,tip,Y+size+1,X-1,Y+size*.67,X-size*.56,Y+size*.8,X-size*.4,Y+3],c[0])
    path([X-size*.68,Y+1,X-size*.6,Y,X-1,Y,X,Y+1,X+size*.3,Y-1,X+size*.69,Y],c[3])
    l(X-1,Y+1,tip,Y+size,c[2],2)
    l(X-2,Y+2,X-size*.39,Y+size*.67,c[1])
    l(X+1,Y,X+size*.61,Y+2,c[2])
    p(X+size*.6,Y,c[4])
    p(X+size*.4,Y-1,c[4])
    p(X,Y+1,c[1])
    p(tip,Y+size,c[3])
  }
  const stems = [
    [-91,186,-93,128,-87,93,-72,61,-49,39,-6,9,49,3,148,6,191,15],
    [-27,133,-13,72,4,48,31,37,43,6,78,-9],
    [1,-4,1,21,7,49,23,80,29,91,30,136],
    [51,-5,100,4,149,4,180,0,209,2,237,-1],
    [52,-7,62,15,79,18,101,33,111,27,135,30],
    [-80,58,-44,43,-29,53,-17,71,-30,98,-17,112],
    [106,141,114,124,134,106,148,107,163,119],
    [114,125,117,98,127,91,146,93]
  ]
  for(let index=0;index<stems.length;index++) {
    const pts=stems[index]
    const thick=index<3
    path(pts,'#130f20',thick?4:2)
    path(pts,'#54262a',thick?2:1)
    for(let j=2;j<pts.length;j+=2) {
      const x=pts[j-2],y=pts[j-1],dx=pts[j]-x,dy=pts[j+1]-y
      const n=round(Math.hypot(dx,dy)/(thick?7.4:10.5))
      for(let a=0;a<n;a++) {
        const X=x+dx*a/n,Y=y+dy*a/n
        const d=rng()>.5?1:-1
        const x1=X+d*(4+rng(9)),y1=Y+5+rng(9)
        l(X,Y,x1,y1,'#301627')
        if(rng()>.5) p(x1-1,y1-1,'#ac6424')
        const t=round(min(3,max(0,(X>118||X<36&&X>18?1.7:.25)+rng(2)-.38)))
        leaf(x1,y1,2+floor(rng(5)),t,d)
        if (rng()<.64) leaf(X+d*rng(8),Y+rng(9)-3,3+floor(rng(4)),min(3,t+1),-d)
        if (rng()<.34) leaf(x1+3,y1+5,2,1+floor(rng(3)),d)
      }
    }
  }
  leafSpray(b,wind)
  // Sunlit breaks along the leading curl, with small natural gaps.
  for(let i=0;i<11;i++) {
    const x=132+rng(102)
    const y=sin(x*.09)*4+rng(5)
    leaf(x,y,2+floor(rng(4)),2+floor(rng(2)),1)
  }
  for(const [x,y] of [[108,119],[134,100],[146,111],[103,144],[32,113],[29,134]]) {
    e(x,y,2,1,'#693522')
    leaf(x+1,y-2,4,3,1)
    leaf(x-4,y+3,3,1,-1)
  }
  for(const [x,y,d] of [[141,91,-1],[141,95,1],[147,92,1],[150,110,-1],[157,113,1],[161,117,-1],[164,116,1]]) {
    leaf(x,y,d>0?3:4,x>148?3:1,d)
  }
  leadingLeaf(b,wind)
}

function pendant(b: Brush) {
  const {r,p,e,l,path,poly,grad}=b
  e(176,52,8,3,dark)
  r(172,52,8,3,metal)
  r(174,53,4,19,dark)
  r(175,54,1,16,'#68392e')
  r(177,55,1,12,'#c7713c')
  r(172,67,9,7,dark)
  r(174,68,5,4,'#51292a')
  r(171,71,11,2,'#251027')
  r(174,70,5,1,'#a9552d')
  p(179,68,gold)
  r(170,73,13,4,'#251123')
  poly([154,89,159,83,164,79,170,76,183,76,189,79,193,82,199,89],dark)
  poly([156,88,161,82,167,79,171,77,182,77,189,80,197,88],grad(157,85,40,0,'#834232','#531f23','#351728','#63282b','#b9572d'))
  path([158,86,164,81,171,78,178,78],'#b0582b')
  l(187,80,193,86,'#ea973f')
  l(179,78,184,86,'#a5522d',2)
  r(177,80,1,5,'#6c322c')
  e(176,89,22,3,dark)
  e(176,90,20,2,'#91422b')
  e(176,91,7,7,dark)
  e(176,91,6,6,'#bd673b')
  e(176,91,5,5,'#e39150')
  r(174,88,3,2,'#ffd39a')
  p(178,94,'#ffdaa6')
  p(157,89,'#f7aa52')
  r(188,88,5,1,'#da7c2d')
  p(165,80,'#aa5b44')
  // Glazed enamel and the dark rim at the edge of the reflector.
  r(169,77,12,1,'#732e2b')
  r(167,78,5,1,'#c25a29')
  l(162,82,166,79,'#df6932')
  p(166,79,'#ffb756')
  p(176,83,'#a34530')
  p(176,84,'#d37632')
  p(184,81,'#be5027')
  b.motes(159,84,35,4,24,['#e0563346','#140d236d'],8745,3)
  path([154,88,159,88,168,87,182,87,189,88,197,88],'#21131d')
  r(160,86,8,1,'#a1532c')
  r(173,86,14,1,'#b6532c')
  l(174,67,174,70,'#bb5b30')
  r(175,65,2,1,'#e78d46')
  p(178,73,'#ff9142')
}

function vines(phase:number) {
  return arbors[phase] ??= plate(-110,0,355,228,b=>arbor(b,phase-1),.53,true)
}
function fixture() {
  return shade ??= plate(151,47,54,55,pendant,.3)
}
const roofFor=(age:Age)=>roofs[age<2?0:1]

export function* prepareIronwork(age:Age) {
  yield* roofFor(age).prepare()
  for(const phase of [1,0,2]) {
    if(arbors[phase])continue
    vines(phase)
    yield
  }
  fixture()
  yield
}

export function drawCanopy(ctx: Ctx, s: Station) {
  place(ctx,roofFor(s.age).get(),s.night)
  for(const curl of curls) {
    const [x,y,w,h]=curl
    const phase=1+round(windAt(s,x+w*.5,y+h*.5))
    place(ctx,vines(phase),s.night,0,0,curl)
  }
  halo(ctx,299,110,8,48,'#ff8c25',(1-s.night)*s.glow*.18)
}

export function drawLamp(ctx: Ctx, s: Station) {
  const b=ink(ctx)
  const warm = min(1,max(0,s.lamp))
  halo(ctx,176,99,74,66,'#4c2236',warm*.25,'source-over')
  halo(ctx,176,112,54,67,'#ff6419',warm*s.glow*.18)
  halo(ctx,176,123,26,46,'#ff8522',warm*s.glow*.21)
  place(ctx,fixture(),s.night)
  if(warm>.001) {
    const alpha=ctx.globalAlpha
    ctx.globalAlpha=alpha*warm
    b.e(176,89,21,2,'#ffad34')
    b.r(159,89,34,1,'#ffdc64')
    b.e(176,91,6,6,'#ffbf36')
    b.e(176,91,5,5,'#ffe976')
    b.r(156,89,14,1,'#fff799')
    b.r(183,89,12,1,'#ffdf7e')
    b.l(185,88,193,89,'#f8862d')
    b.p(193,90,'#fffbb4')
    b.p(159,90,'#fff0a1')
    b.e(176,91,2,3,'#ffffc3')
    b.path([171,94,174,97,178,97,181,94], '#fff8a1')
    b.p(174,89,'#ffffff')
    ctx.globalAlpha=alpha
    halo(ctx,176,99,41,38,'#f67316',.42*warm*s.glow)
    halo(ctx,176,93,18,17,'#ffa21c',.5*warm*s.glow)
    halo(ctx,176,74,84,22,'#ff7a2c',.16*warm*s.glow)
    // In the quieter part of the beam a few small flecks of dust catch,
    // lose and catch light again. All movement follows the easterly breeze.
    if(!s.reduced && s.glow>.03) {
      const opacity=ctx.globalAlpha
      for(let i=0;i<21;i++) {
        const duration=7.9+sin(i*41)*1.48
        const a=(s.t/duration+i*.61803398875)%1
        const u=(1.7*a-.82)+.58*sin(i*7.3)
        const x=round(176+u*20+2*sin(i+s.t*.94)+s.wind*3)
        const y=round(101+a*23+sin(i*16.1)*8+1.5*cos(s.t*.84+i))
        const lit=max(0,(1-u*u*.92)*sin(a*PI))
        if(lit<.05) continue
        ctx.globalAlpha=opacity*lit*(.43+.14*sin(2.6*s.t+i))*s.glow*warm
        b.p(x,y,i%3?'#ffb43e':'#fffbaa')
      }
      ctx.globalAlpha=opacity
    }
    // A moth makes a small loop then slips back under the eaves.
    const u=(s.t+4.9)%26.4
    if(!s.reduced && u<7 && warm>.28) {
      const x=round(122+u*16+20*sin(2.6*u)),y=round(123-u*3+9*sin(3.9*u))
      const wing=sin(28*u)>0
      const alpha=ctx.globalAlpha
      ctx.globalAlpha=alpha*min(1,u*1.8,(7-u)*1.8)
      b.p(x,y,'#51242e')
      b.p(x-1,y+(wing?-1:0),'#ffdf81')
      b.p(x+1,y+(wing?-1:0),'#fff2a7')
      ctx.globalAlpha=alpha
    }
  }
}

let post: Plate | undefined

/** Independent double bracket on a through span. Base at (0,278). */
export function drawPost(ctx: Ctx,s: Station) {
  post ??= plate(-62,49,126,233,b=>{
    fluted(b,0,101,278,1,true)
    bracket(b,-3,52,-1,1,true)
    bracket(b,3,52,1,1,true)
    b.r(-5,52,11,49,dark)
    b.r(-4,53,9,48,b.grad(-4,52,9,0,metal,'#3a202f','#251427','#421e29','#904629'))
    b.r(-3,54,1,43,'#0d0c19')
    b.r(3,54,1,44,'#bf5b2e')
    b.r(-8,51,17,3,'#532132')
    b.r(-7,52,13,1,'#a2482a')
    for(const d of [-6,5]) b.p(d,52,gold)
  },.47)
  place(ctx,post,s.night)
}
