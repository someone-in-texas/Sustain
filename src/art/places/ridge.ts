import type { Ctx, Room } from '../types'
import { Brush, plate, stagedPlate, scenery, pitch, round, clamp, ease, ink, coal } from './pixels'
import { lupine, rushes, seedheads, spruce, stones } from './bank'
import { finder, lensPlates } from './viewer'
import { headHeight } from '../../game/eyepiece'
import { banks, paintBanks } from './crossing'

const edge=-128,span=896
// Keep even the trailing edge out of both faces during the whistle exchange.
const windPin=122
const wall = stagedPlate(span,303,hill,edge,0)
const dark = plate(span,303,edge,0)
const lookout = stagedPlate(span,206,overlook,edge,95)

function lip(p:Brush,x:number,y:number,w:number,h:number) {
  p.bevel(x-1,y-1,w+2,h+2,coal,2)
  p.bevel(x,y,w,h,p.down(y,h,'#d07d55','#793b45','#48233e'),2)
  p.h(x+2,y,w-4,'#ffa85d')
  p.h(x+4,y+3,w-7,'#bf613e')
  p.h(x+2,y+h-2,w-4,'#4a273a')
  p.v(x+1,y+3,h-5,'#af5544')
}

function railPost(p:Brush,x:number,y:number) {
  p.box(x-4,y+5,10,31,p.across(x-4,10,'#5c3042','#90403c','#301d39'))
  p.v(x+3,y+7,26,'#ee7543')
  p.box(x-6,y+4,14,5,'#63273a')
  p.box(x-5,y+25,12,5,'#53243d')
  p.h(x-6,y+4,12,'#e5713b')
  p.h(x-4,y+25,12,'#af5631')
  lip(p,x-10,y+31,21,18)
  p.box(x-7,y,16,4,'#5f2e39')
  p.h(x-6,y,14,'#ed9853')
}

function spyglass(p:Brush,age:number) {
  // The little coin-operated viewer looks down the same valley as the telescope.
  p.oval(165,263,18,4,ink)
  p.oval(165,262,16,3,'#703a47')
  p.h(152,261,25,'#bd6540')
  p.box(159,216,12,45,p.across(159,12,'#291c35','#675065','#323147','#914448'))
  p.v(160,222,37,'#7e7786')
  p.v(169,232,26,'#a55e4f')
  p.box(157,216,16,8,'#572333')
  p.h(158,216,14,'#a2594a')
  p.box(154,205,22,14,p.down(205,14,'#a4583d','#60364d','#2e2035'))
  p.h(158,211,11,ink)
  p.fill(154,219,20,5,'#23112c')
  p.h(154,219,20,'#af7346')
  p.h(160,223,8,'#e29b4d')
  p.v(158,225,35,'#5d4c67')
  p.v(168,226,22,'#70627b')
  p.h(160,233,10,'#352946')
  p.h(161,234,9,'#b27056')
  p.h(158,212,8,'#d88748')
  // A telescoping column keeps the glass at eye level across visits.
  const lift=headHeight[age]
  if(lift<0) {
    p.box(160,204+lift,11,-lift,p.across(160,11,'#2a1e35','#716783','#3a293f'))
    p.v(163,204+lift,-lift,'#e6aa78')
    p.h(160,203,12,'#713844')
  }
  p.c.translate(0,lift)
  p.oval(166,194,13,13,'#211833')
  p.oval(166,194,12,12,p.down(182,24,'#c28e55','#625068','#332a4b'))
  p.oval(166,195,8,8,ink)
  p.poly([147,178,154,170,184,179,188,183,183,202,153,196],ink)
  p.poly([149,178,155,172,183,180,186,184,181,200,153,194],
    p.down(172,27,'#ce9462','#877182','#565474','#352742'))
  p.line(154,172,183,180,'#ffc164')
  p.line(154,178,181,185,'#e29f68')
  p.line(153,181,176,188,'#a78a83')
  p.oval(151,181,6,9,ink)
  p.oval(149,180,5,8,'#3d3453')
  p.oval(147,179,3,6,'#20142f')
  p.h(145,175,3,'#939bbb')
  p.oval(184,191,6,10,'#281837')
  p.oval(186,191,5,9,'#6c506a')
  p.oval(187,192,3,6,'#3c385c')
  p.h(186,189,3,'#e1a47c')
  p.v(187,191,4,'#626492')
  p.line(172,178,172,192,'#43394d')
  p.line(174,179,174,191,'#f8974f')
  p.line(162,181,166,182,'#fff0a8')
  p.dot(176,182,'#e6b388')
  p.v(152,176,9,'#ba925b')
  p.oval(165,195,5,5,ink)
  p.oval(165,195,3,3,'#d88246')
  p.h(164,193,3,'#ffd676')
}

