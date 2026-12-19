import type { Age, Ctx, Station } from '../types'
import { PI, abs, cos, dice, floor, halo, ink, max, min, place, plate, round, sin } from './paint'
import type { Brush, Plate } from './paint'

const jet = '#180e22', plum = '#321523', ox = '#622528', light = '#ffb651', edge = '#ffdc85'
const gold = '#ae5425'
const benches: Plate[] = []
const bags: Plate[] = []

/** The cinquefoil inlay appears again in the quilt and by the rail. */
function inlay(b: Brush, age: Age) {
  const { path, l, p, r } = b
  const amber = age === 3 ? '#b6602b' : '#d77b2d'
  path([240,189,240,217,241,225,240,232], '#2a121e', 2)
  path([239,189,239,217,240,225,239,232], gold)
  path([240,195,240,212,241,219], amber)
  for (const i of [-1,1]) {
    for (const y of [201,212,223]) {
      const x = i * (y === 212 ? 9 : 7) + 240
      path([240,y,x-i*3,y-5,x,y-6], '#30101c', 2)
      path([240,y,x-i*3,y-5,x,y-6], '#a94f22')
      l(x-i*3,y-5,x-i,y-6,amber)
      p(x-i*4,y-6,light)
      const stem = y === 212 ? x-3*i : x-2*i
      l(stem,y-5,stem-i,y-9,'#b56326', 2)
      p(stem-i,y-9,light)
      l(x,y-6,x+2*i,y-9,gold, 2)
      p(x+2*i,y-9,amber)
      l(x-i,y-5,x+3*i,y-5,amber)
      r(x,y-4,2,1,gold)
    }
  }
  for (const [x,y] of [[240,190],[232,205],[249,205],[240,228]]) {
    for(let i=0;i<5;i++) {
      const a=i*2*PI/5 - PI/2
      const dx=round(2.1*cos(a)), dy=round(2.1*sin(a))
      r(x+dx,y+dy,2,2,gold)
      p(x+dx,y+dy,amber)
    }
    p(x,y,light)
    p(x-2,y-2,'#f29c3c')
  }
}

