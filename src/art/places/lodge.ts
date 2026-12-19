import type { Ctx, Room } from '../types'
import { Brush, plate, stagedPlate, scenery, pitch, round, ease, ink, coal } from './pixels'
import { lupine, spruce, stones, rushes } from './bank'

const grounds=stagedPlate(640,302,background)
const motelSign=plate(208,251,424,27)
const trim=stagedPlate(640,302,porch)
const nights=plate(640,302)

function* background(p:Brush,age:number) {
  // The pines on the lee side survive the repaint.
  for(const [x,y,h,w] of [[50,247,129,27],[78,248,187,35],[142,243,202,40],[185,238,135,20],[329,242,163,27],[368,244,217,38],[401,239,182,31],[452,236,141,24],[565,251,90,18],[597,251,131,26]]) {
    yield* spruce(p,x,y,h+age*6,w+age*2,.78)
  }
  yield
  p.poly([4,264,29,236,68,223,188,247,399,214,499,229,571,222,612,237,636,269],p.down(217,54,'#382037','#201331'))
  const r=pitch(7749)
  for(let j=0;j<80;j++) {
    const x=23+r()*588,y=234+r()*29
    stones(p,x,y,4+r()*11,3+r()*8)
    if(j%23===22) yield
  }
  // Old porcelain insulators and a drooping run of copper still feed the sign.
  p.path([307,46,328,64,383,92,441,114,505,123,552,124],coal,2)
  p.path([307,46,328,62,383,90,441,112,505,121,552,122],'#a95c4b')
  p.path([308,55,354,95,417,121,490,135,552,139],'#180d24')
  p.box(305,39,5,46,'#2b1e31')
  p.v(309,40,33,'#a25239')
  p.h(300,48,16,'#764338')
  for(const x of [300,312]) {
    p.box(x,42,3,6,'#3e4058')
    p.h(x,43,3,'#a2b2c6')
  }
  p.fill(75,98,351,164,'#261221')
  for(let y=113;y<258;y+=9) {
    p.fill(74,y,352,9,p.down(y,9,age===1?'#914240':'#b05b3a',age===1?'#723438':'#8d3b35','#482035'))
    p.h(76,y,347,'#c1673e')
    p.h(76,y+8,347,'#3d1929')
    for(let i=0;i<51;i++) {
      p.h(77+r()*334,y+1+r()*6,1+r()*14,r()>.41?'#34122650':'#ee8e533f')
    }
    for(let i=0;i<10;i++) p.dot(81+i*37,y+3,'#371123')
  }
  p.fill(70,106,358,147,p.down(106,147,'#100a21f1','#1e102575','#220d2042','#1f0e24a2'))
  for(const x of [72,212,341,420]) {
    p.box(x,109,10,146,p.across(x,10,'#351626','#844337','#602539','#3b1529'))
    p.v(x+8,119,118,'#b45941')
    p.v(x+2,119,111,'#592034')
  }
  p.light(228,144,72,91,'#f08a2c',.44)
  p.light(321,145,78,93,'#f48b2d',.59)
  p.light(420,180,72,101,'#be373e',.36)
  yield
  roomWindow(p,94,99,age)
  roomWindow(p,353,60,age,true)
  yield
  frontDoor(p,age)
  yield
  roofline(p,age)
}