function* overlook(p:Brush,age:number) {
  const r=pitch(1342)
  // Deep roots and ledge stone hold the near railing above the cut.
  for(const x of [-105,-80,262,283,309]){
    p.poly([x-19,266,x-11,252,x-4,248,x+7,249,x+16,258,x+18,266], '#201529')
    p.fill(x-1,244,3,17,'#22152b')
    p.line(x,248,x+1,259,'#523143')
    p.path([x-7,261,x-3,257,x,253,x+4,256,x+6,260],'#5e3345')
  }
  p.c.save()
  p.c.translate(0,8)
  p.box(-98,219,372,5,'#2b1730')
  p.h(-96,219,368,'#ad5643')
  p.h(-92,220,349,'#e19350')
  p.h(-64,223,172,'#5a2736')
  for(let x=-91;x<=259;x+=70) {
    p.path([x,232,x+16,241,x+35,244,x+52,241,x+70,232],ink,2)
    p.path([x,231,x+16,240,x+35,243,x+52,240,x+70,231],'#8f4a48')
  }
  for(const x of [-91,-21,49,119,189,259]) railPost(p,x,216)
  p.c.restore()
  for(let j=0;j<17;j++) {
    const x=-101+r()*391,y=261+r()*6
    stones(p,x,y,6+r()*14,4+r()*6,.7)
  }
  for(let j=0;j<14;j++) {
    if(j%7===0) yield
    const x=round(-91+r()*370)
    const h=11+r()*7
    if(Math.abs(x-104)<26) continue
    rushes(p,x,264,h,14+r()*17,j*26)
    if(j%3===0) lupine(p,x+8,267,h+7,18,j*13+age)
  }
  p.c.save()
  p.c.translate(-17,0)
  spyglass(p,age)
  p.c.restore()
  // Left margin deliberately low. Most of this place belongs to the sky.
  yield
  yield* spruce(p,-105,247,117,15,.75)
  yield* spruce(p,-80,245,72,10,.8)
  yield* spruce(p,262,253,83,13,.85)
  yield* spruce(p,283,251,124,23,.77)
  yield* spruce(p,309,253,68,10,.82)
  yield
  for(const x of [-91,-74,251,275,293]) {
    stones(p,x,263,15,13)
    lupine(p,x+5,265,19,26,x)
  }
  // Tarnished triangle of the wind indicator.
  p.box(256,windPin+2,5,248-windPin,'#51283c')
  p.v(260,windPin+4,230-windPin,'#d97c3d')
  p.oval(258,windPin,4,4,'#241127')
  p.oval(258,windPin,3,3,'#d38646')
  p.dot(258,windPin-2,'#ffdd70')
  p.box(254,windPin+16,9,5,'#662439')
  p.h(255,windPin+16,8,'#ffb757')
}

function windTape(p:Brush,s:Room) {
  const t=s.reduced?0:s.t
  const air=s.reduced?.35:s.wind
  const w=25+air*20
  for(let i=0;i<w;i++) {
    const u=i/w
    const h=12-7*u
    const dy=8*(1-air)*u + 3*Math.sin(u*5-t*2.96)*u + Math.sin(u*7-t*1.65)*u*2
    const y=round(windPin+4+dy)
    p.v(261+i,y,h,'#92293a')
    p.v(261+i,y,h-2,round(u*4)%2?'#d14834':'#f4bf75')
    p.dot(261+i,y,'#ffd778')
    if(i%9===0) p.dot(261+i,y+4,'#b84c3e')
  }
}

