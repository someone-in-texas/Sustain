import type { Age, Ctx, Station } from '../types'
import { flapTime, pickUp, setDown, sipStart, sipEnd } from '../../game/drink'
import { onLedge } from '../character/sip'
import { drawBluebird } from './bluebird'
import { dice, halo, ink, min, painting, place, plate, round, sign, sin, staged } from './paint'
import type { Brush, Plate } from './paint'
export { drawCanopy, drawLamp } from './ironwork'

const iron='#170f24', dark='#2c1727', orange='#fa8b2e', amber='#ffc347', cream='#ffe2a0'
const walls=([0,1,2,3] as const).map(age=>staged(()=>painting(-110,43,218,244,function*(b) {
  wall(b,age>=2)
  yield
  phone(b,age)
  yield
  soda(b,age)
},.46)))
const benches: Plate[] = []

function wall(b: Brush, modern: boolean) {
  const {r,poly,l,path,p,grad,motes,cut} = b
  const wood=modern ? ['#1c2037','#29253c','#3d3741','#644141','#a0573c'] : ['#3b1a32','#462036','#754046','#ac5738','#e18345']
  const rng=dice(4928)
  // The two end walls are in perspective. Riders can walk either side of them.
  poly([-103,48,36,47,102,84,102,267,37,281,-101,281],iron)
  r(-97,57,135,220,grad(-98,154,132,-32,...wood))
  poly([39,56,99,84,99,267,39,277],grad(39,117,60,-34,wood[2],wood[1],wood[2],wood[3]))
  for(let y=63; y<276; y+=16) {
    r(-96,y,132,2,iron)
    r(-95,y+2,131,1,'#421629')
    r(-95,y+3,130,1,'#f28d4e68')
    r(-95,y+4,130,3,rng()>.5?'#27102a37':'#f08e4234')
    motes(-95,y+3,119,11,57,['#ffb15234','#22102954','#5a192653','#ffc3812c'],y,9,1)
    for (const x of [-90,-82,-30,29]) {
      p(x,y+6,'#46182b')
      p(x,y+7,'#e48d51')
      p(x,y+11,'#593336')
    }
  }
  for (let y=67;y<277;y+=15) {
    const h=round(84+(y-67)*.87)
    l(39,y,99,h,iron,1,2)
    l(39,y+2,99,h+2,'#c96837')
    for(let j=0;j<27;j++) {
      const u=rng(.85),v=rng(11)
      l(40+u*60,y+(h-y)*u+3+v,44+u*60,y+(h-y)*(u+.07)+3+v,rng()<.5?'#24102466':'#ea753c4d')
    }
  }
  for (const x of [-101,33,96]) {
    const y=x===96?82:53
    const hi=x===96?186:228
    r(x,y,7,hi,iron)
    r(x+1,y+1,5,hi-2,grad(x+1,y,5,0,wood[1],wood[2],wood[1],wood[3]))
    r(x+5,y+1,1,hi-1,modern?'#945236':'#e7813c')
    motes(x+2,y+2,3,hi-7,52,['#20102159','#fba76d4e'],x,1,6)
  }
  r(-97,269,130,8,grad(-96,269,0,8,'#442036','#281324','#361c26'))
  r(-97,271,129,1,'#171126')
  r(-40,268,63,1,'#d87743')
  // The sun is in the lower sash for a few minutes. Telephone poles in it
  // face the opposite direction to the ones across the tracks.
  poly([56,82,95,101,95,180,56,176],iron)
  poly([59,87,93,103,93,165,59,164],grad(65,91,0,73,'#202039','#693251','#d4463e','#fd9647','#612143'))
  poly([60,90,91,105,91,114,60,101],'#14132c72')
  poly([61,148,68,134,72,136,81,126,91,139,91,151],'#52243c')
  for (const [x,y] of [[68,132],[82,124]]) {
    r(x,y,2,22,iron)
    r(x-3,y+3,8,1,iron)
    p(x-1,y+2,iron)
    p(x+3,y+2,iron)
  }
  path([61,134,67,136,74,134,82,127,88,128,91,126],iron)
  for (const x of [61,70,79,88]) {
    const y=round(89+(x-60)*.47)
    r(x,y,2,62,iron)
    r(x+2,y+1,1,57,'#7c3a30')
    p(x+2,y+30,'#fb8b37')
  }
  path([60,115,92,124],iron,3)
  path([60,118,92,127],'#8b351e')
  path([59,180,59,87,93,104,93,176], '#512327',2)
  path([56,176,56,83,94,101,94,176], '#ce6636')
  path([54,81,96,100],iron,3)
  path([55,80,96,99],'#bc5c33')
  for (let x=64;x<90;x+=5) {
    const y = 110+(x-58)*.46
    l(x,y,x+1,y-4,'#ffc56629')
    p(x,y+10,'#ffab593b')
  }
  // Ticket office, rolled half shade, old serigraph of the notch.
  cut(-93,116,58,77,iron,3)
  r(-90,118,52,72,grad(-90,119,0,71,'#382239','#7f4344','#c2713f','#542d3e'))
  for(let i=0;i<8;i++) {
    r(-90,119+i*4,52,3,i===7?'#bd8959':'#93634d')
    r(-90,119+i*4,52,1,'#c48c59')
    p(-40,120+i*4,iron)
  }
  r(-90,149,52,4,'#542434')
  poly([-89,176,-82,165,-69,172,-61,160,-54,164,-39,155,-39,190,-89,190],'#2c1d32')
  for(const x of [-91,-74,-56,-39]) {
    r(x,118,2,71,iron)
    r(x+2,118,1,71,'#a56141')
  }
  for(const y of [116,150,188]) {
    r(-92,y,56,3,iron)
    r(-92,y+2,56,1,'#af6042')
  }
  cut(-96,190,64,7,iron)
  r(-95,190,62,1,'#d5773c')
  r(-94,191,59,3,'#8e4b37')
  r(-91,193,51,1,'#5a2729')
  for(const x of [-90,-46]) {
    r(x,196,5,8,iron)
    p(x,200,'#bf6338')
  }
  cut(-91,211,56,13,iron,2)
  r(-90,212,54,11,'#663032')
  r(-89,213,52,1,'#bb6f48')
  sign(b,-85,215,'BELLWEATHER','#e5a865')
  for(const x of [-89,-38]) p(x,218,'#f9b65e')
  // Supply pipe and old conduit to the wall box.
  path([-20,65,-20,142,-17,145,-17,266],iron,5)
  path([-19,65,-19,142,-16,145,-16,266],'#855142',2)
  for(let y=97;y<269;y+=42) {
    r(-21,y,9,4,iron)
    r(-20,y,7,2,'#9a5943')
    p(-15,y,cream)
  }
  cut(-8,126,21,14,iron)
  r(-7,127,19,12,'#8c4933')
  r(-6,128,17,10,'#b15f3d')
  for(let i=0;i<3;i++) r(-4,130+i*2,10,1,dark)
  path([-4,126,-4,110,19,110,19,146],iron,2)
  path([-4,125,-4,110,19,110,19,146],'#a06a47')
  b.motes(-92,209,58,53,45,['#ffae5741','#30102589'],912,3,1)
  // Tarred shadow where the eaves meet the clapboards.
  poly([-97,48,36,48,97,82,97,105,38,77,-97,83],grad(-61,50,2,47,'#0c0a19ee','#1c1127ad','#150e2100'))
}

