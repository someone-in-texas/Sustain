import type { Ctx, Room } from '../types'
import { drawSky, drawSpiral } from '../valley'
import { Brush, plate, clamp, pitch, round, ease, ink, coal, tau } from './pixels'

const chamber=plate(640,360)
const instrument=plate(640,360)
const charts=plate(640,360)
const barrel=plate(296,296,335,-7)
const glass=plate(266,266,350,8)
const brass=['#391634','#6b3337','#a25536','#e1883c','#ffbc51','#ffed96','#d58a36','#994127','#672c36']
const cold=['#0e0c21','#18132a','#242043','#323064','#40538c','#7792c3','#becced','#768ab0','#38385b']
const rust=['#291127','#47203b','#712941','#92373b','#be4136','#f34e31','#ff9e60','#9b2b35','#50203b']

function rivet(p:Brush,x:number,y:number,hot=false) {
  p.oval(x,y,2,2,coal)
  p.oval(x,y-1,1,1,hot?'#b84b40':'#4f4881')
  p.dot(x,y-2,hot?'#ffae65':'#92b9e8')
}

/** The open dome, looking out above the town. Keep daylight out of dark-adapted eyes. */
function roof(p:Brush) {
  const r=pitch(88031)
  p.poly([0,0,251,0,206,85,190,153,187,193,0,193],p.across(0,251,'#100b1d','#271932','#32234a','#151331'))
  p.poly([533,0,640,0,640,195,607,195,592,103],p.across(533,107,'#0c112b','#252349','#180e25'))
  const left=(y:number)=>round(180+71*((196-y)/196)**1.65)
  const right=(y:number)=>round(611-78*((196-y)/196)**1.54)
  for(let side=0;side<2;side++) {
    const edge=side?right:left
    const sign=side?-1:1
    for(let j=0;j<192;j++) {
      const x=edge(j)
      const shade=p.across(x-22*sign,26*sign,'#1e1235','#231a40','#424886','#151632','#9698b9')
      p.h(x-23*sign,j,28*sign,shade)
      p.h(x-18*sign,j,2*sign,'#120e20')
      p.h(x-5*sign,j,3*sign,'#1c122a')
      p.h(x-2*sign,j,1*sign,'#616497')
      p.h(x+3*sign,j,1*sign,'#8baee0')
      if (j%22===11) rivet(p,x-10*sign,j)
      if (j%42===36) {
        p.h(x-23*sign,j,25*sign,coal)
        p.h(x-23*sign,j+1,21*sign,'#674677')
        p.v(x-16*sign,j-2,6,'#140d25')
      }
    }
  }
  // Nested curved ribs and the toothed track for the shutter.
  for(const dx of [9,91,149,574]) {
    const sign=dx===574?-1:1
    for(let j=0;j<176;j++) {
      const x=dx+sign*round(((190-j)/190)**2*54)
      p.h(x,j,9*sign,'#110d21')
      p.h(x+2*sign,j,4*sign,'#382841')
      p.dot(x+6*sign,j,'#78404e')
      if(j%19===17) p.dot(x+3*sign,j,'#a07888')
    }
  }
  for(let i=0;i<225;i++) {
    const x=r()*173, y=r()*157
    p.v(x,y,1+r()*8,'#60507922')
    p.h(x,y,1+r()*4,'#160c2c4d')
  }
  for(const y of [32,43,71,125,154]) {
    p.h(0,y,left(y)-23,'#0f0d20')
    p.h(0,y+1,left(y)-26,'#60406a')
  }
  p.fill(0,177,640,78,p.down(177,78,'#291a37','#19162a','#100e22'))
  p.fill(0,172,640,6,'#141127')
  p.h(0,172,640,'#737ab1');p.h(0,174,640,'#494875')
  p.fill(0,183,640,9,'#130c21')
  p.h(0,182,640,'#4a3862')
  p.h(0,187,640,'#643949')
  for(let x=0;x<645;x+=6) p.fill(x,178,3,5,'#130f26')
  for(let x=0;x<640;x+=51) {
    p.v(x,193,60,'#3f2749')
    p.v(x+1,193,60,'#0d0d21')
    p.v(x+2,193,60,'#2d2947')
    rivet(p,x+8,198)
    rivet(p,x+8,243)
  }
  // A black cloth cable loop and the exposed drive shaft on the wall.
  p.path([172,11,191,38,218,33,241,2],ink,2)
  p.path([173,11,191,37,218,32,241,1],'#7a4352')
  for(let j=0;j<3;j++) {
    const dy=j*6
    p.path([98,42+dy,110,42+dy,114,49+dy,126,54+dy,137,54+dy,148,49+dy,156,42+dy,169,43+dy],coal,2)
    p.h(122,54+dy,13,'#8c4152')
    p.h(116,52+dy,6,'#753449')
  }
  for(const x of [103,163]) {
    p.box(x,38,9,24,p.across(x,9,...rust))
    rivet(p,x+4,41,true)
    rivet(p,x+4,58,true)
  }
  p.fill(0,247,640,9,p.down(247,9,'#3c253f','#1a1427','#0c0b1b'))
  p.h(0,247,640,'#703344')
  p.h(0,256,640,'#120f1b')
  p.light(116,141,96,121,'#8d1721',.37)
  p.light(495,179,160,106,'#dd1b17',.6)
  p.light(323,178,123,172,'#3f5ca9',.49)
}

