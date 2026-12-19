import type { Ctx, Station } from '../types'
import { abs, dice, floor, halo, ink, max, min, PI, place, plate, round, sign, sin } from './paint'
import type { Brush, Plate } from './paint'

const black='#0d0c1b', indigo='#16142b', steel='#37283c', oxide='#783a36', copper='#c5693f'
const cream='#f9bd76', sunlight='#ffefad'
const cars: Plate[]=[]
const pitch=368
const front=326
const length=2*pitch+front

function trucks(b:Brush) {
  const {r,p,cut,path,e,l,grad,motes}=b
  // A strip of rail remains visible between wheels.
  r(1,290,361,21,black)
  cut(89,302,178,28,black,4)
  r(94,309,168,17,grad(94,309,0,18,'#2a1b30','#151327','#100d1e'))
  r(98,313,101,1,'#534057')
  r(96,326,165,1,'#40263a')
  for(const x of [109,143,212,246]) {
    r(x,303,4,25,black)
    r(x+3,312,1,15,steel)
  }
  for(const x of [26,273]) {
    for(const t of [x+13,x+53]) {
      e(t,329,18,18,black)
      e(t,329,15,16,'#332033')
      e(t,329,13,14,'#191327')
      e(t,329,11,12,black)
      e(t,329,7,7,'#402338')
      e(t,329,6,6,indigo)
      path([t-13,337,t-9,342,t-3,345,t+5,345,t+11,341,t+14,336],steel)
      l(t-5,345,t+4,345,'#905049')
    }
    cut(x-5,305,77,18,black,3)
    r(x-4,309,75,6,grad(0,308,0,7,steel,indigo,black))
    r(x-3,309,72,1,'#60414c')
    r(x,318,66,4,'#2c1e31')
    for (let j=0;j<4;j++) {
      const y=317+j*4
      r(x+23,y,19,2,'#342337')
      r(x+25,y,15,1,'#544050')
    }
    for(const t of [x+13,x+53]) {
      cut(t-8,323,17,11,black,2)
      cut(t-7,324,15,9,steel,2)
      r(t-4,325,9,1,'#623844')
      e(t,328,4,4,'#181227')
      e(t,328,2,2,'#342439')
      p(t-1,327,'#b3714a')
    }
    r(x+18,332,32,3,black)
    r(x+21,332,25,1,'#4a293a')
  }
  r(0,298,365,7,black)
  r(0,298,365,2,'#271b2d')
  motes(8,298,338,7,127,['#1a1222','#412332','#271c30'],37,4)
  for(const x of [3,347]) {
    r(x,302,11,21,black)
    r(x+1,311,9,1,'#6a4448')
    r(x+1,320,9,1,'#794437')
  }
  r(-5,297,9,11,black)
  r(-6,299,12,2,'#3d2032')
  r(-6,301,4,2,'#8a5035')
}