function phone(b:Brush, age: number) {
  const {r,p,cut,path,grad,l,poly,motes} = b
  const modern=age>=2
  if(modern) {
    // The old half-shade ticket window gains a paper network map.
    b.ctx.save()
    b.ctx.translate(-73,-24)
    cut(0,146,29,66,iron,2)
    r(1,147,27,64,'#694032')
    r(2,148,25,62,'#4d3a38')
    r(4,151,21,41,'#d2985d')
    r(5,152,19,8,'#573139')
    sign(b,7,154,'RAIL','#f6d496')
    path([7,166,11,167,14,165,10,172,12,177,20,180,18,184,21,189],'#9a5930')
    path([20,165,16,168,18,172,14,178,15,183,7,187],'#613331')
    for(const [x,y] of [[7,166],[14,166],[10,172],[14,178],[16,183],[21,189]]) r(x-1,y-1,3,3,'#803332')
    r(7,198,14,2,'#ac6a42')
    r(10,201,8,2,'#80503e')
    r(2,149,1,60,'#a85b36')
    r(2,147,25,1,'#e99b4a')
    r(5,194,18,1,'#9a6039')
    p(3,148,'#ffd380')
    p(25,148,'#ffd380')
    b.ctx.restore()
  }
  r(10,200,7,77,iron)
  r(11,202,4,75,grad(11,204,4,0,'#694249','#353049','#8e5251'))
  cut(6,275,15,4,iron)
  r(7,275,12,1,'#af6b41')
  cut(-5,141,36,72,iron,4)
  cut(-4,142,34,69,grad(-4,143,34,-3,'#36324d','#81605e','#46344b','#43334c','#c47e56'),3)
  cut(3,152,25,57,'#241626',2)
  r(4,151,23,3,iron)
  r(1,146,2,64,'#bd7964')
  r(28,147,1,61,'#efac6b')
  path([1,151,1,146,3,143,5,142,24,142,28,146,28,150],cream)
  r(5,150,22,1,'#efb575')
  r(4,154,23,1,'#864139')
  r(8,155,16,1,'#6a3735')
  r(10,156,11,1,'#49233a')
  r(-3,160,1,32,'#a9715e')
  r(-2,174,1,12,'#c07b54')
  p(-2,170,cream)
  l(24,153,27,156,'#7a3835')
  r(6,145,19,4,'#bb7750')
  motes(5,144,20,5,14,['#ffb9695e','#7527336d'],22)
  r(8,166,13,40,iron)
  r(9,167,11,37,grad(9,167,11,0,'#7c5861','#bb8b73','#744348','#492a3f'))
  r(10,168,9,4,'#817781')
  r(11,169,7,2,'#342b44')
  r(13,169,2,1,'#ecc189')
  for(let j=0;j<4;j++) for(let i=0;i<3;i++) {
    const x=10+i*3, y=183+j*3
    r(x,y,2,2,iron)
    p(x,y,'#d5a477')
  }
  r(11,198,8,3,iron)
  r(12,200,5,1,'#b38b80')
  r(19,171,4,29,'#3d182a')
  // Chrome spring hooks and a shiny wear patch inside the cradle.
  r(19,173,4,28,'#160e20')
  r(20,175,1,24,'#643c40')
  for(const y of [174,195]) {
    r(16,y,7,5,'#342031')
    r(17,y,5,3,'#8c5959')
    r(17,y,4,1,'#e39366')
    p(20,y,cream)
  }
  p(10,203,orange)
  if(age>=1) {
    l(2,158,1,174,'#734154')
    p(1,167,'#aa6755')
    poly([4,160,9,161,8,166,4,165],'#b57e4a')
    r(5,162,2,1,'#e2bb78')
  }
  if(modern) {
    // A little verdigris at the edges, a pale scar and a replacement card.
    motes(-4,151,6,57,21,['#b46537','#8d674d','#515757','#634352'],338,2,2)
    motes(27,149,3,47,11,['#b17251','#ac5845','#546152'],311,2,3)
    r(5,145,20,4,'#a05338')
    r(8,145,16,2,'#cf8b49')
    r(9,146,12,1,'#654034')
    r(6,163,3,2,'#d29963')
    r(5,166,2,8,'#7d4b4a')
    r(2,203,2,4,'#6d5a4b')
    p(-2,154,'#f79843')
    p(28,183,'#f3955c')
    p(29,181,'#fda866')
    r(13,169,3,1,'#f0d297')
    if(age>2) {
      r(6,154,17,11,'#28172b')
      r(7,155,15,8,'#6f8271')
      r(8,156,13,6,'#a8aa7c')
      r(9,157,9,1,'#6c4942')
      r(9,159,5,1,'#694347')
      r(17,160,3,1,'#fcd282')
      p(20,156,cream)
      r(28,162,1,9,'#948370')
      r(10,252,5,5,'#271828')
      r(10,253,5,3,'#787273')
      p(11,253,'#ffe596')
    }
  }
}