function floor(p:Brush,age:number) {
  const r=pitch(474854)
  p.fill(0,257,640,103,p.down(257,103,'#170e20','#321d34','#32172c','#160f21'))
  // Long narrow boards converging towards a common vanishing point.
  let x=0
  while(x<640) {
    const w=13+r()*12
    const dx=(x-315)*.25
    p.poly([x,257,x+w,257,x+w+dx+w*.25,360,x+dx,360],
      p.down(257,103,'#271725','#563046','#381c31','#251329'))
    p.line(x,257,x+dx,360,coal)
    p.line(x+1,257,x+dx+1,360,'#8c4f4a')
    for(let i=0;i<65;i++) {
      const u=r(), a=x+w*r()*(1+u*.25)+dx*u, b=258+u*102
      const n=1+r()*10
      p.line(a,b,a+n*.01*dx,b+n,r()>.4?'#1b0b252f':'#b7634235')
    }
    if (r()>.44) {
      const d=r()
      p.h(x+dx*d,258+102*d,w*(1+d*.25),ink)
      p.h(x+dx*d+1,259+102*d,w*(1+d*.25)-1,'#9d4e48')
    }
    x+=w
  }
  // Circular ground track, exposed in front where the dome turns.
  for(let u=0;u<640;u++) {
    const y=round(323-((u-323)/336)**2*58)
    p.v(u,y,10,'#0e0b1e')
    p.v(u,y+1,6,'#6e475a')
    p.v(u,y+4,2,'#28223c')
    p.dot(u,y+2,'#be7574')
    p.dot(u,y+6,'#683448')
    if(u%47===19) rivet(p,u,y+5,true)
  }
  p.light(458,267,151,48,'#dc321b',.66)
  p.light(260,302,81,142,'#4678c9',.27)
  p.light(150,261,128,23,'#100c20',.66,'multiply')
  p.light(517,266,131,20,'#130d1d',.83,'multiply')
  p.fill(0,323,640,37,p.down(323,37,'#130f2600','#110c20c4'))
  // Power cable laid across the track, secured with two strips of cloth tape.
  p.path([445,241,436,259,430,268,409,274,395,289,347,300,302,296,290,289,294,278,337,275],coal,3)
  p.path([445,241,436,259,430,268,409,274,395,289,347,300,302,296,290,289,294,278,337,275],'#7f4142')
  for (const x of [313,326]) {
    p.line(x,292,x-3,302,age<2?'#826b71':'#944339',3)
    p.line(x,292,x-3,302,'#b59074')
  }
}

function hatch(p:Brush) {
  p.light(50,182,79,106,'#be3c22',.23)
  p.bevel(8,78,89,181,'#0d0b1d',23)
  p.bevel(10,80,85,176,p.across(10,85,'#47304a','#704556','#522941','#2b2443'),19)
  p.bevel(15,85,75,172,'#100f25',16)
  p.bevel(17,87,71,168,p.down(87,168,'#522a3a','#381e34','#201330'),15)
  p.bevel(21,92,63,146,'#24102c',14)
  p.bevel(22,93,61,144,p.down(93,146,'#542739','#40203b','#2b1d35'),13)
  p.h(17,254,71,'#ff9745')
  p.h(18,255,68,'#fa6a24')
  p.v(86,101,153,'#b13f21')
  p.poly([18,256,86,256,131,283,14,274],p.down(256,26,'#ff7a2d6b','#ff402900'))
  for(const y of [113,169,224]) {
    p.box(12,y,10,10,'#603447')
    p.h(13,y,9,'#ef8c6b')
    p.v(17,y-1,13,coal)
    p.v(18,y,10,'#cb765a')
  }
  for(const y of [95,117,145,194,225,246]) {
    const d=y===95?7:0
    rivet(p,13+d,y)
    rivet(p,92-d,y,true)
  }
  p.oval(54,131,21,21,coal)
  p.oval(54,131,20,20,p.down(111,40,'#95575f','#502b44','#663344'))
  p.oval(54,131,16,16,'#100b23')
  p.oval(54,131,14,14,p.down(117,28,'#202255','#805078','#eb7156'))
  p.poly([40,132,50,128,58,136,64,128,68,134,64,141,60,144,48,144,44,141],'#2c1631')
  p.h(49,123,4,'#b7adce')
  p.v(52,121,5,'#fff5c8')
  p.dot(58,126,'#f9f9f7')
  for(let k=0;k<8;k++) rivet(p,54+18*Math.sin(k*tau/8),131+18*Math.cos(k*tau/8),true)
  p.box(71,171,10,24,'#72393a')
  p.oval(76,182,5,5,ink)
  p.bevel(54,181,23,5,'#d87846')
  p.h(55,181,21,'#ffc974');p.h(56,185,17,'#721c2f')
  p.light(82,219,21,82,'#e15a23',.39)
  for(let i=0;i<6;i++) {
    p.h(32,211+i*3,42,'#0e1022')
    p.h(32,212+i*3,42,'#774354')
  }
}

function starChart(p:Brush,age:number) {
  const r=pitch(1887+age)
  p.box(108,79,70,84,'#351832')
  p.box(111,82,64,77,'#875454')
  p.h(110,80,66,'#a56d69')
  p.box(115,85,57,69,'#c17f5d')
  p.h(117,88,34,'#43253e')
  p.h(117,90,25,'#77445b')
  p.oval(143,119,24,24,'#693445')
  p.oval(143,119,23,23,'#252345')
  for(let i=0;i<3;i++) {
    for(let j=0;j<48;j++) {
      const u=j*tau/48, d=4+i*7
      p.dot(143+Math.cos(u)*d,119+Math.sin(u)*d,'#644c67')
    }
  }
  for(let i=0;i<205;i++) {
    const u=r()*tau,d=r()*21
    p.dot(143+Math.cos(u)*d,119+Math.sin(u)*d,r()>.83?'#ffda97':'#b48d93')
  }
  p.path([124,110,133,111,137,116,145,116,149,121,141,125,137,116],'#e89a78')
  p.h(117,146,51,'#834349')
  p.h(117,149,25,'#752a42')
  p.h(117,151,43,'#833747')
  p.oval(118,84,1,1,coal)
  p.oval(169,84,1,1,coal)
  p.oval(151,151,1,1,'#6a1f31')
  // A signed torn print, re-pinned in the same hole.
  p.poly([157,137,183,131,188,156,162,162],'#d59876')
  p.poly([160,139,181,134,185,150,164,155],'#1c1737')
  p.oval(172,144,6,4,'#bc736c')
  p.oval(173,143,2,2,'#ffc894')
  p.dot(162,139,'#fa7f2f')
  p.path([168,157,171,154,172,156,178,153],'#6f2e36')
  p.box(196,127,2,48,ink)
  p.fill(194,170,7,6,'#553342')
  p.fill(193,171,8,3,'#c26c43')
  p.v(197,129,40,'#693445')
  p.light(143,112,67,93,'#e53c25',.22)
}