function roofline(p:Brush,age:number) {
  const r=pitch(2227)
  const fresh=age>=2
  p.poly([42,116,84,76,413,76,459,114,457,124,43,125],coal)
  p.poly([44,114,85,78,412,78,457,114],
    p.down(77,38,...(fresh?['#617594','#413d68','#292747']:['#7f3641','#6f2c38','#361b32'])))
  for(let y=81;y<112;y+=5) {
    const start=84-(y-78)
    const end=409+(y-78)
    p.h(start,y,end-start,'#150f274d')
    if(!fresh) for(let x=start+2;x<end-15;x+=13) {
      p.h(x,y+1,12,r()>.5?'#ce694856':'#ef906359')
      p.v(x+12,y-2,3,'#270f2d67')
      if(r()>.62) p.h(x,y-1,r()*7,'#0d0a202e')
    }
  }
  if(fresh) for(let i=0;i<=20;i++) {
    p.line(85+i*16,78,43+i*20.4,114,'#1a1430',2)
    p.line(85+i*16,78,43+i*20.4,114,'#907692')
  }
  p.h(84,78,327,'#cf6f4d')
  p.h(83,76,332,'#702b35')
  p.line(84,77,42,115,'#b95a37')
  p.line(412,77,457,114,'#f6a14f',2)
  p.line(414,77,458,112,'#ffd976')
  p.box(43,112,415,11,p.down(112,11,'#b65a38','#6d2531','#36142a'))
  p.h(44,112,414,'#ee8f48')
  p.h(48,114,408,'#63243a')
  p.h(48,117,410,'#843a38')
  p.h(48,122,409,'#ab5137')
  p.h(63,126,384,'#160e25')
  for(let x=55;x<451;x+=16) {
    p.box(x,123,7,5,'#502030')
    p.h(x+2,123,5,'#7d392e')
    p.v(x+6,124,4,'#9b4732')
    p.dot(x+2,125,'#1c0c20')
  }
  // Gable sheltered above the player's door, the same flower carved into its pitch.
  p.poly([181,108,279,36,380,108,377,117,184,117],coal)
  p.poly([188,113,279,46,373,113],
    p.down(42,69,'#3e1830','#792c34','#5d2130','#2f1021'))
  for(let x=200;x<365;x+=8) {
    const y=51+Math.abs(280-x)*.72
    p.v(x,y,Math.max(0,111-y),'#291429')
    if(y<110) p.v(x+1,y,110-y,'#ad5034')
    if(y<100) p.v(x+4,y+5,r()*7,'#d470334d')
  }
  p.path([184,114,279,44,374,114],'#36142a',7)
  p.path([180,108,279,35,379,108],'#6c2735',6)
  p.path([180,109,279,36,379,109],'#d7723d',2)
  p.path([180,112,279,40,379,112],'#301329',2)
  p.line(280,36,379,108,'#ffb34d',2)
  p.line(281,36,379,107,'#ffe486')
  p.line(281,43,369,108,'#ee8b38')
  p.box(274,52,12,59,p.across(274,12,'#602232','#bc5a31','#6b2e34'))
  p.h(273,110,15,'#e8912e')
  p.path([228,109,280,74,331,109],'#281324',5)
  p.path([230,110,280,78,330,110],'#b64e30',2)
  p.oval(280,80,18,18,ink)
  p.oval(280,80,17,17,p.down(63,34,'#fcc266','#aa553b','#632539'))
  p.oval(280,80,14,14,'#3f1b32')
  p.oval(280,80,12,12,'#642536')
  p.c.save()
  p.c.translate(280,80);p.c.scale(2,2)
  p.cinquefoil(0,0,'#ffda76','#ff953f','#dc693c')
  p.c.restore()
  p.light(280,80,38,37,'#ed4a16',.43)
  p.box(249,113,63,9,'#6d2531')
  p.h(249,113,63,'#eb743d')
  p.h(251,119,60,'#a54a2b')
  // A metal flue stays put through both roof replacements.
  p.box(154,56,14,35,p.across(154,14,'#211d36','#726077','#413659','#1f1739'))
  p.h(155,89,12,'#ae674d')
  p.box(150,55,22,5,'#1b1935')
  p.h(151,55,21,'#d78c5e')
  p.box(157,48,9,7,'#342546')
  p.poly([149,48,156,43,164,43,173,48],'#36213a')
  p.h(149,48,24,ink)
  p.line(164,43,173,47,'#e88444')
}

function post(p:Brush,x:number,y:number) {
  p.fill(x-1,123,16,y-121,'#1c0e20')
  p.fill(x+1,125,12,y-124,p.across(x,13,'#361829','#85403b','#301630','#ac4934'))
  p.v(x+2,144,y-145,'#f1854785')
  p.v(x+12,129,y-129,'#d16d3e')
  p.v(x+10,137,y-151,'#482036')
  for (const d of [126,133,y-14,y-9]) {
    p.box(x-2,d,19,5,'#331527')
    p.h(x-2,d,18,'#b7643d')
    p.h(x-2,d+1,18,'#7e3a34')
    p.h(x+14,d+1,3,'#eda34d')
  }
  const sign=x<230?1:-1
  p.line(x+6,156,x+6+sign*31,126,coal,5)
  p.line(x+6,156,x+6+sign*31,126,'#834032',3)
  p.line(x+7,157,x+7+sign*31,127,'#e47a38')
}