function cabin(b: Brush,x:number,y:number,w:number,seed:number) {
  const {r,e,p,cut,grad,path,l,poly}=b
  const rng=dice(Math.imul(seed,0x9e3779b1))
  const lit=rng()>.24
  cut(x-3,y-3,w+6,55,'#453449',5)
  cut(x-1,y-1,w+2,51,black,4)
  cut(x+1,y+2,w-2,45,lit
    ? grad(x,y,0,45,'#803b32','#db7b3c','#ebb258','#9b5340','#5e3344')
    : grad(x,y,0,45,'#2c263e','#6c4456','#9d5154','#442943'),2)
  r(x+4,y+3,w-8,3,lit?'#faac48':'#794455')
  l(x+2,y+10,x+w-3,y+10,lit?'#843837':'#432240')
  if(lit) {
    r(x+7,y+4,w-14,2,'#ffeb92')
    p(x+w-7,y+4,'#fffcc7')
    halo(b.ctx,x+w*.53,y+10,w*.8,24,'#ff8126',.36)
  }
  // Seat backs face in alternating directions. A passenger or a reflection
  // may cross the brighter band of the windows.
  const curtain = floor(rng(5))
  if(curtain===0) {
    const h=13+floor(rng(14))
    r(x+1,y+1,w-2,h,'#632b30')
    r(x+1,y+h,w-2,2,oxide)
    r(x+2,y+h+1,w-4,1,'#ce7644')
    r(x+5,y+5,w-10,1,'#723034')
  } else if(rng()>.21) {
    const size=round(6+rng(4)),dx=x+10+round(rng(w-21)),dy=y+26+floor(rng(5))
    const facing=rng()>.5?1:-1
    const silhouette=lit?'#3c202c':'#201325'
    e(dx,dy,size-1,size,silhouette)
    p(dx+facing*size,dy,silhouette)
    l(dx+facing*(size-2),dy-2,dx+facing*size,dy+1,silhouette,2)
    if(rng()>.56) {
      e(dx-facing*(size-1),dy-1,size*.5,size*.57,silhouette)
      r(dx-size,dy-size+1,2*size,3,silhouette)
    }
    r(dx-3,dy+4,6,9,silhouette)
    cut(dx-size-3,dy+8,2*size+6,min(13,dy-y+16),silhouette,4)
    r(dx-size+1,dy-size+1,3,1,'#b35733')
    if(rng()>.52) {
      l(dx+facing*4,dy+12,dx+facing*8,dy+5,'#432430',2,2)
      r(dx+facing*7,dy+5,5,4,'#f2b060')
    }
  }
  r(x+1,y+44,w-2,4,indigo)
  cut(x+2,y+35,9,13,'#362135',2)
  cut(x+w-10,y+33,9,15,'#2d1a30',2)
  r(x+3,y+35,7,1,'#b05f3b')
  r(x+w-9,y+33,6,1,'#9e5040')
  if(curtain>2) {
    poly([x+1,y+5,x+8,y+5,x+4,y+32,x+7,y+44,x+1,y+44], '#7e3231')
    r(x+1,y+32,5,1,'#dc7c36')
  }
  // Reflected strips of cloud on the glass.
  l(x+5,y+19,x+w-5,y+9,'#f8cf854d',1,2)
  l(x+3,y+25,x+w-2,y+13,'#ffdda329',1,4)
  r(x+2,y+1,w-4,1,'#65505a')
  r(x+2,y+49,w-5,1,'#b16446')
  path([x-2,y+46,x+1,y+50,x+w-4,y+50,x+w+1,y+47], '#683741')
}

function coach(b:Brush,index:number) {
  const {r,p,e,cut,path,grad,motes}=b
  trucks(b)
  // Silver fluting, deep indigo tumbling and an orange heritage stripe.
  cut(1,153,360,148,black,8)
  cut(3,155,356,142,grad(22,155,0,144,'#795260','#452941','#2e2236','#1e182f','#232031','#393040','#1e192e'),7)
  r(10,154,343,2,'#e69263')
  r(6,157,351,1,'#b86c57')
  r(5,159,353,2,'#764453')
  r(4,163,355,2,'#322137')
  r(3,166,357,1,'#e19163')
  r(4,168,355,5,'#523143')
  r(3,171,357,1,'#96574a')
  r(3,176,357,1,'#573347')
  r(3,179,357,68,'#17152b')
  r(4,184,355,1,'#4e2c43')
  for(let i=0;i<12;i++) {
    const x=11+i*30
    r(x,157,1,20,'#261c31')
    p(x+1,165,'#e79872')
    if(i%2) r(x,172,13,1,steel)
  }
  for(const x of [42,145,257]) {
    cut(x,147,54,7,black,2)
    r(x+1,148,50,2,'#8a5360')
    r(x+4,147,42,1,'#da8554')
    for(let i=0;i<10;i++) r(x+3+5*i,150,3,2,'#473044')
  }
  r(4,247,354,5,'#a7462c')
  r(4,247,354,1,'#fdaf59')
  r(4,254,354,2,'#703335')
  r(4,258,354,1,'#c97942')
  for(let i=0;i<6;i++) {
    r(4,265+i*5,353,2,'#151224')
    r(4,265+i*5,353,1,i===0?'#815150':'#493145')
  }
  for(let i=0;i<9;i++) {
    const x=46+i*35
    r(x-4,260,1,32,'#1b1426')
    p(x-4,265,'#8a4e49')
    p(x-4,284,'#734142')
    r(x,292,2,2,'#4f303d')
  }
  for(let i=0;i<7;i++) cabin(b,49+39*i,190,32,1579*index+i*7+18)
  for(const x of [8,323]) {
    cut(x,178,32,118,black,4)
    cut(x+1,179,30,116,grad(x,179,28,0,'#3d2437','#533247','#3d2b41'),3)
    cut(x+5,189,22,47,black,3)
    cut(x+7,191,18,41,grad(x,193,0,41,'#773031','#df8b45','#8d4738','#432337'),3)
    r(x+9,194,14,3,'#ffcc6d')
    r(x+8,206,16,1,'#672c31')
    r(x+3,260,25,2,'#271729')
    r(x+3,270,25,1,'#20162b')
    r(x+3,288,25,2,'#24172a')
    r(x+26,239,3,16,black)
    r(x+27,241,1,11,'#bf845c')
    for(let j=0;j<2;j++) {
      r(x+2+j*21,262,3,23,black)
      r(x+3+j*21,263,1,20,'#90664f')
    }
    r(x+10,178,12,1,'#85584f')
  }
  motes(46,260,272,35,184,['#eda46229','#180c24b0'],index*30,6,1)
  cut(151,263,59,13,black,2)
  r(152,264,57,11,'#512d3c')
  r(152,264,56,1,copper)
  sign(b,159,267,index===1?'BELLWEATHER':'STILL CREEK',cream)
  r(360,177,7,124,black)
  for(let i=0;i<3;i++) r(360+i*3,180,1,101,'#312131')
  if(index===2) {
    for(const y of [203,252]) {
      e(4,y,5,5,black)
      e(4,y,3,3,'#d72b16')
      e(4,y,2,2,'#ffb44a')
      p(4,y,sunlight)
      halo(b.ctx,4,y,26,18,'#ff4819',.57)
    }
    path([3,270,1,277,2,292,13,295],'#684044')
  }
}