function storage(p:Brush,age:number) {
  p.light(159,264,62,10,'#0d0a1c',.9,'multiply')
  p.box(108,188,77,70,p.across(108,77,'#472645','#352344','#4d2a41'))
  p.h(108,188,77,'#b36563')
  p.h(109,191,76,'#814659')
  p.fill(110,257,9,6,coal)
  p.fill(175,257,9,6,coal)
  for(let i=0;i<4;i++) {
    const y=195+i*15
    p.box(112,y,69,13,p.down(y,13,'#5d3450','#2a1935'))
    p.h(113,y,67,'#794358')
    p.box(138,y+4,18,5,'#261933')
    p.fill(139,y+5,15,2,'#bb7968')
    p.h(139,y+7,16,'#673849')
    p.h(141,y+5,10,'#794459')
  }
  const books=[21,23,18,27,25]
  for(let i=0;i<books.length;i++) {
    const x=116+i*6
    const y=188-books[i]
    p.box(x,y,5,187-y,['#762336','#393761','#833940','#39466b','#392849'][i])
    p.h(x+1,y+4,4,'#db7850')
    p.h(x+1,182,4,'#ae705e')
  }
  p.line(149,164,154,186,ink,5)
  p.line(149,164,154,186,'#825548',4)
  p.h(152,179,4,'#fa954f')
  p.box(165,176,12,11,'#97535a')
  p.oval(177,181,4,4,'#e49672');p.oval(177,181,2,3,'#413152')
  p.fill(165,176,12,10,p.across(165,12,'#d88568','#9c585b','#6b324d'))
  p.oval(171,176,6,2,'#481f35')
  p.h(165,177,10,'#ffbd7a')
  if(age>1) p.cinquefoil(171,182)
  // Step stool for the nights the eyepiece is higher than anyone expected.
  for(const x of [195,222]) {
    p.line(x,225,x-5,262,coal,5)
    p.line(x+2,225,x-3,262,'#a15245',2)
    p.line(x,225,x+7,262,coal,4)
    p.line(x+1,225,x+8,262,'#7b465c')
  }
  p.box(190,221,37,6,'#763847')
  p.h(190,221,37,'#c67c61')
  p.box(194,243,36,4,'#784153')
  p.h(195,243,34,'#d18654')
}

function cameraDesk(p:Brush,age:number) {
  p.light(525,265,109,14,'#13091f',.82,'multiply')
  for(const x of [436,585]) {
    p.fill(x,214,9,52,ink)
    p.v(x+1,219,46,'#ab473e')
    p.fill(x+2,225,6,40,'#5a2441')
    p.v(x+7,225,40,'#28112a')
  }
  p.box(443,227,145,7,'#6b303c')
  p.h(444,227,140,'#9a3e39')
  p.box(431,213,169,9,p.down(213,9,'#cc5737','#54243c'))
  p.box(428,207,175,6,'#812934')
  p.h(430,207,171,'#fc8051')
  p.h(429,210,173,'#351c33')
  p.h(436,214,145,'#321125')
  for(let i=0;i<5;i++) {
    p.h(438+i*29,216+i%2*2,16,'#461935')
    p.dot(444+i*34,218,'#d85d38')
  }
  // A beige CRT with the slightest roll-off towards its corners.
  if(age<2) {
    p.bevel(522,141,70,60,coal,6)
    p.bevel(523,142,68,58,p.across(523,68,'#ff9c6a','#bc7367','#703c53'),5)
    p.h(527,143,58,'#ffb97c')
    p.h(530,146,53,'#985353')
    p.bevel(527,148,59,42,'#633041',6)
    p.bevel(528,149,57,40,'#23172f',5)
    p.bevel(529,150,55,38,p.down(150,38,'#140e2c','#37223c','#161528'),5)
    p.path([531,158,533,153,540,152],'#ae675f')
    p.h(527,193,16,'#6b3542')
    p.h(527,195,16,'#723747')
    p.fill(573,192,9,4,'#52203a')
    p.fill(575,193,6,2,'#a0655c')
    p.fill(569,193,2,2,'#ffc07a')
    p.box(538,201,39,5,'#52213b')
    p.h(539,202,31,'#a14849')
    p.box(533,204,49,3,'#6c3140')
    p.fill(549,231,32,35,'#190f22')
    p.fill(550,231,30,34,p.across(550,30,'#9b4145','#6f354e','#442039'))
    p.h(552,236,25,ink)
    p.v(555,244,11,'#994656')
    p.box(562,249,9,4,'#56223c')
    p.dot(557,251,'#f07448')
    for(let i=0;i<6;i++) p.v(557+i*3,257,5,'#341a30')
  } else {
    p.box(553,181,7,25,'#311c31')
    p.box(538,204,38,3,'#140e1e')
    p.bevel(519,143,76,50,'#0e0d23',3)
    p.h(522,144,70,'#8c525d')
    p.fill(522,147,70,43,'#241935')
    p.dot(591,191,'#bb8d66')
  }
  // Keyboard and tape holding down the broken return key.
  p.poly([531,205,578,205,582,211,526,211],ink)
  p.fill(530,206,49,4,'#77304a')
  for(let i=0;i<13;i++) {
    p.h(532+i*3.5,206,2,'#c96959')
    p.h(531+i*3.5,208,2,i===10?'#ffba74':'#d26e57')
  }
  p.h(546,210,17,'#ba6450')
  // Mechanical pencil, three long exposures and a tube of spare bulbs.
  p.bevel(433,199,21,8,'#6e202f')
  p.h(433,199,19,'#f27335')
  p.v(449,199,7,'#ee4f23')
  p.h(453,201,12,'#da6349')
  p.line(570,221,574,225,'#301422',2)
  p.path([575,221,602,221,606,240,600,254,612,261,624,248],coal,2)
  p.path([575,221,602,221,606,240,600,254,612,261,624,248],'#94344c')
  p.box(618,230,11,15,'#3c233f')
  p.box(622,235,5,7,'#795568')
  p.h(620,234,9,'#22132a')
  p.v(624,241,7,coal)
}