let cradle: Plate | undefined
function telephoneCordAndHandset(b:Brush) {
  const {r,p,cut,path}=b
  path([18,198,20,218,19,222,16,224,13,224,10,221,10,203],iron,2)
  path([18,198,20,218,19,222,16,224,13,224,10,221,10,203],'#a9674f')
  for(let j=0;j<10;j++) {
    p(10,204+j*2,'#f2b476')
    p(19+(j>4?1:0),202+j*2,'#f2b476')
  }
  // Bakelite receiver with a small nick in the chrome trim.
  path([15,176,20,176,22,180,22,193,20,197,16,197], '#0e0c1b',4)
  cut(13,173,8,9,iron,2)
  cut(14,193,8,8,iron,2)
  path([16,173,20,174,24,176,25,192,22,197], '#d58b59')
  r(22,180,1,12,'#50384c')
  r(19,175,1,5,'#493349')
  r(19,195,1,4,'#4f3447')
  p(23,176,cream)
  p(24,194,orange)
  p(14,174,'#686077')
}

function soda(b:Brush, age:number) {
  const { e,r,l,poly,path,p,grad,cut,motes }=b
  const rng=dice(54+age*8)
  const old=age>1
  // Bent red metal, seen from slightly to the left.
  e(64,277,36,3,'#1c102384')
  for (const x of [42,57,91]) {
    r(x,273,6,5,iron)
    r(x+1,275,3,1,'#a26447')
  }
  cut(35,144,65,131,iron,4)
  cut(36,145,63,128,grad(35,144,62,8,'#39122a','#771e2b','#52192b','#801b27','#9e2726'),4)
  r(38,148,18,122,grad(38,153,18,0,'#421628','#771927','#5f1724','#481627'))
  r(37,148,1,122,'#9c3340')
  r(55,145,2,127,'#261126')
  r(52,149,1,120,'#8d2635')
  r(39,149,1,116,'#892c3b')
  r(46,147,6,1,'#a02a37')
  motes(39,150,14,118,140,['#ce515343','#2b112873','#99433455'],812,2,5)
  cut(57,146,42,127,old?'#ae4737':'#c3372c',3)
  r(58,149,40,121,grad(57,150,44,115,old?'#a33d35':'#bf2b22',old?'#913137':'#bb2a22','#81202b','#5f1728'))
  motes(58,148,39,116,125,['#fc802838','#6e192733','#f8272b35','#1d11292d'],184,2,8)
  r(57,149,1,120,'#ffa467')
  r(98,149,1,118,'#d8764c')
  r(60,146,35,1,'#ffbe6b')
  path([42,145,94,145,98,148,99,154], '#db7753')
  r(54,145,9,1,cream)
  r(96,148,1,26,'#f87a38')
  path([90,146,95,146,98,149,98,156], '#ffda72')
  p(58,147,cream)
  r(57,151,1,11,cream)
  l(39,146,53,145,'#e68f6b')
  p(40,146,cream)
  r(41,151,1,29,'#713046')
  r(41,163,1,8,'#95354a')
  r(42,162,1,5,'#da5050')
  r(52,245,1,18,'#ba3a3a')
  r(54,260,1,8,'#da4738')
  r(52,263,2,3,'#5c1c30')
  p(53,264,'#ef7b4a')
  r(38,181,2,4,'#4a1830')
  p(38,181,'#d96045')
  r(55,174,1,12,'#ff9757')
  r(56,189,1,13,'#ed6c42')
  r(55,232,1,14,'#b04c39')
  r(57,226,1,11,'#ff8e46')
  r(97,176,1,46,'#b94a33')
  motes(58,228,38,39,52,['#ff924739','#47152b88'],44,2,3)
  // Loma Fizz. The emblem is a striped sun slipping into a pair of mountains.
  e(78,163,10,10,'#f69829')
  r(59,159,38,1,'#ffb332')
  r(59,162,38,2,'#ffbe36')
  r(59,165,38,1,'#ffcf4b')
  r(68,161,21,1,'#cb4024')
  r(68,164,21,1,'#cf4223')
  poly([59,168,64,165,72,169,79,164,85,168,92,166,96,168,96,176,59,176], '#792235')
  path([59,168,64,165,72,169,79,164,85,168,92,166,96,168], '#f57d28')
  r(59,175,38,1,'#f2922a')
  sign(b,60,170,'LO','#ffd169')
  for(const x of [68,72]) r(x,170,1,5,'#ffd169')
  p(69,171,'#ffd169')
  p(70,172,'#ffd169')
  p(71,171,'#ffd169')
  sign(b,74,170,'A','#ffd169')
  sign(b,81,170,'FIZZ','#ffd169')
  // Glass and illuminated cans. Each shelf has different scratches and gaps.
  cut(59,177,28,51,'#ef9a5c')
  r(60,178,26,49,iron)
  r(61,179,24,47,grad(60,179,0,46,'#8e3921','#4c1b25','#722b20','#421825'))
  for(let j=0;j<3;j++) {
    const y=181+j*15
    r(61,y+11,24,2,'#361428')
    r(61,y+11,24,1,'#e78a46')
    for(let i=0;i<4;i++) {
      if((age===0 && j===2 && i===3)||(age===1 && i===2&&j===0)||(age===3&&j===1&&i===0)) continue
      const x=62+i*6
      const color=['#e35c22','#b83d24','#ff921a','#629044','#829160','#d78444'][(j+(i>2?2:0)+age)%6]
      cut(x,y,5,11,'#431623')
      r(x+1,y+1,4,9,color)
      r(x+1,y,3,1,'#edb763')
      r(x+1,y+9,3,1,'#ffae55')
      r(x+1,y+2,1,5,'#ffbc49')
      p(x+1,y+1,'#fff9ac')
      r(x+2,y+3,2,3,'#a83e28')
      p(x+3,y+4,'#ffe281')
      p(x+2,y+5,cream)
      r(x+3,y+7,1,2,'#ffdb783d')
      p(x+4,y+1,'#a53d2a')
      p(x+4,y+8,'#8a3128')
      p(x+1,y+9,'#ffdd91')
    }
  }
  l(62,202,76,180,'#fff2593e',2,2)
  l(65,203,78,184,'#ffd99753')
  l(72,220,84,199,'#fff19634',3)
  for(let i=0;i<15;i++) p(62+rng(22),180+rng(44),'#ffd7867b')
  halo(b.ctx,73,197,21,29,'#ff8526',.22)
  p(60,177,cream)
  r(63,177,5,1,'#ffd78a')
  r(59,191,1,15,'#ffca6d')
  r(84,201,1,10,'#a34423')
  r(61,223,23,1,'#ab5832')
  r(61,225,23,1,'#271426')
  p(86,226,cream)
  cut(89,187,8,26,'#eaa171')
  r(90,188,6,24,'#472233')
  r(91,190,4,3,iron)
  p(93,191,cream)
  r(91,195,4,1,amber)
  r(91,197,4,4,'#ab6654')
  r(91,203,4,5,iron)
  r(92,204,2,2,'#e99c64')
  r(91,209,4,2,'#a2644d')
  // Spring door, black rubber lip and return slot.
  cut(63,240,27,18,'#e9a05a')
  cut(64,241,25,16,iron)
  r(65,242,23,12,grad(66,242,0,14,'#1a1122','#39182a','#6d3640'))
  r(65,243,23,2,'#110e1d')
  hatch(b,12)
  r(65,254,23,1,'#ae6147')
  r(69,255,9,1,'#814438')
  r(65,256,22,1,'#cf8f69')
  r(66,240,14,1,cream)
  r(63,241,1,14,'#7a4548')
  for(let i=0;i<4;i++) r(63,263+i*2,27,1,'#441427')
  for(let i=0;i<64+age*27;i++) {
    const x=rng()<.43 ? 38+rng(6) : rng()<.4 ? 97+rng(2) : 54+rng(6)
    const y=149+rng(120)
    p(x,y,rng()<.53?'#f19563':'#2a0e20')
    if(rng()<.25) p(x+1,y+1,'#d0746a')
  }
  if(old) {
    // Repair plate and faded trim, the sun still shines through the enamel.
    cut(88,216,10,16,iron)
    r(89,217,8,14,'#683340')
    r(90,219,6,6,'#231326')
    r(91,220,4,1,'#50ac93')
    r(91,227,4,2,'#cc7a4a')
    motes(59,227,35,13,24,['#e0a26385','#5f2530'],52,2,1)
  }
}