function roomWindow(p:Brush,x:number,w:number,age:number,near=false) {
  const y=145,h=68
  const drawn=near && age>1
  p.fill(x-5,y-5,w+12,h+10,'#261223a6')
  p.box(x-3,y-3,w+6,h+6,'#9c4935')
  p.h(x-2,y-3,w+4,'#cb7146')
  p.box(x,y,w,h,'#3b192c')
  p.fill(x+2,y+2,w-4,h-4,drawn?p.down(y,h,'#422451','#893449','#691e30'):p.down(y,h,'#752337','#ff8630','#ffba4f','#942b2c'))
  p.fill(x+3,y+3,w-6,14,p.down(y+2,15,'#432136c7','#44152604'))
  if (!drawn) {
    const a=x+(near?w*.5:w*.32)
    p.fill(a-3,y+42,5,24,'#822c2c')
    p.oval(a,y+59,8,5,'#782431')
    p.poly([a-12,y+43,a-7,y+28,a+7,y+28,a+12,y+43],p.down(y+27,17,'#ffc255','#fff49b'))
    p.oval(a,y+43,11,2,'#ffed86')
    p.light(a,y+40,26,21,'#ff972e',.72)
  }
  if(!near) {
    p.fill(x+42,190,34,18,'#762236')
    p.oval(x+58,185,6,12,'#70303b')
    p.v(x+59,165,25,'#892941')
    p.line(x+49,168,x+59,181,'#92323e',2)
    p.line(x+65,164,x+58,175,'#7a2534',2)
    p.oval(x+48,167,3,2,'#993133')
    p.oval(x+66,165,3,2,'#7e2635')
  }
  const r=pitch(452+x)
  const strip=drawn?Math.ceil(w/2):near?13:19
  for(let i=0;i<strip;i++) {
    const d=Math.round(i*1.5)
    const c=['#6e1e2e','#b8422d','#cf5029','#7d2336','#712334'][d%5]
    const c1=['#98293a','#ba3534','#98243b','#641f33','#531c39'][d%5]
    p.v(x+2+i,y+3,h-5,(drawn || age===1)?c1:c)
    p.v(x+w-3-i,y+3,h-5,(drawn || age===1)?c:c1)
    if(!drawn && r()>.5) p.v(x+3+i,153+r()*11,1+r()*28,'#ff923452')
  }
  p.fill(x+w*.5-2,y,4,h,'#461429')
  p.h(x+1,y+17,w-2,'#8b272a')
  p.h(x+1,y+18,w-2,'#43152a')
  p.v(x+w*.5+2,y+2,h-4,'#ffc74d')
  p.h(x,y+1,w,'#482134')
  p.h(x+1,y+h-2,w-2,'#ffa737')
  p.box(x-5,y+h+2,w+10,5,'#70332e')
  p.h(x-4,y+h+2,w+9,'#ec8652')
  if(age===3) {
    for(let j=0;j<4;j++) p.h(x+2,y+5+j*3,w-4,'#994335')
  }
  p.light(x+w*.5,y+34,w*.72,55,drawn?'#f84b4d':'#ff8b16',drawn?.18:.47)
}

function frontDoor(p:Brush,age:number) {
  p.box(241,126,78,127,'#281121')
  p.box(243,127,74,126,'#8d382f')
  p.h(244,127,72,'#c46938')
  p.v(244,128,124,'#d77541')
  p.v(315,128,124,'#ac4532')
  p.fill(248,130,64,124,'#160e24')
  const panel=age<2?['#473b4a','#465762','#344254','#182039']:['#4d1f39','#ab292e','#68253a','#2b1627']
  p.fill(251,132,58,118,p.down(132,118,...panel))
  p.v(309,131,122,'#ffa43f')
  p.v(310,133,119,'#fb5b1f')
  p.h(252,251,55,'#ffe684')
  p.h(252,250,55,'#fc7234')
  p.light(278,251,51,17,'#ff7924',.63)
  for(const [y,h] of [[138,47],[195,48]]) {
    p.box(257,y,45,h,p.down(y,h,...panel))
    p.h(257,y+h-1,45,'#a47e63')
    p.v(300,y,h-3,'#b38656')
    p.v(258,y+1,h-1,'#3d2238')
    p.h(259,y+1,40,'#1f1b32')
    p.box(261,y+4,37,h-8,p.down(y+4,h-8,...panel),panel[0])
    p.h(261,y+4,37,'#afa978')
    p.h(261,y+h-5,37,'#452039')
  }
  p.bevel(265,146,29,21,ink,6)
  p.bevel(266,147,27,19,p.down(147,19,'#ffce67','#c1743d','#73323a'),6)
  p.bevel(268,149,23,15,'#60252c',5)
  p.stamp(272,151,['hhh.hhh','..h...h','hhh..h.','h....h.','hhh..h.'],{h:'#ffd681'},2)
  p.oval(280,175,2,2,'#7b4339'); p.dot(280,174,'#faf1a9')
  p.box(296,184,10,23,p.across(296,10,'#6b2531','#e4853c','#aa5638'))
  p.oval(302,192,6,6,'#462034')
  p.oval(302,191,5,5,p.down(186,10,'#ffd567','#943e38','#563040'))
  p.h(302,188,4,'#ffe4a9')
  p.oval(301,201,2,2,'#541b36')
  p.v(301,199,4,coal)
  p.poly([250,254,309,254,314,263,244,262],'#452335')
  for(let j=0;j<4;j++) p.h(251-j,255+j*2,56+2*j,'#ab5936')
}