function body(b: Brush, age: Age) {
  const { r, p, cut, grad, poly, path, l, motes, e } = b
  // An oblique view into the dark well under the keys.
  e(205,276,65,4,'#31182a70')
  poly([182,212,251,212,257,274,180,274],jet)
  r(192,219,24,49,grad(197,221,0,49,'#1a111e','#4d1b21','#261223'))
  r(194,227,17,37,'#291320')
  r(195,229,15,32,grad(195,248,15,0,'#361320','#471e22','#321721'))
  motes(195,229,15,24,44,['#40151f','#511d21','#321421'],66,1,8)
  r(180,268,38,6,plum)
  r(184,267,25,1,'#5b2624')
  // Keybed supports with two tapered pilasters and skirt.
  for(const x of [183,204]) {
    const visible = x === 204
    r(x-3,220,10,15,jet)
    l(x-4,221,x+2,228,plum,3,2)
    if (visible) {
      r(x-5,222,5,1,'#9d4024')
      l(x-4,223,x+1,227,'#743022')
    }
    r(x-2,232,8,38,jet)
    r(x,235,4,34,visible ? '#6e2b24' : '#3e1920')
    r(x,238,1,28,visible ? '#bc5629' : '#733025')
    r(x+3,234,1,24,'#331221')
    for(const y of [232,235,262,266]) {
      r(x-3,y,10,3,jet)
      r(x-2,y,8,1,visible ? '#8a351f' : plum)
      r(x-2,y,3,1,visible ? '#f69b3e' : ox)
    }
    r(x-4,267,12,6,jet)
    r(x-3,268,9,4,visible ? ox : plum)
    p(x,273,'#c68540')
  }
  // The upper front panel, edge burnishing and reflected pendant in the shellac.
  r(184,165,75,53,jet)
  r(186,166,35,45,grad(186,172,35,0,'#673024','#8e3720','#572324','#260f20'))
  r(187,170,28,23,jet)
  r(188,171,26,21,grad(189,183,25,0, '#6d2d24','#8f3a23','#572126','#541e26'))
  motes(189,172,22,12,86,['#b257223d','#2c142338','#f08a2928'],91,2,8)
  r(188,171,1,19,'#af562a')
  r(185,169,1,22,light)
  path([190,190,212,190,212,171], '#de7329')
  r(192,189,14,1,'#57211d')
  l(197,190,206,175,'#ffbb4c34',2,2)
  l(202,190,208,181,'#ed933e34',2,3)
  r(215,167,3,33,'#6c2721')
  r(216,168,1,30,'#db7131')
  p(217,170,edge)
  // Walnut side cheek. Leave a dark surround around each piece of brass.
  r(218,164,44,112,jet)
  r(219,166,42,108,grad(220,165,34,90,'#81331f','#5e2420','#421821','#572024','#301222'))
  motes(220,167,39,91,270,['#2e102394','#b8482c46','#f8913815'],4556,2,14)
  r(224,171,33,92,'#2c1020')
  r(225,172,31,88,grad(224,185,30,60,'#4c1c1d','#6b2921','#35152a','#47151d'))
  motes(226,174,28,75,175,['#7e282540','#3110238a','#cc542834'],5556,2,12)
  path([223,169,223,262,257,262], '#a54123')
  path([226,173,255,173,255,259], '#9e4526')
  path([221,167,221,263], '#ef802d')
  r(220,172,1,29,'#ffb443')
  r(259,169,1,86,'#843322')
  r(261,170,1,83,'#b45029')
  p(260,171,light)
  path([256,262,252,262,252,259,255,259,255,256],gold)
  path([225,256,225,259,228,259,228,262,224,262],gold)
  for (const [x,y] of [[226,175],[254,176],[226,258],[253,258]]) p(x,y,light)
  inlay(b,age)
  // Footing.
  cut(201,265,63,11,jet)
  r(203,266,59,8,grad(202,266,61,0,'#bf5222',ox,'#622120','#371423'))
  r(204,267,2,7,'#ffb43f')
  r(204,266,18,1,'#feb342')
  r(222,266,39,1,'#8c391f')
  r(221,267,1,7,'#240d20')
  motes(207,268,51,4,46,['#260d228b','#e7752933'],72,2,2)
  r(205,275,5,2,jet)
  r(254,275,5,2,jet)
  p(206,275,light)
  // Little returned corners, two filled nail holes and a polished strip
  // beside the left pilaster. A different scratch catches the light each year.
  path([180,221,191,224,196,231,197,261],'#281323',2)
  path([181,222,190,225,194,230,195,262],'#592422')
  r(196,237,1,16,'#853925')
  r(198,241,1,7,'#b45826')
  for(const y of [235,261]) {
    r(198,y,4,1,'#5c2422')
    p(199,y,'#d16a29')
  }
  path([197,261,195,265,191,265],'#7a2e23')
  for(const x of [182,205,217,225,257]) {
    p(x,269,'#371322')
    p(x+1,269,'#d76022')
    p(x+1,270,'#702421')
  }
  path([228,239,230,239,231,241,231,250,230,253,230,257],'#a650273f')
  r(224,200,1,46,'#74301f')
  for(const y of [179,195,203,241,251]) {
    r(221,y,1,4,'#f99639')
    p(222,y+1,'#863317')
  }
  p(224,203,'#e5702d')
  r(222,262,16,1,'#ad4624')
  r(244,262,8,1,'#a44822')
  l(228,255,252,255,'#7c3323')
  l(240,265,252,265,'#ba532a')
  r(210,275,41,1,'#3b1422')
  if(age>0) {
    path([237,249,241,247,244,247,248,244],'#8f432b')
    p(243,247,'#d98b49')
    r(238,249,2,1,'#cd7143')
  }
  // Keyboard shelf, veneer and rim.
  cut(172,209,49,11,jet)
  r(173,211,46,6,grad(174,215,40,0,'#c5652c','#522023','#8d3623','#361620'))
  r(173,216,44,1,jet)
  r(174,217,43,1,'#d27432')
  r(173,216,9,1,edge)
  r(201,215,17,1,'#9e3e24')
  motes(177,213,39,4,12,['#de62272e','#ffb85548','#4a1e25ae'],179,5,1)
  r(213,217,4,1,'#ec7a2f')
  r(208,215,5,1,'#d4762c')
  r(187,214,4,1,'#f18f2e')
  r(182,163,82,5,jet)
  r(183,164,80,2,grad(183,164,80,0,light,'#eda037','#672720','#ab4823'))
  r(184,163,36,1,'#fba438')
  r(195,163,6,1,edge)
  r(219,164,1,4,'#361320')
  r(263,164,1,2,edge)
  // A crochet border under the books. The darker holes are glimpses of the
  // walnut, with a single worn cinquefoil embroidered over the centre.
  for(let j=0;j<16;j++) {
    const y=164+j,x=222+j
    r(x,y,33-2*j,1,'#743634')
    for(let i=x;i<=254-j;i++) {
      const d=abs(i-238)
      if((d+j)%4===0 || (d-j)%4===0) p(i,y,'#cf7b53')
      else if((d+j)%4===2) p(i,y,'#4f2024')
      if(d===16-j) p(i,y,'#ffc489')
      if((d+j)%8===0&&d<14&&j%2===0) p(i,y,'#ffe3a7')
    }
  }
  for(const d of [-1,1]) for(let j=0;j<5;j++) {
    const x=238+d*(16-j*3),y=164+j*3
    path([x+d,y,x+d,y+2,x,y+3,x-d*2,y+3],'#d57b51')
    p(x+d,y+1,'#ffd49b')
    p(x,y+3,'#f9aa74')
  }
  for(const [dx,dy] of [[0,-2],[2,-1],[1,1],[-1,1],[-2,-1]]) {
    r(238+dx,171+dy,2,2,'#e6946e')
    p(238+dx,171+dy,'#fff0af')
  }
  p(238,171,'#7f322b')
  p(239,171,'#4e161c')
  r(238,179,1,4,'#f2ac73')
  r(237,181,3,1,'#ffc583')
  p(238,181,'#fff1ae')
  // Stool. Far feet remain visibly grounded behind the child's shoes.
  for (const x of [136,156,143,161]) {
    const h = x===136 || x===156 ? 34 : 40
    r(x,236,5,h,jet)
    r(x+1,238,2,h-4,h===34 ? '#56212a' : '#793124')
    if (h===40) r(x+3,244,1,30,'#b7532c')
    r(x-1,273-(40-h),7,3,jet)
    p(x+4,273-(40-h),gold)
  }
  r(132,232,35,9,jet)
  r(135,234,30,5,'#5d2021')
  r(139,236,17,2,'#37151f')
  r(142,235,9,1,'#ac4122')
  cut(129,228,40,8,jet,2)
  cut(130,229,38,6,'#79242b',2)
  r(132,229,35,3,grad(130,230,37,0,'#c44730','#6e1b27','#bd4328','#812129'))
  r(133,229,32,1,'#f8722c')
  r(137,229,8,1,light)
  for(let x=134;x<168;x+=7) {
    p(x,232,'#411624')
    p(x+1,233,'#bb4928')
  }
  r(166,231,1,3,'#ef752c')
  if(age>0) {
    r(141,231,4,1,'#953729')
    r(143,232,2,1,'#c98348')
  }
}