function freight(b:Brush,index:number) {
  const {r,l,p,cut,path,grad,motes}=b
  const rng=dice(2727+index)
  trucks(b)
  cut(1,273,361,27,black)
  r(2,275,358,22,grad(2,275,0,23,'#7d3d37','#462136','#3c1d2d','#201427'))
  r(2,275,358,2,'#ec8b49')
  r(2,279,358,1,'#bc5534')
  r(2,294,356,1,'#7b3936')
  for(let i=0;i<18;i++) {
    const x=i*20+2
    r(x,281,3,15,'#281527')
    r(x+2,281,1,12,'#904035')
    p(x+1,283,'#e38a48')
    p(x+1,292,'#9b4538')
  }
  for(let i=0;i<3;i++) {
    const x=i*113+11
    const n=3+floor(rng(3))
    if(index===2 && i===0) continue
    for(let j=0;j<n;j++) {
      const y=265-j*9
      const a=x+floor(rng(8))
      const w=94+floor(rng(11))
      cut(a,y,w,10,black,2)
      cut(a+1,y+1,w-2,8,grad(a,y,0,9,'#b25f37','#77352c','#552a32','#39222d'),1)
      motes(a+2,y+2,w-12,5,16,['#481a2a','#d1784438','#f6a63b47'],a,8,1)
      r(a+2,y+1,w-7,1,'#bd6e3c')
      r(a+1,y+2,3,6,'#9c492d')
      l(a+2,y+2,a+2,y+6,'#ed9c55')
    }
    for(const offset of [23,83]) {
      const y=273-n*9
      r(x+offset,y,5,n*9+2,black)
      r(x+offset+1,y+2,2,n*9,'#65323a')
      p(x+offset+1,y+1,'#f7ab59')
    }
  }
  for(let i=0;i<8;i++) {
    const x=4+i*50
    cut(x,223,7,62,black)
    r(x+1,224,5,59,'#582836')
    r(x+4,224,2,59,'#894039')
    r(x+1,224,5,1,'#e48a4b')
    p(x+4,227,'#bd6d46')
    r(x-1,268,9,9,black)
    p(x+3,270,'#ad4f2f')
  }
  if(index===2) {
    cut(-1,259,10,8,black)
    r(0,260,7,6,'#8e1524')
    r(1,261,4,3,'#ed6533')
    r(3,261,1,3,'#ffeb83')
    halo(b.ctx,3,262,15,11,'#ff2c14',.51)
    r(59,267,38,4,black)
    path([58,266,58,246,61,243,98,243,101,247,101,271],'#6e473d',2)
    r(76,244,2,25,'#8a5740')
  }
}