function terminal(p:Brush,s:Room) {
  const r=pitch(5241)
  const t=s.reduced?0:s.t
  for(let y=154;y<=184;y+=3) p.h(532,y,49,'#1e0e25')
  p.h(533,153,47,'#b32938')
  p.h(534,155,21,'#ff6639')
  p.h(535,157,18,'#bd3333')
  p.h(536,184,42,'#9f2534')
  for(let i=0;i<6;i++) {
    p.h(535,159+i*3,4+r()*9,i===0?'#fe7452':'#944451')
    if(i<5) p.h(535+11,159+i*3,3,'#94324c')
  }
  for(let i=0;i<48;i++) {
    const x=550+r()*29,y=157+r()*23
    p.dot(x,y,i%4===0?'#f87852':'#892d47')
  }
  const x=round(553+21*s.wheel)
  p.v(x,157,23,'#c9454180')
  p.h(551,168,27,'#bc2e4899')
  p.path([553,174,559,170,567,171,572,171,577,163],'#ce4b47')
  if((t%1.7)<1.3) p.h(535,180,5,'#ff814f')
  if(s.focus>.74) {
    p.oval(x,168,4,2,'#ff562c')
    p.h(x-1,168,3,'#fff2a6')
  }
  p.dot(576,182,'#ffb454')
  p.light(559,166,54,46,'#b62331',.51*s.glow)
}

function redLamp(p:Brush) {
  p.oval(464,204,18,5,'#321025')
  p.oval(464,203,16,4,p.across(448,32,'#602034','#ae2c2b','#ec481e','#521123'))
  p.h(454,200,20,'#ff9f55')
  p.oval(462,200,4,3,'#d63f26')
  p.box(459,177,6,22,'#822238')
  p.v(464,178,20,'#ec4625')
  p.path([460,182,430,142,462,119],coal,7)
  p.path([461,183,431,142,462,119],'#9e2829',3)
  p.path([464,180,434,142,463,120],'#ff6432',1)
  p.path([448,179,417,144,448,107,469,112],'#150c23',2)
  p.path([446,205,444,167,418,143,446,111,468,117],'#c33837')
  for(const [x,y] of [[462,183],[432,144],[464,120]]) {
    p.oval(x,y,7,7,ink)
    p.oval(x,y,6,6,'#a92c27')
    p.oval(x,y,4,4,'#431127')
    p.oval(x,y,2,2,'#de532d')
    p.dot(x-1,y-1,'#ffae4e')
  }
  // Thick red glass preserves night vision.
  p.poly([457,127,459,116,467,110,477,110,489,115,496,122,507,142,465,154],coal)
  p.poly([458,127,460,117,468,112,477,112,489,118,496,126,505,140,466,152],
    p.across(458,48,'#5c1630','#a4202b','#ee3821','#a31a24','#551331'))
  p.path([459,125,462,117,469,113,478,114,484,117],'#ff7b3d')
  p.h(466,117,9,'#ffa960')
  p.path([465,132,493,123,495,125],'#6e1827',2)
  p.line(467,134,494,126,'#ff6e37')
  p.line(464,150,505,138,'#f44f1b',3)
  p.line(465,153,505,141,'#ff9c39',2)
  p.line(468,154,504,144,'#d7341e',2)
  p.oval(486,149,9,5,'#ff7425')
  p.oval(487,149,6,4,'#ffc05a')
  p.oval(487,149,3,3,'#ffdf7c')
}

function fieldNotes(p:Brush,s:Room) {
  // Her finger catches the fold .28 s into the reach. Paper noise and
  // the leading edge of the page start together.
  const age=s.page??10
  const unfold=ease((age-.28)/.55)*ease((4.45-age)/.65)
  p.poly([477,203,511,190,531,205,514,211,484,209],'#47182a')
  p.poly([477,199,511,189,531,202,514,208,484,206],'#d37d59')
  p.poly([482,200,497,194,511,193,525,201,511,208,489,205],'#ffba72')
  p.h(494,196,18,'#aa362e')
  p.h(493,198,7,'#a04133');p.h(494,200,9,'#a34230')
  p.poly([503,194,515,195,521,200,512,206,503,201],'#5a2241')
  p.path([507,199,516,196,513,202,509,202],'#ff8c51')
  p.line(517,193,532,202,'#651630',2)
  p.line(517,193,532,202,'#ffd957')
  if (unfold<=0) return
  const flutter=s.reduced?0:s.wind*Math.sin(age*5.2)*unfold
  const y=round(198-33*unfold+flutter)
  p.poly([482,199,511,189,516,y-6,485,y-3],'#fba962')
  p.poly([486,199,500,195,500,y-5,486,y-3],'#ffce76')
  if(unfold<.4) return
  p.h(488,y+1,20,'#c84230')
  p.stamp(488,y+3,['h...h.hhh..hh.','hh.hh...h...h.','h.h.h.hhh...h.','h...h...h...h.','h...h.hhh..hhh'],{h:'#762539'})
  p.h(488,y+10,17,'#9f2c27')
  if(unfold<.82) return
  p.h(488,y+13,11,'#bf492d')
  p.h(488,y+15,16,'#9b2d27')
  p.h(488,y+17,13,'#b74431')
  p.h(488,y+19,7,'#8a302c')
}