function sconce(p:Brush,x:number,y:number) {
  p.box(x-4,y-10,9,32,'#401326')
  p.box(x-7,y,15,21,'#952d24')
  p.fill(x-5,y+2,11,16,p.down(y+2,16,'#ffb63a','#fff3a1','#ff8b25'))
  p.poly([x-10,y+2,x,y-8,x+11,y+2],ink)
  p.line(x,y-8,x+10,y+1,'#da5b34')
  p.h(x-8,y+2,17,'#ffd558')
  p.h(x-7,y+19,15,'#471529')
  p.h(x-8,y+21,17,'#c04526')
  p.oval(x,y+11,4,6,'#fffac8')
  p.light(x,y+9,48,56,'#ff7223',.74)
}

function* porch(p:Brush,age:number) {
  sconce(p,229,146)
  sconce(p,331,146)
  const r=pitch(902)
  p.fill(43,252,411,14,ink)
  p.fill(43,255,411,8,p.down(255,8,'#d0653a','#69302e','#592437'))
  p.h(43,252,411,'#ff9d4b')
  p.h(44,253,409,'#ae4830')
  for(let x=56;x<450;x+=19) p.line(x,253,x-3,255,'#623444')
  for(let k=0;k<246;k++) {
    const x=45+r()*396,y=257+r()*6
    p.h(x,y,1+r()*11,r()>.4?'#1f102445':'#ef85514e')
  }
  p.box(222,262,119,5,'#853c37')
  p.h(224,262,115,'#ff993d');p.h(223,263,117,'#af5433')
  p.h(220,268,120,'#732641')
  p.light(273,269,88,13,'#ff842a',.71)
  // Window unit. A single metal grid and a sag in its lower corner.
  p.box(98,220,61,29,'#5b3949')
  p.bevel(99,221,59,26,p.down(221,26,'#f2ad6c','#a0635a','#633847'))
  p.box(102,224,38,20,'#302438')
  for(let i=0;i<5;i++) {
    p.h(103,226+i*4,36,'#ad745e')
    p.h(103,227+i*4,36,'#74434d')
  }
  for(const x of [106,113,120,128,135]) p.v(x,225,18,'#965c55')
  for(const y of [229,240]) {
    p.oval(149,y,4,4,'#39162b')
    p.oval(149,y-1,3,3,'#da8a63')
    p.dot(149,y-2,'#ffe49b')
  }
  p.h(99,221,58,'#ffce72')
  // The short, webbed folding chair had been there for years.
  const blue=age===2?'#db6949':'#2f8395'
  p.line(160,203,192,203,ink,4)
  p.line(160,203,192,203,'#fbc679',2)
  p.line(160,205,164,232,ink,3)
  p.line(160,205,164,232,'#db8d55')
  p.line(192,205,196,232,ink,3)
  p.line(192,205,196,232,'#fdd688')
  for(let i=0;i<7;i++) {
    p.line(163+i*4,205,167+i*4,229,i%2?blue:'#e5af6b',3)
  }
  for(let j=0;j<4;j++) {
    p.h(164+j,208+j*6,29,blue)
    p.h(164+j,209+j*6,29,'#f1bc7a')
  }
  for(const x of [164,195]) {
    p.line(x,228,x+9,253,'#29172d',3)
    p.line(x+1,228,x+10,252,'#e48862')
    p.line(x+9,228,x-3,253,ink,3)
    p.line(x+10,229,x-2,252,'#e49b6a')
    p.box(x-5,222,11,4,'#b45e42')
    p.h(x-4,222,9,'#ffc870')
    p.dot(x+4,240,'#ffda87')
  }
  p.box(164,229,41,5,blue)
  p.h(166,229,39,'#ffda89')
  for(let x=169;x<205;x+=6) p.fill(x,230,3,4,'#b57554')
  p.oval(185,254,24,2,'#35152f8c')
  yield
  // A ceramic planter and still-wet boots next to the door.
  for (const [x,y] of [[386,254],[231,254]]) {
    p.poly([x-10,y-17,x-8,y,x+7,y,x+11,y-17],ink)
    p.poly([x-9,y-16,x-6,y-1,x+6,y-1,x+10,y-16],p.across(x-9,18,'#692b31','#d15436','#7e2c2a'))
    p.box(x-11,y-19,23,5,'#853433')
    p.h(x-10,y-19,20,'#ef7a43')
    p.h(x-6,y-8,12,'#ff9954')
    lupine(p,x,y-18,x===386?31+age*2:17,21,x)
  }
  for(let i=0;i<2;i++) {
    const x=322+11*i,y=249+i*2
    p.fill(x,y-12,8,13,'#301528')
    p.bevel(x,y-4,13,6,'#241426',2)
    p.h(x,y-11,8,'#aa553e')
    p.v(x+1,y-8,6,'#603443')
    p.h(x+8,y-2,4,'#b15d44')
  }
  post(p,55,257);post(p,435,258)
  yield
  for(let j=0;j<12;j++) {
    const x=11+r()*600
    if(x>200 && x<346) continue
    if(x>92 && x<202) continue
    const y=262+r()*5
    rushes(p,x,y,11+r()*11,25,504+j)
    if(r()>.36) lupine(p,x+2,y,13+r()*10,17,737+j)
  }
}