/** Miniature cassette deck. Both reels are redrawn as the tape advances. */
function tape(b: Brush) {
  const {r,cut,p,grad,path,motes} = b
  path([190,145,190,137,192,135,217,135,219,137,219,146],jet,2)
  path([190,142,190,137,192,135,217,135,219,137,219,142], '#ce895f')
  r(191,137,1,5,'#f5c27b')
  r(198,135,8,1,edge)
  for(let i=0;i<5;i++) {
    r(188+i*4,142,3,2,jet)
    r(188+i*4,142,3,1,i===0 ? '#e94224' : '#e5ac85')
  }
  cut(184,143,44,21,'#261023',2)
  cut(184,143,42,20,'#e5b681',1)
  r(185,144,40,18,grad(185,144,0,18,'#714346','#291526','#2c1825','#724039'))
  r(226,145,1,15,'#895356')
  r(185,145,39,6,'#241222')
  r(193,147,24,2,'#684349')
  for(let i=193;i<217;i+=2) p(i,147,i%3===0 ? '#ffbc66' : '#ae8c72')
  r(202,146,1,4,'#f39042')
  cut(186,146,5,5,'#c88c6a')
  cut(187,147,3,3,'#381e2e')
  p(188,147,light)
  r(186,152,5,9,'#1e1122')
  for(let i=0;i<3;i++) r(187,153+i*3,3,1,'#7a4747')
  cut(192,152,16,9,'#d49365')
  r(193,153,14,7,'#644345')
  r(194,154,12,4,'#291724')
  r(199,155,3,2,'#d0804e')
  for(const x of [196,203]) {
    cut(x-1,154,3,3,'#d9985b')
    p(x,155,plum)
  }
  b.e(216,156,6,5,'#9c5f4d')
  b.e(216,156,6,4,'#1d1023')
  for(let i=-4;i<=4;i+=2) for(let j=-2;j<=2;j+=2) p(216+i,156+j,'#472334')
  motes(209,152,8,8,6,['#865341'],319)
  r(220,146,3,3,'#761526')
  p(221,146,'#ac352b')
  p(185,144,'#fff0b1')
  p(224,144,'#fff9c3')
  r(195,158,10,1,'#ad6c52')
  p(196,158,'#e6ad6d')
  p(203,158,'#e6ad6d')
  p(207,153,'#ffcd7e')
  p(225,159,'#f2ac79')
  r(187,162,4,1,'#e6aa80')
  r(217,162,5,1,'#dc9664')
}
function books(b: Brush, x: number, y: number, n: number) {
  const {r,p}=b
  for(let i=0;i<n;i++) {
    const dx = x + (i*2)%3, dy = y - 4*i
    r(dx-1,dy-4,21,5,jet)
    r(dx,dy-3,19,3,['#8d3030','#5d5541','#b46d32','#502130'][i%4])
    r(dx,dy-3,6,2,'#d39052')
    r(dx,dy-3,4,1,light)
    r(dx+7,dy-3,1,3,'#341823')
    r(dx+9,dy-3,1,3,'#ec9d4b')
    r(dx+12,dy-3,5,2,'#362333')
    r(dx+12,dy-3,4,1,i%2?'#b56c38':'#deb079')
    p(dx+18,dy-2,light)
  }
}