/** Build a cylindrical telescope from ruled strips instead of rotating a texture.
 * The highlights stay registered even at a single logical pixel. */
function tube(p:Brush,x:number,y:number,theta:number) {
  const c=Math.cos(theta), s=Math.sin(theta)
  const a=(u:number,v:number)=>x+c*u-s*v
  const b=(u:number,v:number)=>y+s*u+c*v
  const line=(u:number,v:number,uu:number,vv:number,tint:string,n=1)=>p.line(a(u,v),b(u,v),a(uu,vv),b(uu,vv),tint,n)
  const shell=(u:number,v:number,l:number,r:number,colors:string[])=>{
    const pts=(v0:number,v1:number)=>[a(u,v+v0),b(u,v+v0),a(u+l,v+v0),b(u+l,v+v0),a(u+l,v+v1),b(u+l,v+v1),a(u,v+v1),b(u,v+v1)]
    p.poly(pts(-r,r),coal)
    for(let j=0;j<8;j++) {
      const z=round(2*r*j/8)-r
      const z2=round(2*r*(j+1)/8)-r
      if(z2>z) p.poly(pts(z,z2),colors[[5,4,7,3,2,2,1,0][j]])
    }
    line(u,-r,u+l,-r,coal)
    line(u,r,u+l,r,coal)
    line(u,-r,u,r,ink)
    line(u+l,-r,u+l,r,coal)
    if(r>4) line(u+1,-r+1,u+l-1,-r+1,colors[6])
  }
  const bands=(u:number,v:number,r:number,metal=brass)=>{
    shell(u,v,6,r+2,metal)
    line(u+1,-r+v,u+1,v-r*.31,metal[5])
    line(u+4,v,u+4,v+r,metal[3])
    rivet(p,a(u+3,v-r*.45),b(u+3,v-r*.45),metal===brass)
  }
  shell(64,-22,6,11,cold)
  shell(96,-22,5,11,cold)
  shell(49,-30,62,5,cold)
  bands(56,-30,5)
  bands(101,-30,5)
  shell(45,-30,7,3,brass)
  shell(0,0,13,4,cold)
  shell(2,0,3,6,brass)
  shell(12,0,21,7,brass)
  shell(28,0,15,12,cold)
  shell(38,0,108,17,cold)
  line(39,-14,144,-14,'#8099d6')
  line(39,-10,146,-10,'#6072aa')
  line(40,-9,145,-9,'#adb4d3')
  line(99,-8,147,-8,'#939fcc')
  line(40,10,145,10,'#33234a')
  line(46,13,141,13,'#532442')
  shell(142,0,30,21,cold)
  line(166,-15,166,16,'#4c5582')
  line(168,-15,168,16,'#161422')
  bands(25,0,9)
  bands(35,0,16)
  bands(60,0,17)
  bands(97,0,17)
  bands(139,0,20)
  bands(170,0,23)
  line(177,-21,177,19,'#819ad7')
  line(179,-16,179,17,'#5565a3')
  line(180,-10,180,10,'#242955')
  line(179,-12,179,-7,'#d2f4fd')
  const r=pitch(1987)
  for(let k=0;k<50;k++) {
    const x=42+r()*95,y=-12+r()*20
    if((x>56&&x<67)||(x>95&&x<104)) continue
    line(x,y,x+1+r()*3,y,r()<.5?'#ded4da48':'#0c0c284f')
  }
  // Fine finder wire and its two locking screws.
  line(11,6,11,12,'#c4763d',2)
  line(8,12,14,12,'#ea9945',2)
  line(48,15,46,27,coal,2)
  line(46,27,38,30,coal,2)
}