/** One aspen leaf catches against the rail before the next gust frees it. */
function leaf(p:Brush,s:Room) {
  if(s.reduced) return
  const t=(s.t+s.seed%53)%(108+s.age*17)
  if(t>23) return
  let x:number,y:number,flip:number
  if(t<11) {
    const u=t/11
    x=-80+142*u+Math.sin(t*1.6)*5*(1-u)
    y=111+114*u+Math.sin(t*2.6)*11*Math.sin(u*Math.PI)
    flip=3*Math.sin(t*4)
  } else if(t<15) {
    x=62;y=225;flip=.7
  } else {
    const u=(t-15)/8
    x=62+169*u+Math.sin(u*18)*5
    y=225+38*u-Math.sin(u*Math.PI)*34+Math.sin(u*21)*6
    flip=3*Math.sin((t-15)*4.4)
  }
  p.c.globalAlpha=ease(t/2)*ease((23-t)/2)
  p.line(x-4,y+1,x-1,y,'#8f513e')
  p.oval(x,y,3,Math.abs(flip),'#d27a33')
  p.line(x-2,y,x+3,y-1,'#ffcd60')
  p.h(x,y-flip*.6,2,flip>0?'#ffc549':'#a44633')
  p.dot(x+3,y-1,'#ffe493')
  p.c.globalAlpha=1
}

function masonry(p:Brush,x:number,y:number,w:number,h:number,seed:number) {
  const r=pitch(seed)
  const shade=['#6e4351','#a06760','#7f4d55','#633952','#9f5558','#4d3553']
  p.fill(x,y,w,h,'#25132e')
  for(let yi=y;yi<y+h;) {
    const dy=round(7+r()*5)
    const height=Math.min(dy,y+h-yi)
    for(let xi=x;xi<x+w;) {
      const dx=round(11+r()*15)
      const width=Math.min(dx,x+w-xi)
      if(width>2&&height>2) {
        p.bevel(xi,yi,width-1,height-1,shade[round(r()*5)])
        p.h(xi+1,yi,width-3,'#dc8a6778')
        p.h(xi+1,yi+height-3,width-3,'#32172c61')
        p.v(xi,yi+1,height-3,'#e7885764')
        for(let j=0;j<9;j++) {
          const u=xi+1+r()*(width-4)
          const v=yi+1+r()*(height-4)
          p.h(u,v,1+r()*2,r()>.6?'#f19f7245':'#2d183347')
        }
      }
      xi+=dx
    }
    yi+=dy
  }
}

function windows(p:Brush,x:number,lit:boolean) {
  p.bevel(x-4,158,42,59,'#3e243d',9)
  p.bevel(x-2,159,38,57,'#231529',8)
  p.bevel(x,161,34,53,lit?
    p.down(161,53,'#db482b','#ffb73e','#f15620'):
    p.down(161,53,'#2d2b61','#556397','#a6627b'),8)
  p.h(x+4,173,26,'#ea8d48')
  p.h(x,175,34,'#431a30')
  p.fill(x,176,34,2,'#6f2b34')
  p.v(x+16,161,53,'#a84634')
  p.v(x+17,161,53,'#361326')
  p.v(x+18,162,51,'#3a2139')
  p.v(x+19,178,33,'#ffab615e')
  p.fill(x,194,34,3,'#45223b')
  p.box(x-5,215,44,5,'#28142b')
  p.h(x-5,215,44,'#a2644e')
  if(lit) {
    p.fill(x+3,207,9,6,'#8b2229')
    p.fill(x+5,202,4,6,'#8d292c')
    p.v(x+23,190,23,'#bb4223')
    p.oval(x+24,191,5,3,'#a93828')
    p.light(x+17,185,44,56,'#ff6f2a',.62)
  } else {
    p.poly([x+3,179,x+13,179,x+27,213,x+16,213],'#abbcfd38')
    p.h(x+4,167,11,'#aca9f9')
    p.h(x+20,167,4,'#b6c2fe')
  }
}