function bouquet(b: Brush, x: number, y: number, glass: boolean) {
  const {r,p,path,e,l,grad,cut}=b
  const rnd = dice(glass ? 111 : 222)
  // Small wildflowers, stems in a chipped mug or a jam jar.
  for (let i=0;i<15;i++) {
    const dx=round(rnd(20))-10
    const dy=round(rnd(9))
    l(x+dx,y-21-dy,x+floor(rnd(4))-2,y-10,'#4b371b')
    l(x+dx*.7,y-16-dy*.5,x+dx*.7+3*(i%2===0?1:-1),y-18-dy*.5,'#af8722',1,2)
    p(x+dx*.7,y-15-dy*.5,'#d59928')
    const X=x+dx, Y=y-21-dy
    e(X,Y,1,1,i%3===1 ? '#ffcb5a' : '#ffc798')
    p(X,Y+1,'#dd642e')
    p(X+1,Y-1,'#fff8cd')
    if(i%3===0) {p(X-1,Y-1,'#fff0af');p(X+1,Y,'#fffad4')}
  }
  if(!glass) {
    path([x-5,y-12,x-10,y-12,x-11,y-10,x-10,y-6,x-6,y-4],jet,2)
    path([x-5,y-12,x-10,y-12,x-11,y-10,x-10,y-6,x-6,y-4],'#db9864')
    cut(x-6,y-13,13,14,jet,3)
    cut(x-5,y-12,11,12,grad(x-5,y-10,11,0,'#b76b58','#ffd391','#d5845b','#704056'),3)
    r(x-6,y-14,13,2,'#f7b76e')
    r(x-5,y-12,11,1,'#65365b')
    for(let i=-1;i<=1;i++) {
      const X=x+i*4
      r(X-1,y-7,3,2,'#724263')
      r(X,y-9,1,5,'#4e3857')
      p(X,y-7,'#efa768')
    }
    p(x-4,y-10,edge)
  } else {
    cut(x-6,y-14,13,15,'#41253d',2)
    cut(x-5,y-13,11,13,grad(x-5,y-13,11,0,'#9a655a','#784242','#574149','#b17a5f'),2)
    r(x-5,y-16,11,3,'#663838')
    r(x-6,y-16,13,1,light)
    r(x-4,y-9,9,1,'#dfa459')
    for(let i=-2;i<3;i++) l(x+i,y-15,x-i*2,y-2,'#98632e')
    r(x-4,y-12,1,10,edge)
    r(x+4,y-9,1,6,'#d79660')
    p(x+3,y-2,'#fee2a3')
    p(x+2,y-15,'#ffe6a5')
  }
}
function ornament(b: Brush, age: Age) {
  const { cut, r, p, path, e, grad } = b
  if(age===0) {
    tape(b)
    books(b,239,163,2)
    bouquet(b,237,162,false)
  } else if (age===1) {
    books(b,190,163,4)
    bouquet(b,238,162,false)
    cut(208,151,13,12,'#321824')
    r(209,152,8,9,'#864532')
    p(214,155,'#f0b963')
    r(211,154,5,1,light)
    // A loose chain with the room key.
    path([214,161,217,166,218,170], '#e1a65e')
    b.poly([218,169,222,175,218,181,214,175], '#15939c')
    p(218,171,edge)
    r(216,174,4,2,'#ecc990')
  } else if (age===2) {
    books(b,191,163,2)
    bouquet(b,225,162,true)
    // Rosemary cutting from the ditches. It spills down the back.
    cut(240,148,17,15,'#5b2429',2)
    r(241,149,13,12,grad(241,150,13,0,'#e37936','#7d362a'))
    r(238,147,19,4,'#873628')
    r(238,147,17,1,light)
    const rand=dice(993)
    for(let i=0;i<32;i++) {
      const X = i<18 ? 237+rand(25) : 258+rand(7), Y=i<18 ? 136+rand(11) : 140+rand(45)
      path([247,146,X-3,Y-2,X,Y],'#413023')
      e(X,Y,3,2,'#383120')
      e(X,Y-1,2,2,i%2===0?'#827128':'#9a7424')
      p(X-1,Y-3,'#fbbc35')
    }
  } else {
    // A miniature landscape in a weathered frame, looking the other way.
    b.poly([187,163,191,141,207,141,210,163], jet)
    path([187,162,191,141,207,141,205,162,187,162], '#eea441',2)
    b.poly([190,160,193,144,205,144,203,160], grad(195,144,0,15,'#4c3663','#fca55b','#c65730'))
    b.poly([191,156,194,152,198,155,202,150,204,153,203,160,191,160], '#44273b')
    p(198,153,'#ffeaac')
    p(198,158,edge)
    r(192,141,14,1,edge)
    books(b,211,163,1)
    bouquet(b,242,162,true)
  }
}