function seat(b:Brush,modern:boolean) {
  const {r,p,path,cut,grad,motes,e}=b
  e(516,272,48,4,'#2d142966')
  const oak=modern?'#935034':'#874026'
  for(const x of [481,550]) {
    const d=x===481?1:-1
    path([x,233,x+5*d,246,x+6*d,260,x,274],iron,4)
    path([x+1,234,x+5*d,246,x+6*d,260,x+1,274], '#6d3631')
    path([x-2*d,234,x-4*d,245,x-2*d,255,x-5*d,274], iron,3)
    path([x-2*d,235,x-4*d,245,x-2*d,255,x-5*d,273], '#a5522e')
    r(x-6,273,14,3,iron)
    r(x-5,273,10,1,'#773929')
    p(x-4,273,orange)
  }
  r(482,243,72,3,iron)
  r(482,244,70,1,'#5f302b')
  // Two narrow slats let a ribbon of water shine through.
  for(const x of [482,549]) {
    r(x,214,4,17,iron)
    r(x,216,1,13,'#944327')
  }
  for(let j=1;j<3;j++) {
    const y=207+j*7
    cut(476,y,81,6,iron)
    r(477,y+1,79,4,grad(477,y,79,1,oak,'#632628',oak,'#633539'))
    r(478,y,75,1,j===1?'#ed8739':'#b65e32')
    motes(478,y+1,72,3,27,['#29112169','#e86f363a'],y,5,1)
    for(const x of [482,551]) {
      r(x,y+2,2,2,iron)
      p(x,y+2,'#ffbf54')
    }
  }
  cut(474,230,85,9,iron)
  for(let j=0;j<3;j++) {
    const y=230+j*2
    r(475,y,82,2,j===1?oak:'#6f332b')
    r(476,y,80,1, j===0?'#f4923f':'#ab6136')
    motes(477,y,77,1,18,['#f9b85474','#41152563'],j+273,3,1)
  }
  r(476,237,80,1,'#89452b')
  r(477,230,19,1,'#ffd067')
  for(const x of [479,552]) {
    const d=x===479?-1:1
    path([x+3,215,x+7*d,221,x+7*d,227,x+3*d,230,x,232],iron,3)
    path([x+3,215,x+7*d,221,x+7*d,226,x+3*d,230,x,232],'#b76838')
    r(x-3,222,10,3,iron)
    r(x-2,222,8,1,'#bb6330')
    p(x-1,222,'#ffb746')
  }
  if(modern) {
    // Small brass repair where two slats split.
    r(537,215,10,4,'#bd6b34')
    r(538,215,7,1,'#f2be5c')
    p(538,217,iron)
    p(545,217,iron)
  }
}