function telescope(p:Brush,s:Room) {
  p.light(366,272,88,13,'#100b1d',1,'multiply')
  p.oval(368,268,54,10,coal)
  p.oval(368,266,52,9,'#432543')
  p.oval(368,263,50,7,p.down(256,15,'#923b40','#2e1a35'))
  p.oval(368,261,40,6,'#15142b')
  p.fill(338,245,57,17,p.across(338,57,...cold))
  p.oval(366,245,28,6,ink)
  p.oval(366,244,26,5,'#705773')
  p.fill(345,166,43,80,p.across(345,43,'#13152b','#1b204c','#3b477f','#566496','#262039','#692738'))
  p.v(347,182,62,'#506caa')
  p.v(382,188,47,'#883f4d')
  for (const y of [171,230,238]) {
    p.box(341,y,51,7,p.across(341,51,...brass))
    p.h(341,y,51,'#f3b16a')
    p.h(342,y+6,49,'#624053')
    rivet(p,350,y+3,true); rivet(p,384,y+3,true)
  }
  p.box(355,192,22,19,'#a5644c')
  p.h(358,195,16,'#f2b174');p.h(358,198,8,'#532737')
  p.h(358,201,13,'#712632');p.h(359,204,10,'#572239')
  for(const x of [333,354,385,405]) rivet(p,x,267,true)
  p.line(364,169,369,125,ink,25)
  p.line(364,169,369,125,'#514571',17)
  p.line(365,166,374,127,'#818eb2',3)
  p.line(393,152,422,177,ink,7)
  p.line(394,152,422,177,'#8d4650',3)
  p.oval(416,175,12,12,coal)
  p.oval(415,173,11,10,p.down(165,18,'#be6858','#47203d','#151528'))
  p.oval(410,169,3,2,'#ff9c5d')
  // Slow-motion drive cable reaches the tangent wheel at the operator's hand.
  p.path([358,144,331,172,316,195],coal,6)
  p.path([358,144,331,172,316,195],'#995937',3)
  p.path([356,143,330,170,314,194],'#f9ab55')
  p.path([332,170,347,189,321,196,315,198],ink,5)
  p.path([332,170,347,189,321,196,315,198],'#585185',3)
  p.path([329,160,323,172,316,175,301,182,302,206,319,222,342,217,361,217],coal,2)
  p.path([330,159,324,171,316,174,300,181,301,206,319,222,342,216,361,216],'#ba6249')
  p.box(332,150,31,21,p.across(332,31,...cold))
  p.oval(366,134,34,34,coal)
  p.oval(366,134,32,32,p.down(102,64,...brass))
  p.oval(366,134,28,28,'#412438')
  p.oval(366,134,25,25,'#1d1937')
  p.oval(366,134,21,21,'#352341')
  p.oval(366,134,14,14,'#211935')
  for(let j=0;j<15;j++) {
    const angle=j*tau/15
    const u=Math.cos(angle),v=Math.sin(angle)
    p.line(366+u*17,134+v*17,366+u*24,134+v*24,'#955341',2)
    p.line(366+u*19,134+v*19,366+u*22,134+v*22,'#f6984e')
  }
  for(let i=0;i<7;i++) {
    p.h(349+i*5,175-i%2,2,'#935958')
    p.h(351+i*4,179+i%2,2,'#aa6655')
  }
  for(let j=0;j<42;j++) {
    const u=j*tau/42
    const x=366+Math.cos(u)*30, y=134+Math.sin(u)*30
    p.h(x,y,2,j%3===0?'#ffce87':'#46223b')
  }
  tube(p,292,161,-.64)
  p.oval(364,123,16,16,ink)
  p.oval(364,123,15,15,p.down(108,30,...cold))
  p.oval(364,123,12,12,p.across(352,24,...brass))
  p.oval(364,123,9,9,'#461d32')
  p.oval(364,123,5,5,p.down(118,10,'#ffac57','#823833'))
  p.dot(364,121,'#fff1b2')
  rivet(p,348,133,true)
  rivet(p,379,113,true)
  p.box(369,166,12,18,p.across(369,12,...brass))
  p.v(372,168,14,'#ffbc51')
  p.h(369,170,12,'#672b3b')
  p.h(369,173,12,'#803c42')
  rivet(p,375,178,true)
  p.path([375,185,376,210,366,221,357,214,358,204],ink,2)
  p.path([377,185,378,210,367,221,359,214,360,204],'#c85032')
  p.fill(333,251,10,3,'#bb8c69')
  p.h(337,252,7,'#56293c')
  p.path([327,180,348,165,353,172],ink,2)
  p.v(361,212,6,'#e27556')
  p.box(358,212,6,4,'#69354a')
  if (s.age===0 || s.age===2) {
    p.box(258,255,50,21,'#5a2938')
    p.fill(258,255,50,5,'#925248')
    p.h(259,255,49,'#de7850')
    p.h(261,264,41,'#341731')
    p.box(278,263,12,3,'#130e22')
    p.h(278,266,11,'#aa4c43')
    p.v(263,261,15,'#b15339')
    p.v(303,261,15,'#ac4b38')
    p.h(268,273,15,'#793c37')
    p.fill(258,261,4,17,'#37142a')
    p.fill(304,261,4,17,'#37142a')
  }
}

function brassWheel(p:Brush,s:Room) {
  const x=316,y=195,t=tau*s.wheel
  p.light(x,y,36,37,'#ffc63c',(.18+s.focus*.27)*s.glow)
  p.oval(x+1,y+1,16,16,ink)
  p.oval(x,y,16,16,p.down(y-16,32,'#fff1b8','#c47a36','#89402d','#5a192d'))
  p.oval(x,y,14,14,p.down(y-14,28,...brass))
  p.oval(x,y,11,11,'#271431')
  p.oval(x,y,10,10,'#3a2141')
  for(let i=0;i<6;i++) {
    const a=t+i*tau/6
    const px=x+Math.sin(a)*11,py=y-Math.cos(a)*11
    p.line(x-1,y-1,px-1,py-1,'#973d2b',3)
    p.line(x,y,px,py,'#f59939',2)
    p.line(x,y-1,px,py-1,'#ffde70')
  }
  for(let j=0;j<26;j++) {
    const a=t+j*tau/26
    p.dot(x+Math.sin(a)*14,y-Math.cos(a)*14,j%3?'#914931':'#ffe084')
  }
  p.oval(x,y,5,5,'#622433')
  p.oval(x,y,4,4,p.across(x-4,8,'#c45432','#ffe37e','#8e3522'))
  p.oval(x,y,2,2,'#65303c')
  p.h(x-4,y-12,5,'#fff7bf')
  const px=x+Math.sin(t)*10,py=y-Math.cos(t)*10
  p.oval(px,py,4,4,'#3b1424')
  p.oval(px,py,3,3,'#c7552f')
  p.oval(px,py-1,2,2,'#ffce72')
  p.dot(px,py-2,'#fff1a2')
}