// Repaired bent-tube letters keep uneven widths. Every stroke is legible
// against the unlit sign with bloom or animation disabled.
const tubing=[
  [[0,21,0,0,7,11,14,0,14,21]],
  [[4,0,10,0,14,4,14,17,10,21,4,21,0,17,0,4,4,0]],
  [[0,0,14,0],[7,0,7,21]],
  [[14,0,0,0,0,21,14,21],[1,10,11,10]],
  [[0,0,0,21,14,21]],
]
function sign(p:Brush,age:number) {
  p.box(515,88,16,173,'#26152b')
  p.fill(516,92,14,164,p.across(516,14,'#982e37','#58233a','#1f1632','#2a162e'))
  p.v(516,88,169,'#d27354');p.v(529,88,162,'#691d33')
  p.fill(512,231,22,34,ink)
  p.fill(514,233,18,30,p.across(514,18,'#57203c','#70303d','#2c182e'))
  p.h(514,234,18,'#cf7640')
  p.h(514,241,18,'#a44637')
  for(const x of [511,532]) p.fill(x,261,3,4,'#ae645e')
  // Red and teal porcelain with a tilted enamel top and a five-petal crest.
  p.poly([440,101,604,91,589,154,454,150],coal)
  p.poly([442,103,602,93,587,151,456,148],p.down(94,57,'#e3412b','#982236','#44172e'))
  p.path([445,104,599,95,585,149,457,146,445,104],'#ff9052',2)
  p.path([447,106,596,97,584,147,459,144,447,106],'#ffdd72')
  p.poly([449,108,594,99,582,145,460,143],p.down(100,45,'#2a1632','#4e1926','#2c1526'))
  p.h(458,146,126,'#ec8248')
  p.path([454,111,456,117,459,122],'#b43633',2)
  p.path([578,103,588,103,584,115],'#944644',2)
  p.h(469,139,101,'#be3f3a')
  for(let i=0;i<tubing.length;i++) {
    const x=464+i*24
    const y=114-round(i*1.1)
    for(const seq of tubing[i]) {
      const pts=seq.map((v,k)=>v+(k%2?y:x))
      p.path(pts.map(k=>k-1),'#230f26',6)
      p.path(pts,'#ff3628',4)
      p.path(pts.map(k=>k+1),age===2&&i===4?'#af4a38':'#ffea9f',2)
    }
  }
  const star=[490,96,494,76,481,66,502,66,508,45,517,62,541,60,530,77,542,91,516,88,507,98]
  p.poly(star,'#2a1d36')
  p.path([...star,490,96],'#291332',4)
  p.path([...star,490,96],'#4aa289',2)
  p.path([...star,490,96],'#acfae4')
  p.c.save()
  p.c.translate(511,74)
  p.c.scale(2,2)
  p.cinquefoil(0,0,'#fff49a','#ffa43c','#c94824')
  p.c.restore()
  // Turn-in arrow seated below the name.
  p.poly([429,170,463,149,463,157,566,157,563,185,463,185,463,193],coal)
  p.poly([432,170,461,153,461,159,564,159,561,183,461,183,461,189],p.down(158,28,'#145565','#123444','#151e34'))
  p.path([435,170,459,155,459,161,561,161,559,181,459,181,459,187,435,170],'#5ef2cd')
  p.h(443,170,31,'#89e6cf')
  p.path([453,164,443,170,453,177],'#b0ffdf',2)
  p.stamp(478,164,[
    'h...h .hh. .hhh .hh. h...h .hhh h...h',
    'h...h h..h h... h..h hh..h h... h...h',
    'h...h h..h h... h..h hh..h h... .h.h.',
    '.h.h. hhhh h... hhhh h.h.h h... ..h..',
    '.h.h. h..h h... h..h h..hh h... ..h..',
    '..h.. h..h h... h..h h..hh h... ..h..',
    '..h.. h..h .hhh h..h h...h .hhh ..h..'
  ],{h:'#ffdb89'},2)
  for(const [x,y] of [[454,103],[458,111],[483,144],[523,145],[560,146],[583,139],[594,102]]) p.dot(x,y,'#ffec8a')
}