function rabbit(b: Brush) {
  const {e,p,r,l}=b
  const shadow='#a55842', apricot='#f39c57', cream='#ffd083'
  // Far ear and right foot.
  e(147,261,4,7,'#642c33')
  e(147,261,3,6,'#e49154')
  e(146,270,7,8,'#602934')
  e(146,270,6,7,apricot)
  e(146,269,4,5,cream)
  e(152,274,4,5,'#793436')
  e(152,274,3,4,apricot)
  e(153,273,2,3,cream)
  e(141,274,5,5,'#683031')
  e(141,274,4,4,apricot)
  e(140,273,3,3,cream)
  l(141,266,137,271,shadow,3,3)
  l(141,266,138,270,apricot,2,2)
  l(146,266,148,269,shadow,2)
  e(142,258,7,7,'#612439')
  e(142,258,6,6,apricot)
  e(144,258,5,5,cream)
  e(143,254,4,2,'#ffe2a1')
  l(138,262,146,265,'#a32931',2,2)
  r(141,265,2,3,'#d93932')
  e(135,260,4,8,'#7b363c')
  e(135,260,3,7,'#e98551')
  l(136,254,133,262,cream,2,2)
  l(136,257,134,264,'#bd5c4b')
  p(138,255,'#ffebad')
  r(142,257,1,2,jet)
  p(147,257,plum)
  p(145,259,ox)
  p(144,260,'#b96148')
  p(145,261,shadow)
  p(140,256,'#af6e4e')
  l(145,273,143,275,shadow)
  p(139,271,'#fff1b4')
}