function engine(b: Brush, low: boolean) {
  const {r,p,l,poly,cut,e,path,grad,motes}=b
  // Truck spacing is slightly shorter under the road engine.
  b.ctx.save()
  b.ctx.scale(.88,1)
  trucks(b)
  b.ctx.restore()
  const y=low?211:150
  const h=298-y
  cut(1,y+8,257,h-4,black,4)
  cut(4,y+11,255,h-10,grad(0,y+11,0,h-11,'#60404c','#382d42','#1d1f39','#2e2138','#151126'),3)
  r(5,y+10,242,1,'#865956')
  r(9,y+12,247,1,'#c07652')
  for(const x of [14,83]) {
    cut(x,y+2,60,7,black,2)
    r(x+3,y+3,54,1,'#774551')
    for(let i=0;i<11;i++) r(x+4+i*5,y+5,3,1,'#643b43')
    cut(x,y+18,58,low?25:49,black)
    for(let i=0;i<(low?5:10);i++) {
      r(x+1,y+19+i*5,56,2,'#483246')
      r(x+1,y+19+i*5,56,1,'#745154')
    }
    r(x+24,y+17,2,low?26:50,'#2c1a29')
    for(let j=0;j<3;j++) {
      const u=x+j*19
      r(u,low?257:220,16,low?17:49,'#151225')
      r(u,low?258:221,14,low?15:45,'#2b2137')
      r(u+2,low?263:236,2,6,'#5a3540')
      r(u+7,low?273:266,7,1,'#491f2c')
    }
  }
  const lip=low?250:222
  poly([151,y+28,161,y+5,171,y,243,y,258,y+7,275,lip-21,307,lip-7,319,lip+12,319,299,148,299], black)
  poly([154,y+28,163,y+7,172,y+2,241,y+2,256,y+9,273,lip-20,305,lip-5,316,lip+13,316,296,154,296],
    grad(183,y,4,h,'#845258','#4d2f42','#233042','#1c2132','#141327'))
  path([162,y+9,171,y+2,243,y+2,254,y+8,273,lip-20,304,lip-5,315,lip+13],'#e08857',2)
  r(169,y+3,76,1,'#f8b364')
  cut(161,y+11,32,71,black,3)
  cut(162,y+13,30,68,'#322a40',2)
  cut(166,y+15,22,low?16:31,black,2)
  cut(167,y+17,20,low?13:27,'#9f5745')
  r(168,y+18,17,2,'#ffa644')
  cut(197,y+12,40,low?17:36,black,3)
  cut(199,y+14,36,low?13:31,grad(204,y+15,0,25,'#754148','#ed913a','#c4693b','#573143'),2)
  const cy=low?y+21:y+27
  e(222,cy,5,5,'#371e31')
  r(217,cy-2,11,2,'#421e26')
  if(low) {
    r(216,cy+4,13,2,'#442333')
    r(201,cy+6,33,1,black)
    r(201,cy+8,32,1,'#70454d')
    r(198,cy+11,39,1,oxide)
    r(201,cy+12,31,1,'#8c4e3b')
    cut(207,cy+15,18,10,black)
    sign(b,210,cy+17,'413',cream)
    r(166,246,2,26,oxide)
    r(186,246,2,26,'#674444')
  } else {
    cut(215,cy+5,14,10,'#442333',2)
    l(221,cy+7,232,cy+10,'#4e2030',2,3)
  }
  l(205,y+25,225,y+14,'#ffc46263',2,2)
  poly([240,y+12,253,y+12,270,lip-21,240,lip-21],black)
  poly([242,y+15,252,y+15,267,lip-23,243,lip-23],'#683e48')
  l(245,y+14,261,lip-23,'#fd9c4a',2,2)
  if(!low) {
    r(199,207,39,2,'#ad6543')
    cut(198,217,40,14,black)
    sign(b,206,221,'197','#ffd17e')
    r(165,220,2,55,oxide)
    r(188,220,2,55,'#62434c')
    // Night train crest, a ring and the mountain profile.
    e(256,244,13,13,black)
    e(256,244,11,11,'#b7653e')
    e(256,244,10,10,indigo)
    e(259,241,4,4,cream)
    poly([246,246,251,240,256,245,261,243,266,248,258,250,249,249],oxide)
    path([246,246,251,240,256,245,261,243,266,248],cream)
    halo(b.ctx,223,185,43,30,'#ff701f',.15)
  }
  // A shallow gold chevron runs behind the pilot.
  path([3,277,203,277,238,267,276,267,316,lip+15],'#7b3027',3,8)
  path([3,277,203,277,238,267,276,267,316,lip+15],'#df7331',2,2)
  path([3,281,203,281,238,271,276,271,316,lip+19],'#ba4a23')
  path([3,286,203,286,238,276,276,276,316,lip+24],'#ffb457',1,2)
  r(4,294,311,5,black)
  r(5,294,311,1,'#774244')
  for(let i=0;i<23;i++) p(i*12+6,297,'#986349')
  r(4,247,3,44,black)
  r(5,255,1,36,'#a86748')
  for(let x=12;x<160;x+=12) r(x,287,6,2,'#8b5a4a')
  motes(7,y+14,146,278-y-15,115,['#150e1c8b','#e5975a35','#a2463539'],456,5)
  for(const x of [279,304]) {
    r(x,297,15,30,black)
    r(x+3,300,10,24,'#28192a')
    r(x+5,303,8,1,'#825044')
  }
  poly([300,307,320,308,325,330,292,330],black)
  path([310,309,319,309,323,327], '#96544a')
  r(315,294,14,12,black)
  r(316,296,11,1,'#c67744')
  l(308,lip-1,315,lip+11,'#bc6133',3)
  // Light on the rails is drawn with the same transform as the lamps.
  for(const [x,Y] of [[312,lip+7],[313,283]]) {
    e(x,Y,4,5,black)
    e(x,Y,3,4,'#e37229')
    e(x,Y,2,3,'#ffd96d')
    r(x+1,Y-1,2,3,'#fffec9')
  }
}