function detail(p:Brush,s:Room) {
  const night=s.night, brightness=s.glow
  const t=s.reduced?0:s.t
  p.light(506,122,101,52,'#ed3422',brightness*(.38+.17*night))
  p.light(500,79,45,44,'#64dbb4',brightness*(.25+.13*night))
  p.light(492,174,77,25,'#35bdae',brightness*(.23+.14*night))
  p.light(287,270,61,19,'#f99524',brightness*.51)
  p.light(499,259,64,21,'#ef3f30',brightness*.19)
  p.light(150,184,65,53,'#ffa331',brightness*(.27+.03*Math.sin(t*1.8)))
  for(const x of [229,331]) {
    p.light(x,154,39,53,'#ff8625',brightness*(.42+.23*night))
    p.light(x,171,15,26,'#ffcd4e',brightness*.31)
    const u=t*.6+x
    const moth=ease(Math.sin(u*.47)*1.3)
    p.c.globalAlpha=.79*moth
    const a=x+14*Math.sin(u*1.31), b=145+18*Math.cos(u*1.91)
    p.h(a,b,2,'#ffe991')
    p.dot(a-1,b+Math.sin(u*15),'#fd975d')
    p.c.globalAlpha=1
  }
  // The first panes of the roof take the last light as the wind drops.
  const r=pitch(211)
  if(night<.89) for(let j=0;j<10;j++) {
    const x=314+r()*98
    const intensity=(.5+.5*Math.sin(t*.3+r()*21))**3
    p.c.globalAlpha=(1-night)*intensity
    p.h(x,78+r()*33,1+r()*3,'#ffb142')
    p.c.globalAlpha=1
  }
  for(let j=0;j<6;j++) {
    p.c.globalAlpha=.7*(.5+.5*Math.sin(t*2+j))
    p.dot(400+r()*45,137+r()*70,'#ffbc60')
    p.c.globalAlpha=1
  }
  p.light(306,194,7,8,'#ffb654',(.3+.2*Math.sin(t))*brightness)
}

const layers=scenery(function* (age) {
  const back=yield* grounds(age)
  yield
  const lamps=yield* trim(age)
  yield
  const signImage=motelSign(age,q=>sign(q,age))
  yield
  const nocturne=nights(age,q=>{
    q.c.drawImage(back,0,0)
    q.c.drawImage(lamps,0,0)
    q.c.globalCompositeOperation='source-atop'
    q.fill(0,0,640,302,q.down(0,287,'#1d164d9a','#1d164d8e','#2f104b00','#190e4278'))
    q.c.globalCompositeOperation='source-over'
  })
  return {back,lamps,signImage,nocturne}
})
export const prepareLodge=layers.prepare

export function lodge(ctx:Ctx,s:Room) {
  const p=new Brush(ctx)
  const {back,lamps,signImage,nocturne}=layers.get(s.age)
  if(s.night<1) {
    ctx.drawImage(back,0,0)
    ctx.drawImage(lamps,0,0)
  }
  if(s.night>0) {
    ctx.globalAlpha=s.night
    ctx.drawImage(nocturne,0,0)
    ctx.globalAlpha=1
  }
  ctx.drawImage(signImage,412,27)
  detail(p,s)
}