function luggage(b: Brush, age: Age, shadow=true, plush=true) {
  const { e, l, r, path, p, cut, grad, poly, motes } = b
  if(shadow) e(120,278,plush?34:23,3,'#1c0e2499')
  if(age===0) {
    // Color blocked nylon pack and its unfastened shoulder strap.
    path([111,249,113,239,116,236,122,236,126,241,126,247],jet,3)
    path([111,248,113,239,116,236,122,236,126,241,126,246],'#c32f62',2)
    path([113,239,116,236,122,236,126,241], '#fd946d')
    path([110,252,106,254,102,267,97,273,97,276,104,277],jet,3)
    path([110,252,106,254,102,267,97,273,97,276,104,277],'#922e5c',2)
    path([110,252,106,254,102,267], '#e8507b')
    cut(103,241,33,37,jet,7)
    cut(104,242,32,35,grad(105,247,30,6,'#4d2452','#163b5c','#286275','#5c2d57'),7)
    cut(109,243,28,33,'#311c44',6)
    cut(111,244,26,30,grad(111,245,19,22,'#37526f','#128795','#1c6477','#384d73'),6)
    path([110,264,111,250,117,244,129,244,135,249], '#ec487c')
    path([107,261,109,250,115,243,127,243], '#9c3d86')
    path([112,251,116,246,127,245,133,248], '#70d4b4')
    poly([111,264,135,249,136,258,111,273], '#75ad61')
    l(112,266,134,252,'#c1d660',1,2)
    poly([113,265,136,255,135,273,130,277,112,276], '#592856')
    path([113,265,136,254,135,259,113,269], '#b42f68',2)
    cut(115,266,17,10,grad(114,266,10,8,'#464470','#32234e'),2)
    r(115,265,15,1,'#d94779')
    r(116,267,2,3,'#c88666')
    path([108,269,106,275,109,276,113,267], '#8d2b6c',2)
    r(124,248,5,3,'#a01d3b')
    p(126,249,'#ff9770')
    motes(116,250,14,8,11,['#77d4af55'],218)
    // Piping, patched pocket, zipper tape and one brass slider.
    path([108,247,106,252,105,265,104,269],'#427388')
    path([112,268,114,264,129,264],'#ff6490')
    path([114,269,113,273,115,275,128,275],'#1a1733')
    p(110,253,'#fc9db7')
    p(112,246,'#ff8ca1')
    p(115,267,'#ffbd70')
    p(117,268,'#f99245')
    p(116,270,'#654149')
    for(let i=0;i<5;i++) p(118+i*2,266,'#8f5276')
    l(119,266,117,271,'#5f4771')
    p(116,273,'#905468')
    r(106,267,2,6,'#312046')
    r(107,267,1,4,'#bb315e')
    p(125,249,'#ffd779')
    if(plush) rabbit(b)
    // A clear cassette case. The label and the two empty hub pins show
    // through its top, which picks up a short reflection of the pendant.
    poly([157,272,164,269,178,272,178,277,171,280,157,277],jet)
    poly([158,273,172,275,177,272,177,276,171,279,158,276],'#6e3841')
    l(159,276,171,278,'#ab5a49')
    l(163,274,170,275,'#5e3849')
    l(171,278,177,275,'#a3574a')
    poly([157,272,163,269,178,272,171,275],'#d77e55')
    l(157,272,164,269,'#fff2b9')
    l(164,270,177,272,'#ffcb8b')
    l(157,272,171,275,'#ffe6ac')
    l(171,275,178,272,'#fffeb1')
    l(162,271,171,273,'#a95740')
    r(163,271,2,1,'#572136')
    r(170,272,2,1,'#56233b')
    r(157,273,1,4,'#f79f75')
    r(171,275,1,4,'#f59d72')
    p(159,274,'#ffd481')
    p(161,275,'#ffcd7c')
    p(168,276,'#eaa165')
    p(168,277,'#462035')
    p(174,276,'#462035')
    p(177,273,'#fff4b7')
  } else if(age===1) {
    // Hiking rucksack with bedroll.
    cut(99,241,31,37,jet,5)
    cut(100,242,29,35,grad(106,243,18,21,'#cf7c42','#9a4825','#4c2028'),5)
    cut(96,240,38,12,jet,5)
    cut(97,241,36,10,grad(100,242,0,9,'#41998d','#2d5661','#242136'),4)
    b.ring(127,245,3,'#4b8284')
    for(const x of [103,119]) {
      r(x,241,4,35,plum)
      r(x,241,2,34,'#79402b')
      r(x,253,4,4,'#bf7c36')
      p(x,253,edge)
    }
    cut(106,259,14,13,'#5c2c28',2)
    r(107,260,12,3,'#aa6132')
    p(113,262,edge)
    r(104,241,15,1,'#c79f63')
    l(128,256,136,273,jet,2)
  } else {
    const X=100
    path([109,258,109,250,111,248,121,248,123,250,123,257], jet,3)
    path([109,258,109,250,111,248,121,248,123,250,123,257], '#9d4d32')
    r(111,248,11,1,'#e5974a')
    cut(X,254,32,24,jet,3)
    cut(X+1,255,30,22,grad(X+1,255,20,14,'#bb6040','#793734','#5a2430'),3)
    cut(X+2,256,26,15,'#31142a',3)
    cut(X+2,255,26,14,grad(X+2,255,8,14,'#bb6040','#793734'),3)
    r(X+3,255,23,1,light)
    r(X+13,262,4,11,'#49202a')
    r(X+12,265,6,5,'#bf712e')
    r(X+13,266,4,2,'#6c372d')
    p(X+14,267,light)
    r(X+12,265,5,1,edge)
    r(X+29,258,1,17,'#c35835')
    r(X+23,260,1,5,'#44a29b')
    r(X+21,262,5,1,'#44a29b')
    p(X+23,262,edge)
    if(age===2) {
      path([100,255,109,254,115,258,112,263,106,276], '#7d2534',5)
      path([99,255,109,254,115,258,112,263,106,276], '#fbb45f')
      l(105,273,112,275,'#ffdc95')
    }
  }
}