// A smoked spring flap closes over the tray once the cans have settled.
function hatch(b:Brush,h:number) {
  if(h<1) return
  const {r,p,grad}=b
  r(65,242,23,h,grad(66,242,0,h,'#190f21','#35172b','#592537'))
  if(h>5) {
    r(66,241+h,21,1,'#9b4e49')
    r(71,239+h,11,1,'#35152c')
    r(72,240+h,9,1,'#d87d59')
    p(74,240+h,'#ffc880')
  }
}

const closing=(s:Station)=>s.sharing ? sipEnd : flapTime
function dispenser(ctx:Ctx,s:Station,t:number) {
  const b=ink(ctx)
  const count=s.age===0?2:s.sharing && t>=pickUp?0:1
  const relay=t<.62 ? Math.sin(t/.62*Math.PI) : 0
  b.r(91,197,4,2,relay>.4?'#ffdb78':'#ef752a')
  halo(ctx,93,198,8,7,'#fd6d19',relay*.65*s.glow)
  b.r(65,242,23,12,'#180d20')
  halo(ctx,76,250,17,13,'#ff7116',min(1,t*7,(closing(s)-t)*4)*s.glow*.42)
  for(let i=0;i<count;i++) {
    const dt=t-.12-i*.22
    if(dt<=0) continue
    const j=dt<.15 ? (dt/.15)**2 : 1
    const bounce=dt>.15&&dt<.36?2*sin((dt-.15)/.21*Math.PI):0
    const y=s.reduced?251:round(242+j*9-bounce)
    const x=count===1 ? 71 : i?77:66
    b.cut(x,y-3,10,6,'#712730')
    b.r(x+1,y-3,7,5,i===0?'#da592b':'#b37626')
    b.r(x+1,y-2,7,1,'#ffd565')
    b.r(x+5,y-1,2,2,'#fece80')
    b.r(x+8,y-2,2,4,'#ffd686')
    b.r(x+9,y-1,1,2,'#7c4540')
    b.p(x+1,y+1,'#f79835')
    b.p(x+3,y-3,'#fffbb2')
    b.p(x+8,y+2,'#d5894c')
  }
  const open=min(1,t/.13,(closing(s)-t)/.36)
  hatch(b,s.reduced ? 0 : round(12*(1-open)**2))
}