function entrance(p:Brush,age:number) {
  // Brass trim follows the cool masonry arch, with a red night lamp in the glass.
  p.bevel(443,136,83,122,ink,18)
  p.bevel(445,138,79,119,p.down(138,119,'#b66e61','#82414c','#4a2e49'),17)
  p.bevel(449,141,71,117,'#2b182d',15)
  p.bevel(452,144,65,115,p.down(144,115,'#ac6652','#6a353b','#45203b'),13)
  p.bevel(454,146,61,111,'#1c132c',12)
  p.bevel(456,148,57,110,p.down(148,110,'#572839','#7f3544','#431d34'),11)
  for(let i=0;i<7;i++) {
    p.v(459+7*i,164,87,'#50213a')
    p.v(460+7*i,165,86,'#d85f475e')
  }
  p.h(456,187,57,'#d05f46')
  p.h(456,188,57,'#361528')
  p.oval(484,166,15,15,coal)
  p.oval(484,166,14,14,p.down(152,28,'#ffba54','#a04232','#472333'))
  p.oval(484,166,11,11,'#48142a')
  p.oval(484,166,10,10,p.down(156,20,'#881922','#ff3722','#ff8432'))
  p.h(475,166,18,'#65152b');p.v(484,157,18,'#701a2f')
  p.h(479,161,4,'#ffa45c')
  p.light(484,166,38,39,'#ff3014',.69)
  p.box(498,192,8,25,'#b75835')
  p.oval(501,201,6,6,'#33152a');p.oval(501,200,5,5,'#b75137')
  p.h(498,197,6,'#ffc562')
  p.fill(484,199,17,4,'#dd6533')
  p.h(485,199,15,'#ffe582')
  p.h(485,202,13,'#772735')
  p.v(502,210,3,coal)
  p.box(460,223,48,25,'#452033')
  p.h(460,224,48,'#b05841')
  p.v(506,225,22,'#903441')
  p.box(465,228,37,14,'#652a43','#873443')
  for(let i=0;i<6;i++) p.v(466+6*i,230,9,'#351930')
  p.h(455,252,58,'#f35121')
  p.h(457,253,57,'#ffd55f')
  p.v(513,156,97,'#e34723')
  p.light(482,255,63,17,'#ff5e0e',.84)
  for(let i=0;i<3;i++) lip(p,446-i*7,254+i*5,78+i*14,6)
  p.h(432,264,104,'#c86d43')
  p.h(440,265,76,'#f9a046')
  // A signboard with a schematic moon and a scrap of chalk.
  p.box(396,224,30,32,'#8e4538')
  p.box(399,226,24,28,'#211732')
  p.oval(411,234,5,5,'#f1cc96')
  p.oval(413+age,232,4,4,'#211733')
  p.h(402,241,15,'#d89a86')
  p.h(403,243,10,'#c48881')
  p.h(402,247,18,'#ba887e')
  p.h(410,253,7,'#ffd3a4')
  p.line(400,254,395,266,ink,3)
  p.line(422,254,426,266,ink,3)
}