function keyboard(b: Brush, s: Station) {
  const { p, l, r, path, poly, ctx } = b
  // Each white key has a separate lip, cut down one pixel on the strike.
  r(175,206,33,9,jet)
  const k = min(7,max(0,round(s.key)))
  const played = 178 + k*3
  for(let i=0;i<8;i++) {
    const x=177+i*3, y=208+(i===k && s.strike>.44?1:0)
    r(x,y,3,4,'#ad7056')
    r(x,y,2,4,'#e2a469')
    r(x,y,3,2,'#ffedaf')
    if(i!==2 && i!==6 && i<7) r(x+2,y-1,1,3,'#2b1321')
    // The key springs back while its string is still sounding. A run
    // under the pedal leaves a row of little separate reflections.
    const ring=s.ringing?.[i]??0
    if(ring>.035&&s.fallboard<.4){
      const alpha=ctx.globalAlpha
      ctx.globalAlpha=alpha*min(1,ring*1.38)
      r(x,y,2,4,'#ffae21')
      p(x,y+1,'#fffacc')
      r(x,y+3,2,1,'#ffd153')
      if(s.sustain>.06){
        ctx.globalAlpha=alpha*ring*s.sustain
        r(x,213,2,1,'#ffbb45')
        p(x+1,215,'#ff9045')
      }
      ctx.globalAlpha=alpha
    }
    if(i===k && s.fallboard<.4) {
      if(s.strike>.1 || !s.ringing&&s.sustain>.01) {
        r(x,y,2,4,'#ffc34e')
        r(x,y+1,2,2,'#fffec7')
      }
      if (s.sustain>.03 && (!s.ringing||ring>.15)) p(x-1,y+3,'#ffac32')
    }
  }
  // Hinged fallboard. Tip follows the same 17 x 16 quarter ellipse as her hand.
  const a = s.fallboard*PI/2, x=194-round(17*sin(a)), y=207-round(16*cos(a))
  poly([x,y,x+17,y,211,207,193,207], '#341420')
  poly([x+1,y+1,x+16,y+1,209,205,194,205], '#7e3021')
  if (s.fallboard<.8) {
    l(x+4,y+2,198,205,'#9e431e',3)
    l(x+6,y+2,200,205,'#b35722',2)
    l(x+9,y+3,204,205,'#813521')
    l(x+11,y+3,205,205,'#b75124')
    l(x+13,y+2,207,205,'#673124')
    l(x+16,y+1,209,205,'#b3471d')
    r(194,204,14,1,'#c9672b')
    r(198,204,6,1,'#f38c2a')
    r(201,204,2,1,'#fec359')
    r(195,205,12,1,'#4b1923')
  }
  r(x-1,y,21,3,jet)
  r(x-1,y,21,1,'#f29038')
  r(x+3,y,8,1,edge)
  r(x+6,y+1,5,1,'#ab5426')
  if (s.fallboard>.87) {
    r(x-1,y+1,25,6,'#562122')
    r(x-1,y+1,25,1,'#ab502a')
    r(x,y+5,22,1,'#e78d35')
    r(x+8,y+2,6,2,'#b7622c')
    p(x+10,y+2,edge)
  } else {
    // Music desk, and the polished cheek where a fingertip can knock.
    path([176,206,180,205,184,199,186,196,192,196,192,204,190,206],jet,2)
    poly([177,206,181,205,185,197,193,197,193,204,189,206],'#6e291d')
    path([177,206,181,205,185,197,193,197], '#ec8b32')
    r(187,198,5,1,'#9e4221')
    r(185,203,7,1,'#562025')
    r(189,199,2,1,'#aa4923')
    path([184,204,187,200,193,200], '#b85321')
    r(189,201,5,2,'#8b3321')
    p(192,201,'#d7853e')
  }
  poly([199,206,207,206,212,198,214,196,220,196,220,215,198,215], jet)
  poly([200,207,208,207,214,197,218,197,218,214,200,214], plum)
  path([200,213,200,208,202,206,208,206,214,197,217,197], '#bc5825')
  path([200,209,202,206,208,206,211,202], light)
  r(201,206,3,1,edge)
  p(216,203,'#9d4125')
  p(205,210,'#713127')
  r(199,214,20,1,'#9d4425')
  r(202,213,6,1,'#632323')
  l(211,203,215,198,'#a04928')
  p(216,201,'#dc6b27')
  p(216,210,'#763021')
  p(216,211,'#452021')
  l(210,207,207,211,'#461421')
  l(213,199,216,198,'#c65d25')
  if (s.fallboard<.5) {
    const energy=s.ringing?.[k]??s.strike
    const charge=max(s.strike,(s.ringing?energy:1)*s.sustain*.72)
    halo(ctx,played,210,12+8*charge,7+7*charge,'#ff7c14',charge*.6*s.glow)
    if (energy>.01 && s.sustain>.12) {
      const alpha=ctx.globalAlpha
      ctx.globalAlpha=alpha*energy*s.sustain
      l(178,212,198,212,'#ffb942')
      r(played-2,212,5,1,'#fff8ae')
      halo(ctx,played,203,18,22,'#ff941c',.52*s.glow)
      ctx.globalAlpha=alpha
    }
    const knock=s.knock ?? 0
    if(knock>.01) {
      const alpha=ctx.globalAlpha
      ctx.globalAlpha*=min(1,knock*1.36)
      // Grain either side of the knuckle catches a moving reflection.
      const dx=s.reduced?1:round((1-knock)*7)
      r(192-dx,200,3,1,light)
      r(192+dx,203,3,1,'#ffd26c')
      l(188,204,193,204,'#f99826')
      l(185,197,191-dx*.62,197,'#ffcc67')
      r(198+dx,201,2,1,'#ffcb55')
      p(192,201,edge)
      p(193,201,light)
      halo(ctx,192,201,26,12,'#ff9422',.47*s.glow)
      halo(ctx,191,201,12,7,'#ffa841',.64*s.glow)
      ctx.globalAlpha=alpha
    }
  }
}