/** The optical afterimage outlasts the movement of the brass. Taking
 * the square root extends the existing short release without a timer. */
function exposure(s:Room) {
  return Math.sqrt(clamp(s.sustain))*(s.reduced?.64:1)
}

function reflectedSky(p:Brush,s:Room,k:number) {
  if(k<.01)return
  const t=s.reduced?0:s.t
  const phase=.78+.22*Math.cos(t*1.08)
  const gleam=k*s.glow
  // Cool grazing light on the long blue edge of the tube. The little
  // rings are metal and catch a warmer reflection at the same angle.
  p.light(421,49,39,29,'#90c6ff',gleam*.38)
  p.light(370,91,38,28,'#77aaff',gleam*.24)
  p.light(354,238,24,54,'#89b7f8',gleam*.32)
  p.light(318,191,30,31,'#ffba43',gleam*.42)
  p.light(360,284,85,23,'#a9aeff',gleam*.17)
  p.c.globalAlpha=k*.79
  p.line(396,65,417,49,'#d9f9ff')
  p.line(365,86,393,65,'#e4f9ff')
  p.line(335,109,358,92,'#bceaff')
  p.line(317,122,326,115,'#e6feff')
  p.v(348,184,45,'#7fbef5')
  p.h(354,230,17,'#ffe7aa')
  p.h(359,238,14,'#ffe682')
  p.h(353,245,13,'#9fcbff')
  p.c.globalAlpha=1
  for(const [x,y] of [[419,41],[395,64],[358,72],[334,112],[311,183],[364,112]]) {
    const sheen=k*(.78+.22*Math.sin(t*1.36+x*.14))
    p.light(x,y,11,10,'#ffcb67',sheen*s.glow*.65)
    p.c.globalAlpha=sheen*(.6+.4*s.glow)
    p.h(x-2,y,5,'#fff2ad')
    p.v(x,y-1,3,'#fff0a0')
    p.dot(x,y,'#fffcec')
    p.c.globalAlpha=1
  }
  p.c.globalAlpha=k*phase*.88
  p.h(302,189,2,'#ffd66d')
  p.h(306,183,7,'#ffdf93')
  p.h(308,182,4,'#fff0ae')
  p.dot(318,180,'#fff5cb')
  p.c.globalAlpha=1
}

/** A far, narrower view of the same cloudy sky through the hatch. */
export function observatory(ctx:Ctx,s:Room) {
  const p=new Brush(ctx)
  ctx.save()
  ctx.translate(-71,0)
  const hold=exposure(s)
  drawSky(ctx,{...s,trail:s.trail+(1-s.trail)*hold*.48,night:Math.max(.75,s.night),camera:3200,place:'observatory',shift:0})
  ctx.restore()
  ctx.drawImage(chamber(s.age,t=>{
    roof(t)
    floor(t,s.age)
    hatch(t)
    starChart(t,s.age)
    storage(t,s.age)
  }),0,0)
  p.light(285,173,82,103,'#678ebc',.32*s.glow)
  ctx.drawImage(instrument(s.age,t=>telescope(t,s)),0,0)
  p.light(378,105,40,36,'#8db4ec',.14*s.glow)
  p.light(326,197,57,52,'#ff822f',.19*s.glow)
  brassWheel(p,s)
  reflectedSky(p,s,hold)
  ctx.drawImage(charts(s.age,t=>{
    cameraDesk(t,s.age)
    redLamp(t)
  }),0,0)
  terminal(p,s)
  fieldNotes(p,s)
  p.poly([464,153,504,142,552,230,441,235],p.down(146,88,'#ff481520','#fa3d0d44','#ff450c00'))
  p.light(484,148,83,85,'#ff1507',.61*s.glow)
  p.light(489,176,49,58,'#ff2808',.28*s.glow)
  p.light(500,268,84,24,'#e83e23',.31*s.glow)
  p.light(489,154,26,25,'#ffa826',.52*s.glow)
  p.light(496,207,79,55,'#fa3310',.35*s.glow)
  p.light(106,200,170,175,'#d92f26',.12*s.glow)
  p.fill(0,0,640,360,p.across(0,640,'#0b0b1f68','#130c1d00','#130c1d00','#120c2361'))
  p.fill(0,0,640,50,p.down(0,50,'#080919a5','#0a0f1800'))
}

const cx=483,cy=141
const center=121

function barrelRim(p:Brush) {
  const limit=135
  const r=pitch(9761)
  p.oval(cx+1,cy+2,limit+1,limit+1,'#0b0a18')
  p.oval(cx,cy,limit,limit,p.down(6,270,'#494e75','#262049','#180f31','#68293b','#161224'))
  p.oval(cx,cy,limit-2,limit-2,p.grad(407,30,127,204,'#ffe086','#ca723a','#391530','#a84b34','#642339'))
  p.oval(cx,cy,limit-4,limit-4,p.down(10,262,'#271f43','#434166','#261330','#160e22'))
  p.oval(cx,cy,limit-8,limit-8,coal)
  p.oval(cx,cy,limit-10,limit-10,p.down(16,250,'#663943','#894b37','#b35e3f','#ffbd69'))
  p.oval(cx,cy,limit-11,limit-11,'#190f25')
  for(let i=0;i<216;i++) {
    const t=tau*i/216
    const radius=128
    const reach=radius+ (i%9===0?4:2)
    p.line(cx+radius*Math.cos(t),cy+radius*Math.sin(t),
      cx+reach*Math.cos(t),cy+reach*Math.sin(t),i%9===0?'#fdb373':r()>.25?'#965d5d':'#512539')
  }
  for(let i=0;i<8;i++) {
    const t=tau*(i+.5)/8
    rivet(p,cx+129*Math.cos(t),cy+129*Math.sin(t),true)
  }
  p.oval(cx,cy,center,center,p.down(20,242,'#0d1130','#1a1646','#2b1647'))
}