function* dome(p:Brush,age:number) {
  const x=486,y=123,r=106
  const tone=age===0?['#c8695e','#ba6b67','#835377','#583762','#311e41','#181932']:
    ['#ffd28c','#da8a6d','#856d91','#4d4d80','#35315e','#171635']
  // Rolling roof in metal gores. Each meridian contracts as it approaches the cap.
  const random=pitch(1412)
  for(let j=0;j<=r;j++) {
    const d=(r-j)/r
    const w=round(Math.sqrt(1-d*d)*r*.972)
    const v=y-r+j
    if(w<2) continue
    p.h(x-w-2,v,w*2+4,coal)
    p.h(x-w,v,w*2,p.across(x-w,w*2,...tone))
    p.h(x-w,v,Math.max(1,w*.055),'#ffda86')
    p.h(x+w-2,v,2,'#453c6b')
    p.h(x-w*.8,v,w*.18,'#f1a56130')
    for(let i=1; i<8; i++) {
      const meridian=Math.round(x+w*Math.cos(Math.PI*i/8))
      p.h(meridian-1,v,4,'#100e274b')
      p.h(meridian,v,2,'#21163293')
      p.h(meridian+2,v,1,'#f1aa7838')
      if(j%9===6) p.dot(meridian-1,v,i>4?'#ffc56d':'#966d83')
    }
    if([31,66,94].includes(j)) p.h(x-w+1,v,2*w-2,'#17142d75')
    if(j%28===27) yield
    for(let i=0;i<10;i++) {
      const a=random()*2-1
      p.h(x+a*w*.93,v,1+random()*4,random()>.45?'#ffeeb820':'#21173234')
    }
  }
  p.h(x-11,y-r,22,'#fccc74')
  p.h(x-18,y-r+1,35,'#e99860')
  // A partially open slit, looking into an almost black interior.
  const left=[484,18,475,20,459,27,439,45,422,69,411,103,408,122]
  const right=[494,18,484,23,472,34,463,56,457,75,454,101,453,122]
  const rev:number[]=[]
  for(let j=right.length-2;j>=0;j-=2) rev.push(right[j],right[j+1])
  p.poly([...left,...rev],'#0e0d20')
  p.path(left,'#452443',4);p.path(left,'#ffcd6d')
  p.path(right,'#2a1d3c',5);p.path(right,'#aa6370',2)
  p.path([488,20,471,32,454,56,444,85,438,120],'#25172c',3)
  p.path([414,99,440,112,449,114],'#50243f',3)
  p.path([419,89,437,97,450,100],'#dd8e59')
  p.oval(431,80,13,13,'#1b132b')
  p.oval(431,80,11,11,p.down(68,23,'#99604c','#562837','#30162e'))
  p.oval(431,80,9,9,'#0e0d27')
  p.oval(431,80,7,7,p.down(72,15,'#496697','#211735'))
  p.h(427,76,6,'#9ecbee')
  p.dot(429,75,'#ffe59c')
  p.h(429,95,6,'#ef6a3d')
  for(const x0 of [417,455]) {
    p.h(x0,112,4,'#ffd176')
    p.v(x0+1,114,5,'#954842')
  }
  p.box(376,119,220,15,p.across(376,220,...tone))
  p.h(376,119,220,'#ffa96a')
  p.h(376,121,220,'#43213a')
  p.h(376,124,220,'#291936')
  p.h(376,129,220,'#6c4767')
  p.h(376,133,220,'#120c24')
  for(let j=0;j<18;j++) {
    const x0=381+j*12
    p.box(x0,125,5,4,'#352244')
    p.h(x0,125,5,j<10?'#f28b61':'#896280')
    p.dot(x0+2,127,'#cca371')
  }
  p.box(593,101,4,57,'#42233c')
  p.box(590,99,10,6,'#55132a')
  p.h(591,99,8,'#e06427')
  p.oval(595,97,3,4,'#bc1c22')
}

function* hill(p:Brush,age:number) {
  const r=pitch(24716)
  yield* spruce(p,359,255,114,22,.72)
  yield* spruce(p,615,256,145,24,.66)
  yield* spruce(p,640,253,209,43,.81)
  yield* spruce(p,675,249,108,24,.88)
  yield* spruce(p,711,261,87,13,.51)
  yield
  p.poly([327,268,372,235,450,221,592,209,671,226,750,264],p.down(222,46,'#6b4159','#25192e'))
  for(let i=0;i<35;i++) stones(p,352+r()*369,237+r()*25,8+r()*16,5+r()*16,.85)
  p.light(479,257,165,23,'#140d22',.71,'multiply')
  yield
  p.fill(382,127,205,131,ink)
  masonry(p,384,134,201,121,316)
  p.fill(384,134,201,121,p.across(384,201,'#bb77413d','#e1783a26','#3a23433c','#1c113165','#130b27a8'))
  p.fill(383,134,205,27,p.down(134,27,'#0e0d21cd','#100a2400'))
  p.box(380,248,211,13,p.across(380,211,'#7b4558','#472338','#29152e'))
  p.h(381,248,209,'#d58150')
  p.h(381,251,209,'#1a1129')
  yield
  windows(p,399,age<2)
  windows(p,537,age===3)
  entrance(p,age)
  yield
  yield* dome(p,age)
  yield
  for(const x of [371,592]) {
    p.box(x,142,6,111,'#34203a')
    p.v(x,142,111,'#c17a59')
    p.box(x-3,139,12,18,'#591827')
    p.fill(x-2,140,10,16,'#be2323')
    p.oval(x+3,147,4,6,'#ff451e')
    p.oval(x+3,147,3,4,'#ffba4e')
    p.h(x-1,154,8,'#e52b19')
    p.box(x-4,136,14,4,'#321426')
    p.h(x-4,136,14,'#eb902f')
    p.box(x-5,157,16,4,'#5e2b35')
    p.h(x-3,157,12,'#efa144')
    p.light(x+4,148,31,45,'#f82013',.77)
  }
  // Outside staircase and the ladder to the maintenance platform.
  for(const x of [609,633]) {
    p.box(x,121,4,136,'#1a1129')
    p.v(x+2,121,130,'#92514c')
    p.v(x+3,121,132,'#4f3a59')
  }
  for(let i=0;i<11;i++) {
    const y=132+i*11
    p.box(610,y,24,3,'#4b2b3d')
    p.h(610,y,23,'#b36e5a')
    p.h(613,y+1,16,'#271634')
  }
  p.box(592,116,57,6,'#3f2239')
  p.h(593,116,55,'#df8b49')
  p.h(593,119,55,'#190d24')
  p.path([614,116,614,90,644,90,644,116],ink,3)
  p.path([614,116,614,90,644,90,644,116],'#a46151')
  for(const x of [311,346,376,575,601,671,698,719]) {
    if(x===311||x===601) yield
    stones(p,x,265,13+r()*16,7+r()*9)
    rushes(p,x-4,264,24,32,x,.89)
    lupine(p,x+7,264,21+r()*11,20,x+age)
  }
}