// A shallow brass return on the rubber lip. The spring door can shut
// behind the open can, leaving the second sip for her.
function waitingDrink(ctx:Ctx,s:Station) {
  const t=s.soda??0
  const depth=s.sharing&&!s.reduced ? min(3,round((t-sipStart)*10)) : 3
  if(depth<1)return
  const {p,r,cut}=ink(ctx)
  cut(67,254,19,depth+2,iron)
  r(68,254,17,1,'#ffc275')
  r(68,255,17,depth-1,'#914236')
  r(70,254+depth,14,1,'#4c2130')
  if(depth>1) {
    r(69,255,15,1,'#ce6543')
    p(69,255,cream)
    p(83,255,cream)
  }
  if(s.sharing && t<setDown)return
  cut(74,244,7,10,'#270e21a1')
  r(72,254,9,1,'#472133')
  r(73,254,5,1,'#9a4133')
  onLedge(p)
}

function receiver() {
  return cradle ??= plate(8,170,21,59,telephoneCordAndHandset,.46)
}

export function drawWall(ctx: Ctx,s: Station) {
  place(ctx,walls[s.age].get(),s.night)
  // The same half-open phase interval is used for the lifted receiver in
  // the actor's hand. The phone line remains plugged into (10,203).
  const u=s.phone ?? 0
  if(u<.15 || u>=.85) {
    place(ctx,receiver(),s.night)
  }
  const warmth=1-s.night*.78
  halo(ctx,82,136,46,37,'#ff7a21',.2*warmth*s.glow)
  halo(ctx,72,198,25,47,'#ff751d',s.glow*(.13+.33*s.night))
  halo(ctx,80,273,45,11,'#ff632b',s.glow*(.18+.18*s.night))
  if(s.night>.2) halo(ctx,-66,141,38,54,'#ff9035',.42*s.night)
  if(s.soda!==undefined && s.soda>=0 && s.soda<closing(s)) dispenser(ctx,s,s.soda)
  if(s.age===2 && (s.sharing || s.peachOnShelf)) waitingDrink(ctx,s)
  if(!s.reduced) {
    const b=ink(ctx)
    // Compressor relay and a tiny bubble marking the price return.
    if ((s.t+1.5)%7.25<.75) b.p(92,191,'#ffdb4f')
    const relay=s.t%17.7
    if(relay>17) {
      const power=sin((relay-17)*Math.PI/.7)
      halo(ctx,73,193,14,9,'#ff8533',.14*s.glow*power)
    }
    const t=s.t%24
    if(t>14 && t<18) {
      const x=79+round(sin(t*6))
      const y=222-round((t-14)*3)
      b.r(x,y-1,1,2,'#ffca7c')
      b.p(x+1,y,'#873725')
    }
  }
}