function veil(p:Brush) {
  const r=pitch(63878)
  for(let i=0;i<5200;i++) {
    const a=r()*tau,d=Math.sqrt(r())*center
    const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d
    p.dot(x,y,r()>.39?'#818ad11a':'#454c8b19')
  }
  for(let i=0;i<100;i++) {
    const a=tau*i/100
    const d=115+(i%10===0?-2:2)
    if(i%10!==0 && r()>.28) continue
    p.line(cx+120*Math.cos(a),cy+120*Math.sin(a),cx+d*Math.cos(a),cy+d*Math.sin(a),'#9894a384')
  }
  p.path([381,130,385,130,386,129,391,129],'#545796')
  p.light(cx-47,cy-32,73,56,'#7455ae',.29)
  p.light(cx+32,cy+25,74,53,'#594fb9',.22)
}

function stars(p:Brush,s:Room) {
  const r=pitch(2689)
  const blur=1-s.focus
  const held=exposure(s)
  const angle=(s.wheel-.68)*.31
  const t=s.reduced?0:s.t
  for(let j=0;j<420;j++) {
    const d=3+Math.sqrt(r())*111
    const a=tau*r()+angle
    const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d
    const mag=r()**3
    const twinkle=.9+.1*Math.sin(j+t*.91)
    const color=j%5?'#acbef9':'#ffc37e'
    if(mag>.38 && s.trail>.03) {
      const arc=(.07+.49*s.trail)*(.8+mag*.35)
      const steps=round(arc*d*.83)
      for(let i=0;i<steps;i++) {
        const k=i/steps
        const u=a-arc*k
        p.c.globalAlpha=clamp((1-k)*mag*s.trail*(.79-blur*.28))
        p.dot(cx+Math.cos(u)*d,cy+Math.sin(u)*d,color)
      }
    }
    // With the brass still, the strongest points leave only a thin
    // edge of light. Reserve the broad sweep for actually turning it.
    if(held>.01 && mag>.72) {
      const length=(.098+.087*mag)*held*(1-.44*s.trail)
      const n=round(length*d)
      for(let i=0;i<n;i++) {
        const u=a-length*(i/n)
        const x0=cx+Math.cos(u)*d,y0=cy+Math.sin(u)*d
        p.c.globalAlpha=held*(1-i/n)*mag*(.83-.61*blur)
        if(blur>.45)p.oval(x0,y0,1,1,'#939ae7')
        else p.dot(x0,y0,j%5?'#abd6ff':'#ffca78')
      }
      p.c.globalAlpha=held*mag*twinkle
      p.light(x,y,9+3*blur,9+3*blur,j%5?'#7398ff':'#ffb041',.41*s.glow)
    }
    p.c.globalAlpha=clamp((.07+.89*mag)*twinkle*(1-blur*.64))
    if(blur>.12 && mag>.22) {
      const rad=blur*(1+4*mag)
      p.c.globalAlpha*=.53
      p.oval(x,y,rad,rad,color)
      if(rad>=3) p.oval(x,y,rad*.58,rad*.58,'#1a2248')
    } else p.dot(x,y,color)
    if(mag>.81) {
      p.c.globalAlpha=mag*twinkle
      p.light(x,y,5+blur*5,5+blur*5,'#7c8aff',s.glow*.67)
      if(s.focus>.56) {
        p.h(x-1,y,3,'#bbbff2');p.v(x,y-1,3,'#cad0f7')
        p.dot(x,y,'#fffefc')
        if(held>.01&&mag>.92) {
          p.c.globalAlpha=held*mag*twinkle
          p.h(x-2,y,5,'#f0f6ff')
          p.v(x,y-2,5,'#fffeec')
          p.dot(x,y,'#ffffff')
        }
      }
    }
  }
  p.c.globalAlpha=1
}

export function lens(ctx:Ctx,s:Room) {
  const p=new Brush(ctx)
  p.fill(0,0,640,360,p.across(0,640,'#130b2b27','#0f0d2618','#06061c98'))
  p.light(cx,cy,193,183,'#0d0a16',.91,'multiply')
  ctx.drawImage(barrel(0,barrelRim),335,-7)
  ctx.save()
  ctx.beginPath();ctx.arc(cx,cy,center,0,tau);ctx.clip()
  ctx.drawImage(glass(0,veil),350,8)
  stars(p,s)
  const focal=ease(s.focus)
  drawSpiral(ctx,cx,cy,93,focal,s.reduced?0:s.t,s.glow)
  p.light(cx,cy,17,12,'#ffa448',focal*.41*s.glow)
  const held=exposure(s)*s.glow
  if(held>.01) {
    p.light(cx,cy,55,27,'#ff9442',held*(.17+.15*focal))
    p.light(cx-37,cy+13,49,25,'#929cff',held*.20)
    p.light(cx+43,cy-15,42,27,'#90afff',held*.15)
  }
  ctx.restore()
  const mark=(s.wheel-.5)*2.3
  const x0=cx+Math.sin(mark)*134,y0=cy-Math.cos(mark)*134
  p.line(x0,y0,cx+Math.sin(mark)*126,cy-Math.cos(mark)*126,'#ffd27b',2)
  p.light(x0,y0,10,10,'#ffad33',s.glow*.64)
  if(held>.01) {
    p.light(x0,y0,18,18,'#ffcd7d',held*.5)
    p.light(cx-69,cy+105,21,20,'#ff8b39',held*.28)
  }
}