function gathering(p:Brush,s:Room) {
  const x=595,y=96,t=s.reduced?0:s.t
  const rapid=.65+.35*Math.sin(t*.74)
  p.oval(x,y,2,3,'#ff4a2d')
  p.dot(x,y-1,'#ffe0a9')
  p.light(x,y,12,11,'#fc3119',s.glow*rapid)
  for(const x of [374,595]) {
    p.light(x,147,24,53,'#ff220f',s.glow*(.23+s.night*.47))
    p.light(x,249,48,28,'#f53518',s.glow*.33)
  }
  p.light(484,166,43,34,'#fd3015',s.glow*(.32+s.night*.3))
  p.light(484,263,78,22,'#fa6324',s.glow*.58)
  p.light(422,82,46,38,'#ff7428',s.glow*.17*(1-s.night))
  // Through the shutter, the same cold reflection on the objective
  // as on the blue edge of the tube once you go indoors.
  if(s.sustain>.001) {
    const light=Math.sqrt(s.sustain)*(s.reduced?.62:1)
    p.light(431,79,23,23,'#6dabfa',light*s.glow*.55)
    p.light(429,76,8,8,'#bbdeff',light*s.glow*.76)
    p.c.globalAlpha=light*.9
    p.path([425,80,427,77,430,76,433,76],'#9dc4f5')
    p.h(427,76,5,'#dbfaff')
    p.v(429,74,5,'#fff9d3')
    p.dot(435,82,'#c4aeff')
    p.c.globalAlpha=1
  }
}

const layers=scenery(function* (age) {
  const valley=yield* paintBanks(age)
  yield
  const view=yield* lookout(age)
  yield
  const site=yield* wall(age)
  yield
  const home=yield* lensPlates(age)
  yield
  const dusk=dark(age,t=>{
    t.c.drawImage(view,edge,95)
    t.c.drawImage(site,edge,0)
    t.c.globalCompositeOperation='source-atop'
    t.fill(edge,0,span,274,t.down(0,274,'#19134968','#10134066','#22103838','#20114277'))
  })
  return {valley,view,site,dusk,home}
})
export const prepareRidge=layers.prepare

export function ridge(ctx:Ctx,s:Room,offset:number,sky?:HTMLCanvasElement) {
  const p=new Brush(ctx)
  const {valley,view,site,dusk,home}=layers.get(s.age)
  banks(p,s,offset,valley)
  ctx.drawImage(view,edge,95)
  ctx.drawImage(site,edge,0)
  if(s.night>.001) {
    ctx.globalAlpha=clamp(s.night)
    ctx.drawImage(dusk,edge,0)
    ctx.globalAlpha=1
  }
  windTape(p,s)
  seedheads(p,s,42,265,19)
  seedheads(p,s,213,265,24)
  seedheads(p,s,328,266,18)
  leaf(p,s)
  gathering(p,s)
  finder(p,s,offset,home,sky)
}