function makeCar(index: number, low: boolean) {
  return plate(-8,142,pitch+16,208,b=>{
    if(index===0) engine(b,low)
    else if(low) freight(b,index)
    else coach(b,index)
  },low?.28:.13)
}

function headlight(b:Brush,x:number,s:Station,low:boolean) {
  const offset=low?257:229
  const level=s.glow * (low?.58:.76)
  const g=b.grad(x-8,offset,203,65,'#ffd87554','#ffc1741f','#ff924400')
  b.poly([x,offset-4,x+182,offset+35,x+220,offset+80,x,offset+3],g)
  halo(b.ctx,x,offset,58,38,'#ff9f28',level)
  halo(b.ctx,x,offset,18,11,'#ffe277',level)
  halo(b.ctx,x,283,24,15,'#ff8022',level*.65)
  halo(b.ctx,x+74,327,172,16,'#ff7c23',level*.66)
  halo(b.ctx,x+85,347,131,7,'#ff8832',level*.83)
}

export function drawTrain(ctx: Ctx,s: Station) {
  const low=!s.departing
  const cam=-ctx.getTransform().e
  // The walking train fades away only beyond the trackside trees.
  const limit=low ? max(0,min(1,(cam+376)/115,(372-cam)/103)) : 1
  if(limit===0) return
  const nose=round(-488+s.train*(length+1792))
  const b=ink(ctx)
  const alpha=ctx.globalAlpha
  ctx.globalAlpha=alpha*limit*limit*(3-2*limit)
  const reflection=low ? .54 : .74
  for(let i=0;i<3;i++) {
    const x=nose-front-i*pitch
    // The engine casts its headlight on the steel before it comes into view.
    if(x>cam+644 || x+pitch<cam-(i===0?217:10)) continue
    const key=i+(low?3:0)
    cars[key] ??= makeCar(i,low)
    const bounce=s.reduced?0:round(.56*sin((nose-i*23)*PI/68))
    b.r(x,317,i===0?front:pitch,32,'#110c1d70')
    place(ctx,cars[key],s.night,x,bounce)
    if(i===0) headlight(b,x+312,s,low)
    else if(!low) {
      // One soft reflection travels the full length of the car.
      const centre=round(182+17*sin(i*1.4+nose*.004))
      const amount=min(1,max(0,1-abs(centre-x-176)/171))
      halo(ctx,centre,209,87,39,'#ef6322',s.glow*amount*.23)
      if(i===2) halo(ctx,x+4,327,57,9,'#ff5515',s.glow*.49)
    }
    for(const dx of [43,295]) {
      const X=x+dx
      if(X<cam-20||X>cam+670)continue
      const amount=1-min(1,abs(X-186)/120)
      if(amount>.02) halo(ctx,X,347,36,4,'#ec6521',s.glow*amount*reflection)
    }
  }
  ctx.globalAlpha=alpha
}