function bench(age:Age) {
  const key=age>=2?1:0
  return benches[key] ??= plate(465,201,104,79,b=>seat(b,key===1),.42)
}

export function drawWaitingBench(ctx: Ctx,s: Station) {
  place(ctx,bench(s.age),s.night)
  halo(ctx,487,216,32,16,'#ff751e',.16*(1-s.night))
  if(s.bluebird)drawBluebird(ctx,s.bluebird.elapsed,s.bluebird.away,s.reduced)
}

const flapLetters: Record<string,number[]> = {
  M:[17,27,21,17,17,17,17], W:[17,17,17,21,21,21,10], E:[31,16,16,30,16,16,31],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], L:[16,16,16,16,16,16,31],
  A:[14,17,17,31,17,17,17], O:[14,17,17,17,17,17,14], C:[15,16,16,16,16,16,15]
}
function flap(b: Brush,x:number,y:number,glyph:string,color:string) {
  const rows=flapLetters[glyph]
  for(let j=0;j<7;j++) for(let i=0;i<5;i++) {
    if(rows[j]&(16>>i)) b.p(x+i,y+j,color)
  }
}

const boards: Plate[]=[]
/** A fixed split-flap board. The number on the westbound matches the enamel
 * plaque of the engine many years later. There is no clock or countdown. */