// The pedal hinges under the cabinet. Keep its rim, shadow and height readable
// against a dark floor even when the light effects are set to zero.
function pedal(b: Brush, s: Station) {
  if(!s.returned && s.age===0) return
  const {ctx,r,p,l,path,e}=b
  const down=min(1,max(0,s.pedal))
  const dip=round(down*5)
  const y=267+dip
  const glow=(s.returned?1:.19)*s.glow
  halo(ctx,195,267,27,19,'#f87521',glow*.14)
  // Mount with a return rod and a cut-out for the lever.
  r(198,262,4,12,jet)
  r(199,262,1,4+round(down*2),'#865328')
  p(199,263,'#ffaf45')
  r(201,265,2,7,'#a0441f')
  r(202,265,1,6,'#d2832f')
  p(201,266,'#ffd97d')
  e(192,276,10,1,'#25111cba')
  e(190,277,6,1,'#40162295')
  // The pivot stays still while the toe goes through its short arc.
  l(201,268,192,y,jet,1,5)
  l(201,268,192,y,'#8b401d',1,3)
  l(201,268,192,y,'#cc7123',1,2)
  l(201,268,192,y,light)
  p(199,268+round(.24*dip),edge)
  const x=184+round(down)
  path([x+11,y+2,x+10,y+4,x+6,y+5,x+2,y+5,x,y+3,x,y+1,x+3,y-1,x+8,y-1,x+10,y],jet,1,2)
  r(x+2,y,8,5,'#8c3a18')
  r(x+1,y+1,10,3,'#ba5c22')
  r(x+2,y,9,2,'#ffb331')
  r(x+1,y+1,8,2,'#ffdf62')
  r(x+2,y+3,5,1,'#e78a1b')
  r(x+5,y+4,3,1,'#ffab36')
  r(x+8,y+2,2,1,'#dfa330')
  p(x+1,y+3,'#ffe579')
  p(x+1,y+4,'#713016')
  const glint=s.reduced ? 1 : round(1.2+sin(s.t*.87)*1.1)
  r(x+2+glint,y+1,3,1,'#fffcc0')
  p(x+1+glint,y+2,'#fff4a0')
  p(x+9,y,'#ffeca4')
  if(!s.returned) {
    // Long shade beneath the keybed. The small glint returns in direct light.
    r(184,262,19,16,'#170c21ac')
    p(193,y+1,'#bc793e')
  }
  halo(ctx,190,y+1,14,10,'#ff9429',glow*(.19+down*.28))
  halo(ctx,190,279,17,4,'#ff9f25',glow*(.14+down*.42))
}

function cabinet(age:Age) {
  return benches[age] ??= plate(128,123,145,159,b=>{body(b,age);ornament(b,age)},.25)
}

function bag(age:Age,plush:boolean) {
  const key=plush?age:4
  return bags[key] ??= plate(90,229,94,56,b=>luggage(b,age,true,plush),.26)
}

export function* prepareUpright(age:Age) {
  cabinet(age)
  yield
  bag(age,age!==0)
  yield
}

/** Complete piano vignettes are also independent objects in the final projection. */
export function drawUpright(ctx: Ctx, s: Station) {
  const age=s.age
  place(ctx,cabinet(age),s.night*(1-.62*s.lamp))
  const b=ink(ctx)
  keyboard(b,s)
  pedal(b,s)
  if(age===0) {
    if (s.tape>.03) {
      const lit=s.tape*(s.reduced ? 1 : .93+.07*sin(s.t*5))
      halo(ctx,221,147,7,7,s.playback?'#60ffa0':'#ff1c0a',s.glow*lit*.65)
      b.r(188,142,7,1,'#542139')
      b.r(188,143,3,1,'#dd4225')
      b.r(192,143,3,1,'#d49067')
      b.r(220,146,3,3,s.playback?'#3bbb88':'#e52512')
      b.p(221,147,'#fff09e')
      if(!s.reduced) {
        for(const x of [196,203]) {
          const a=s.t*(x===196 ? 5 : 3.5)
          b.p(x+cos(a),155+sin(a),'#fff1b1')
        }
      }
    }
  }
  if(s.luggage) {
    const plush=age!==0 || s.rabbit!==false
    place(ctx,bag(age,plush),s.night*.7)
  }
  // A pinprick of reflected light slips along the key rail as the dust turns.
  if(!s.reduced) {
    const f=(s.t+3.2)%13
    if(f<1.2) {
      const x=173+round(f*37)
      const amt=max(0,1-abs(f-.6)*1.67)
      halo(ctx,x,217,7,5,'#ffd681',amt*.57*s.glow)
      if(amt>.55) b.p(x,217,'#ffffbe')
    }
  }
}

/** The contact point is on the seat of the rabbit. */
export function drawRabbit(ctx: Ctx, x: number, y: number) {
  ctx.save()
  ctx.translate(round(x)-143, round(y)-278)
  rabbit(ink(ctx))
  ctx.restore()
}

let carried: Plate | undefined
/** Independent old leather bag. The top of the handle is the pivot. */
export function drawSatchel(ctx: Ctx, night: number) {
  carried ??= plate(98,246,35,34,b=>luggage(b,3,false),.26)
  place(ctx,carried,night*.7,-116,-248)
}