function departureBoard(b:Brush,era:number) {
  const {r,p,l,path,poly,grad,cut,motes,ctx}=b
  const modern=era>=2
  const base=modern?'#292638':'#48202c'
  const strip=modern?'#694d49':'#823532'
  const rim=modern?'#ba7051':'#c56032'
  const pitch='#130f20'
  // Leave the sun clear of the sign for someone at rest.
  ctx.save()
  ctx.translate(0,-48)
  // Iron posts, each with a bolt plate through the board and a pair of feet.
  for(const x of [658,716]) {
    const dx=x===658?1:-1
    poly([x-4,314,x+3,314,x+17,325,x+5,325],'#150f233d')
    r(x-4,157,8,164,pitch)
    r(x-3,156,6,164,grad(x-3,156,6,0,strip,base,iron))
    r(x-3,160,1,158,rim)
    r(x-2,160,1,30,orange)
    cut(x-5,300,10,21,pitch)
    r(x-4,301,7,17,base)
    r(x-3,302,1,14,strip)
    for(const y of [198,207,301,317]) {
      r(x-5,y,11,3,pitch)
      r(x-5,y,8,1,strip)
      r(x-4,y,3,1,rim)
    }
    r(x-6,319,12,2,pitch)
    l(x,206,x+dx*16,190,pitch,3,3)
    l(x+1,206,x+dx*16+1,190,strip)
    p(x-3,316,rim)
  }
  // Deep, turned-down rain hood with a hairline of reflected sun.
  cut(645,157,85,36,pitch,3)
  r(647,158,81,32,base)
  r(648,160,79,1,rim)
  r(647,188,80,1,strip)
  r(648,189,78,1,rim)
  r(647,162,1,24,rim)
  poly([642,158,648,152,726,152,732,158,732,161,642,161],pitch)
  poly([644,158,649,153,725,153,730,158],grad(0,153,0,6,rim,strip,base))
  r(650,153,73,1,'#dd7741')
  r(649,153,13,1,'#ffb85c')
  r(644,158,87,1,rim)
  r(645,159,8,1,'#ff9e38')
  motes(651,154,75,3,18,[base,rim],197,3)
  // A static service number sits above the moving leaves.
  r(649,162,77,9,strip)
  sign(b,655,164,'197','#ffd291')
  sign(b,676,164,'BELLWEATHER','#e5aa70')
  for(const [x,d] of [[651,1],[723,-1]]) {
    p(x,164,'#e9a850')
    p(x,169,dark)
    p(x+d,169,rim)
  }
  const metal=modern?'#2f293b':'#312032'
  cut(649,172,77,15,pitch)
  r(651,173,73,1,metal)
  // The weathered leaves have a tiny pin on each side of the fold.
  const route=era===0 ? 'WEST':'EAST'
  const status=era===0 ? 'LATE':'LOCAL'
  for(const [left,msg] of [[654,route],[687,status]] as const) {
    for(let i=0;i<msg.length;i++) {
      const X=left+i*7
      r(X,175,6,9,metal)
      r(X,175,6,1,'#523641')
      r(X,180,6,4,modern?'#282333':'#26192b')
      if(!modern) {
        r(X,179,6,1,pitch)
        p(X,179,'#896149')
      }
      const color=left===654?'#ffe1a2':era===0?'#ff9746':modern?'#ffb857':'#e6c37e'
      flap(b,X,176,msg[i],color)
    }
  }
  r(683,175,1,9,'#6f3e38')
  // A little enamel blade held to the two legs with rusting wire.
  cut(653,211,69,18,pitch,2)
  cut(654,212,67,15,modern?'#6f8290':'#b38762')
  r(655,213,65,13,modern?'#213343':'#23333a')
  r(656,214,63,1,modern?'#3c5962':'#40544c')
  for(const x of [658,716]){r(x-1,219,3,2,pitch);p(x-1,219,'#ed9d56')}
  for(const [i,char] of [...'MOTEL'].entries())flap(b,664+6*i,216,char,cream)
  r(699,219,10,2,'#ffb35e')
  path([705,216,709,219,705,223],'#ffbf63',2)
  r(660,228,10,1,'#6f3630')
  p(669,226,rim)
  if(modern) {
    r(654,161,67,1,'#ffcb74')
    r(651,190,10,2,'#493742')
    p(655,190,cream)
    p(659,190,cream)
  } else {
    // A bent lower corner and two rain trails on the original enamel.
    path([711,189,718,188,722,189,726,186],base)
    r(725,169,1,6,'#6c3436')
    r(647,173,1,3,'#783435')
  }
  ctx.restore()
}

function board(age:Age) {
  const era=age<2?age:2
  return boards[era] ??= plate(642,102,96,178,b=>departureBoard(b,era),.38)
}

export function* prepareDepot(age:Age) {
  yield* walls[age].prepare()
  receiver()
  bench(age)
  board(age)
  yield
}

export function drawDepartures(ctx:Ctx,s:Station) {
  place(ctx,board(s.age),s.night,14)
  halo(ctx,702,120,44,19,'#ff8b2a',(.065+.18*s.night)*s.glow)
}
