import type { Ctx, Room } from '../types'
import { quiltRabbit } from './plush'
import { drawValley } from '../valley'
import { Brush, plate, round, pitch, ease, clamp, tau, ink, coal } from './pixels'

const mattress = 212
export const BED_TRANSFER = .36

/** A short jump has a ballistic rise and a much quicker fall on the lower side. */
export function bedTransfer(progress:number, toBed:boolean, reduced=false) {
  const u=clamp(progress)
  const from=toBed?278:mattress, to=toBed?mattress:278
  if(reduced) return round(from+(to-from)*ease(u))
  return round(from*(1-u)+to*u - 144*u*(1-u))
}
const hit = 344
const otherHit = 408
const spring = (u:number) => u<.18 ? ease(u/.18) : u<.24 ? 1-ease((u-.18)/.06) :
  u<.76 ? 0 : Math.sin((u-.76)*Math.PI/.135)*Math.exp(-Math.max(0,u-.81)*23)*ease((1-u)/.04)
const flight = (u:number) => Math.max(0,1-((u-.5)/.26)**2)
const mainSpring = (s:Room) => spring(s.bounce??0)*(s.reduced?3:7)
const farSpring = (s:Room) => spring(s.otherBounce??0)*(s.reduced?2:4)
const sag = (x:number,main:number,other:number) => round(
  main*Math.exp(-(((x-hit)/31)**2)) + other*Math.exp(-(((x-otherHit)/22)**2))
)

/** Same parametric impulse drives the feet and the surface under them. */
export function bounceFeet(s:Room) {
  return mattress + sag(hit,mainSpring(s),farSpring(s)) - round(flight(s.bounce)*(s.reduced?13:s.age===0?61:47))
}

export function otherFeet(s:Room) {
  return mattress + sag(otherHit,mainSpring(s),farSpring(s)) - round(flight(s.otherBounce??0)*(s.reduced?14:50))
}

const shell = plate(640,360)
const unlit = plate(640,360)
const table = plate(66,69,424,151)
const bedding = plate(242,72,201,191)
const screen = plate(61,54,96,133)
const wallpaper = ['#73404a','#3f424c','#544054','#724145']

/** A chipped fir veneer, with the grain and splits following the stock. */
function wood(p:Brush, x:number,y:number,w:number,h:number,wall=false) {
  const r=pitch(3219+x+y)
  p.fill(x,y,w,h,wall?p.down(y,h,'#482136','#6c3435','#3c2331'):p.down(y,h,'#7a4039','#512634','#341d30'))
  for(let j=0; j<w*h/13; j++) {
    const u=Math.floor(r()*w),v=Math.floor(r()*h)
    const col=r()>.5?'#ff975725':'#150c2332'
    if (wall) p.v(x+u,y+v,Math.min(h-v,Math.ceil(r()*17)),col)
    else p.h(x+u,y+v,Math.min(w-u,Math.ceil(r()*21)),col)
  }
  p.h(x,y,w,'#c8784b')
  p.h(x,y+h-1,w,'#220f22')
  p.v(x,y,h,'#351732')
  p.v(x+w-1,y,h,'#24162b')
  if(!wall) p.v(x+w-2,y+1,h-2,'#b9654377')
}

/** The fabric gets compressed in depth towards the wall. */
function carpet(p:Brush) {
  const r=pitch(5514)
  p.fill(0,245,640,115,p.down(245,115,'#291833','#71314a','#673148','#22132c'))
  for(let i=0; i<15000; i++) {
    const x=r()*639, y=247+r()*112
    p.h(x,y,1+round(r()*2),r()<.4?'#190e232f':'#d8825e30')
  }
  p.poly([173,266,584,266,707,360,65,360],p.down(266,95,'#58283c','#992f38','#812739','#471831'))
  for(let i=0;i<5;i++) {
    const y=270+i*14, x0=171-i*17, w=19+i*2
    for(let j=0;j<23;j++) {
      const x=x0+j*w
      const a='#d4845d46', b='#32163771'
      p.path([x-w/2,y+4,x,y+1,x+w/2,y+4,x,y+8,x-w/2,y+4],a)
      p.h(x-w/5,y+4,w/2,b)
      p.h(x-1,y+5,3,a)
      p.dot(x,y+3,b)
      p.h(x+w/2-2,y+11,6,b)
    }
  }
  for(const [u,v] of [[172,66],[583,705]]) {
    for(let i=0;i<4;i++) {
      const d=(i*3+1)*(u>320?-1:1)
      p.line(u+d,266,v+d*1.38,360,i===1?'#cb805987':'#32183789',i===0?3:1)
    }
  }
  for(const y of [267,270,275,342,346,349]) p.h(174-(y-266),y,405+(y-266)*2.25,y%2?'#e9996866':'#2c10329c')
  for(let i=0;i<5200;i++) p.h(95+r()*540,266+r()*92,1+r()*2,r()>.5?'#140b2126':'#eb965121')
  p.light(300,346,470,73,'#160e24',.68,'multiply')
  p.light(265,257,182,23,'#130c21',1,'multiply')
  p.light(474,250,134,11,'#130c21',1,'multiply')
  p.light(375,290,172,57,'#ed5d2d',.4)
  const shafts = p.down(253,82,'#ffc95742','#ff993451','#ff8f2e00')
  for (let i=0;i<2;i++) {
    const x=468+i*67
    p.poly([x,253,x+60,253,x-95,334,x-192,334],shafts)
  }
}

function wallpaperAndFloor(p:Brush,s:Room) {
  // In the early noughties the owners tried sage. By the last summer they have
  // stripped the top layers and papered again with the original wildflower print.
  p.fill(0,0,640,250,wallpaper[s.age])
  p.fill(0,0,640,202,p.down(0,201,'#29132fd7','#3b182500','#411e3500','#23132de8'))
  const r=pitch(1744)
  for(let x=3;x<640;x+=42) {
    p.v(x,32,140,'#3018312c')
    p.v(x+1,32,140,'#ffb36d1c')
    for(let i=0;i<28;i++) p.v(x+3+r()*38,30+r()*124,3+r()*18,'#fcb06714')
  }
  if(s.age===0 || s.age===3) {
    for(let x=14;x<640;x+=21) for(let y=0;y<=7;y++) {
      const a=(x+round(y%2*10)), b=40+y*19
      p.path([a-3,b+3,a,b,a,b-4],'#37142a5a')
      p.stamp(a-2,b-4,['..h..','h.s.h','.hsh.','shs.s','..s..','...h.'],{s:'#31132f5c',h:'#ed986231'})
    }
  }
  for (let x=0;x<640;x+=23) {
    wood(p,x,174,23,68,true)
    p.v(x+1,176,62,'#d78b6c41')
    p.v(x+21,176,62,'#a958464b')
  }
  wood(p,0,171,640,6); wood(p,0,239,640,12)
  p.h(0,251,640,'#150e1e')
  p.fill(0,174,640,67,p.down(174,67,'#180f20c8','#1d172b44','#25152db5'))
  for (let i=0;i<3;i++) {
    wood(p,0,9+i*7,640,8)
    p.h(0,10+i*7,640,'#bd68445c')
  }
  p.fill(0,0,640,53,p.down(0,53,'#0d0b1a','#25122bd6','#290f2485','#29182c00'))
  if (!s.shadeOff) {
    p.light(205,129,157,175,'#ee6e21',.67)
    p.light(205,122,68,103,'#ffbe3e',.47)
    p.light(300,141,171,134,'#db6323',.31)
  }
  p.light(537,110,261,132,'#c4512a',.49)
  // Headboard shadow and old nail marks.
  p.poly([217,148,231,145,254,226,220,240],p.down(146,101,'#38132519','#240e1e96'))
  p.h(114,72,12,'#36172946')
  p.dot(115,76,'#190f24')
  p.dot(124,73,'#bd7063')
  carpet(p)
}

function door(p:Brush, s:Room) {
  p.fill(0,53,96,200,p.across(0,96,'#180f24','#67343c','#4a2434','#34162e'))
  wood(p,0,54,96,8)
  wood(p,3,61,8,191,true)
  wood(p,87,61,9,191,true)
  p.box(11,63,76,187,'#23101f',coal)
  wood(p,13,65,72,184,true)
  p.fill(13,65,72,184,p.across(13,72,'#1b102ab0','#160c2870','#260f2049'))
  for(const [y,h] of [[76,72],[175,65]]) {
    p.fill(20,y,58,h,'#941dad1a')
    p.box(21,y+1,56,h-2,'#693238')
    p.h(21,y+1,56,'#371b2d')
    p.box(23,y+3,52,h-6,'#351a2d')
    wood(p,25,y+5,48,h-10,true)
    p.fill(24,y+4,50,h-8,p.down(y,h,'#2d132b8a','#24152b35'))
    p.h(21,y+h-1,56,'#c06b4f')
    p.h(23,y+h-4,52,'#9f5546')
  }
  p.v(85,65,183,'#fa9a4d')
  p.v(86,70,168,'#ffbd5544')
  p.h(14,249,71,'#ffaf4b')
  p.h(16,248,63,'#d74c2b')
  p.h(60,250,22,'#ffab4485')
  p.poly([16,250,81,250,68,263,-3,265],p.down(250,14,'#ff8d3c7d','#ff965302'))
  p.light(80,248,31,9,'#ff8e24',.4)
  for(const y of [85,150,221]) {
    p.box(11,y,3,10,'#674334')
    p.v(13,y,8,'#b4784a')
    p.h(11,y+4,3,ink)
  }
  p.oval(49,120,3,3,coal); p.oval(49,119,2,2,'#bb7643'); p.oval(49,119,1,1,'#2a1626')
  p.dot(50,118,'#ffd68a')
  // An honest paper card, an evacuation plan and a tiny brass security chain.
  p.box(35,79,24,21,'#ba8370','#502036')
  p.h(38,81,19,'#a03037')
  p.h(38,82,11,'#922739')
  p.fill(38,85,17,8,'#805465')
  p.path([39,91,44,91,44,86,48,86,48,90,54,90],'#dbb180')
  p.fill(48,89,2,2,'#a4273d')
  for(let j=0;j<2;j++) p.h(38,95+j*2,16-j*3,'#8a5154')
  p.box(65,129,17,5,'#8c4a30')
  p.h(66,129,14,'#ffc568'); p.h(67,132,13,ink)
  p.box(88,128,4,8,'#9b5838')
  p.h(88,128,4,'#ffc86b')
  for(let i=0; i<=10; i++) {
    const y=132+Math.sin(i*.32)*10
    p.oval(70+2*i,y,1,1,'#24131f')
    p.h(70+2*i,y-1,2,i%2?'#ffba5e':'#ac673b')
  }
  p.box(69,151,9,19,p.across(69,9,'#713735','#d88843','#9e5637'))
  p.oval(74,158,7,6,'#25111e')
  p.oval(74,157,6,5,p.down(152,10,'#ffd379','#985138','#432132','#9a5239'))
  p.h(74,154,4,'#ffe8a1')
  p.fill(72,156,3,3,'#301624')
  p.h(72,158,2,'#eca45b')
  p.v(74,165,3,coal); p.dot(74,164,coal)
  // Pressed plastic diamond no. 27 hangs from the inside hook.
  const a=s.age===0?'#cb2931':'#a1333e'
  p.v(85,165,21,'#43233c')
  p.path([83,166,82,163,83,161,85,161,87,164,86,168,83,170,82,168],'#e5b762')
  p.fill(84,168,2,12,'#f4c277'); p.h(81,179,4,'#e29948'); p.h(82,176,4,'#d66d30')
  p.poly([80,167,89,182,80,197,71,182],coal)
  p.poly([80,168,88,182,80,195,72,182],a)
  p.path([74,181,80,170,86,181,80,192,74,181],'#ff954d')
  p.h(79,171,2,ink)
  p.dot(83,174,'#ffd784')
  p.stamp(76,179,['hhh.hhh','..h...h','hhh..h.','h....h.','hhh..h.'],{h:'#ffdd95'})
  p.poly([9,255,79,255,65,268,-12,268],'#22142a')
  p.poly([11,256,77,256,65,266,-9,266],'#643d46')
  for(let i=0;i<5;i++) p.h(11-i*3,256+i*2,64,'#251331a0')
}

function mountains(p:Brush) {
  // Small hand-pulled print of the pass. The declivity points towards the window.
  p.fill(242,51,106,70,'#2c1626b7')
  wood(p,240,48,105,70)
  p.box(243,51,99,64,'#a66c46')
  p.box(245,53,95,60,'#eac17e')
  p.fill(247,54,92,58,'#bb7b55')
  p.fill(251,57,84,51,p.down(57,51,'#493553','#b3615d','#feac4b','#ce6651'))
  p.oval(310,76,7,7,'#ffca67')
  p.poly([251,74,259,67,268,75,278,71,299,83,315,78,319,80,328,77,335,70,335,108,251,108],'#92515b')
  p.poly([251,84,258,81,262,83,279,67,289,79,294,77,309,87,320,83,335,75,335,108,251,108],'#5c3754')
  p.poly([272,77,279,67,285,74,279,71,279,74,278,72],'#f3a35b')
  p.poly([289,83,294,77,300,83,295,81,294,79],'#eb9361')
  p.poly([251,86,272,83,300,96,323,85,335,88,335,108,251,108],'#69384a')
  p.poly([251,98,335,92,335,108,251,108],'#be6c4c')
  p.h(292,100,24,'#ffa355');p.h(283,103,29,'#ea975c')
  p.h(306,98,16,'#e99452')
  for(const [x,y] of [[258,75],[266,87],[270,82],[282,93],[263,91],[330,79],[324,86],[320,94],[254,87]]) {
    p.v(x,y,108-y,'#291b32')
    for(let i=1;i<5;i++) {
      const h=(108-y)/6
      const d=(108-y)*i*.04
      p.poly([x,y+(i-1)*h,x+d,y+(i+1.5)*h,x,y+(i+.8)*h,x-d,y+(i+1.4)*h],'#30203a')
    }
  }
  p.h(241,48,103,'#f2975a')
  p.h(248,111,89,'#f59f57')
  p.poly([252,57,268,57,285,108,268,108],'#ffa85721')
  p.fill(252,57,83,51,p.down(58,49,'#2b10274b','#29112223'))
  p.light(259,113,83,54,'#ff8d30',.32)
}

function drawer(p:Brush,x:number,y:number,w:number,h:number) {
  p.fill(x-1,y-1,w+2,h+2,coal)
  wood(p,x,y,w,h)
  p.h(x+2,y+h-2,w-4,'#814139')
  p.h(x+1,y+2,w-2,'#562534')
  const a=round(x+w/2),b=y+5
  p.box(a-7,b,14,3,'#b36238')
  p.h(a-7,b,14,'#f6bd64');p.h(a-6,b+1,10,'#8c4030')
  p.h(a-5,b+2,10,'#542229')
  p.h(a+2,b,4,'#ffda77')
}

function television(p:Brush,s:Room) {
  p.fill(100,185,74,74,'#1c1025')
  wood(p,99,192,75,69)
  p.fill(102,200,69,22,'#211326')
  p.fill(103,201,68,19,'#180f20')
  p.fill(101,222,70,4,'#9c5642')
  drawer(p,102,227,69,15)
  drawer(p,102,244,69,15)
  p.fill(99,262,74,4,'#291323')
  p.h(100,260,72,'#d07745')
  p.light(125,265,67,6,'#110e20',.8,'multiply')
  p.fill(98,263,6,6,ink);p.fill(166,263,6,6,ink)
  wood(p,96,191,80,7)
  p.h(98,192,75,'#f38b53')
  // Cassette deck and a paper rental sleeve tucked out of sight.
  if(s.age<2) {
    p.bevel(109,203,55,16,coal,2)
    p.box(110,205,53,12,p.down(205,12,'#655257','#332741','#19172b'))
    p.h(110,205,53,'#b19485')
    p.fill(112,207,32,6,coal); p.h(113,211,29,'#4a3f4e')
    p.fill(147,207,14,5,'#181126')
    p.dot(157,209,'#62d199')
    p.h(149,209,5,'#509f8a')
    p.h(122,215,10,'#b38476')
    for(let i=0;i<5;i++) p.fill(143+i*4,214,3,2,'#9d7969')
    p.fill(103,211,4,8,'#972739');p.v(106,211,8,'#b7927b')
  } else {
    for(let i=0;i<3;i++) {
      p.box(108+i*3,214-i*5,25+i*2,4,['#82566a','#324460','#aa553d'][i])
      p.h(110+i*3,215-i*5,11,'#d59e72')
    }
    p.box(144,213,20,4,'#332538')
    p.dot(162,215,'#91af87')
  }
  if(s.age<2) {
    p.fill(105,186,62,5,'#261525')
    p.fill(110,190,54,2,coal)
    p.bevel(94,130,79,59,coal,4)
    p.bevel(95,131,76,56,p.down(131,56,'#725a62','#32283d','#201727','#453042'),3)
    p.h(99,131,68,'#d08d6e')
    p.h(137,132,27,'#dda777')
    p.v(170,134,49,'#9c6c65')
    p.bevel(98,134,57,50,coal,6)
    p.bevel(99,135,55,47,'#514153',6)
    p.bevel(100,136,53,45,'#24223d',6)
    p.fill(157,135,11,47,'#261625')
    for(let i=0;i<7;i++) p.h(158,136+i*2,9,'#695158')
    for(const y of [155,166]) {
      p.oval(162,y,4,4,coal)
      p.oval(162,y-1,3,3,'#926d5c')
      p.oval(162,y-1,2,2,'#362032')
      p.line(162,y-1,164,y-3,'#e1a46d')
    }
    p.h(159,174,7,'#71545e'); p.h(159,176,7,'#71545e')
    p.fill(160,180,4,2,'#cd4a34')
    p.h(116,185,15,'#b38e84')
    p.v(112,188,3,'#462440')
    // Aerial bent once where it hit the hanging coat.
    p.bevel(119,126,22,4,'#372032')
    p.h(121,126,16,'#945850')
    p.path([126,126,110,98,104,93],ink,2)
    p.path([126,126,110,98,104,93],'#be7a68')
    p.line(132,126,157,83,ink,2)
    p.line(132,126,157,83,'#b48678')
    p.oval(157,83,1,1,'#f4ac72')
    p.oval(104,93,1,1,'#d49163')
  } else {
    p.box(128,174,13,15,'#2e1932')
    p.bevel(111,188,44,3,'#1b1328')
    p.bevel(92,131,83,51,'#100f20',2)
    p.h(94,132,79,'#866275')
    p.fill(95,134,77,44,'#28213c')
    p.poly([105,134,121,134,146,178,130,178],'#91507029')
    p.dot(170,180,'#ed8b43')
  }
  // For years a cable box sat on this shelf. When the screens changed
  // the owners kept the little rotary control and its anti-theft cord.
  p.path([109,196,107,202,106,207,101,210,96,209,93,203,94,185],ink,2)
  p.path([108,196,106,202,105,207,100,210,96,209,93,203,94,185],'#915459')
  p.bevel(106,190,31,11,coal,2)
  p.bevel(107,191,29,9,p.down(191,9,'#a57558','#533946','#2b2534'),2)
  p.h(109,191,24,'#d49d73')
  p.fill(109,193,7,5,'#201629')
  p.h(109,193,7,'#130f22')
  p.h(110,194,5,'#744558')
  p.box(128,194,5,2,'#a45546')
  p.h(128,194,5,'#ffc078')
}

function channels(p:Brush,s:Room) {
  // Indoors the hand gesture timer is shared by the atlas and the selector.
  const elapsed=s.page!==undefined && s.page>=0?s.page:10
  const requested=(s.channel??0)%4
  const channel=elapsed<.2?(requested+3)%4:requested
  const turn=s.reduced?Number(elapsed>=.2):ease((elapsed-.18)/.1)
  const angle=-2.4+(requested-1+turn)*tau/4
  p.oval(122,195,4,4,'#211528')
  p.oval(122,195,3,3,'#d99f67')
  p.oval(122,195,2,2,'#6f4050')
  p.line(122,195,122+3*Math.cos(angle),195+3*Math.sin(angle),'#ffedb1')
  p.dot(110+channel,196,'#8ee0b3')
  const modern=s.age>1
  if (modern && channel===0) return
  const x=101, y=137
  if(modern) {
    p.c.save()
    p.c.translate(-5, -3)
    p.fill(100,137,77,44,'#272135')
    p.c.translate(13,0)
  }
  if(channel===0) {
    const q=screen('forecast',t=>{
      // Cable weather channel showing a line of clouds clearing over the Divide.
      t.bevel(x,y,51,43,t.down(y,43,'#34284f','#7471af','#7bd0db'),5)
      t.fill(103,143,47,1,'#465c9c')
      t.fill(104,139,43,4,'#384780')
      t.h(107,140,15,'#8ebede'); t.h(107,142,9,'#5da4cf')
      t.h(146,141,3,'#ff9b91')
      t.oval(137,154,6,6,'#fece8a');t.oval(137,154,5,5,'#fff1a6')
      t.poly([102,167,108,164,114,168,120,161,136,173,146,165,151,169,151,175,102,175],'#4461a0')
      t.poly([105,175,120,170,137,174,151,172,150,176,105,176],'#384e8a')
      t.h(106,177,39,'#98dcf1')
      t.h(108,178,13,'#a2e7ff')
      t.h(128,178,6,'#a2e7ff')
      t.stamp(106,148,['hhh.hhh.hh','..h.h.h.hh','..h.h.h...','.h..h.h...','.h..hhh...'],{h:'#defdfe'})
    })
    p.c.drawImage(q,96,133)
    const wind=s.reduced?0:round(Math.sin(s.t*.17)*5)
    for (const [u,v] of [[113+wind,156],[120+wind,154],[129+wind,158],[135+wind,159]]) {
      p.oval(u,v,6,3,'#d4f1f7')
      p.oval(u,v+2,6,2,'#a1c7e2')
    }
    p.h(108+wind,161,33,'#c7d9f6')
  } else if (channel===1) {
    p.bevel(x,y,51,43,p.down(y,43,'#75b8c9','#295886','#201d4c'),5)
    const t=s.reduced?0:s.t
    for(let i=0;i<8;i++) {
      const a=107+i*5
      const h=2+Math.sin(i*2+1)*3+4
      p.line(a,176,a+Math.sin(t*.83+i)*2,176-h,i%2?'#357073':'#298290')
    }
    for(let i=0;i<4;i++) {
      const k=(i*6+t*3)%26
      p.dot(112+Math.sin(k*.46)*2,170-k,'#ceffff')
    }
    const fin=round(2+Math.sin(t*5))
    const xx=125+Math.sin(t*.61)*9, yy=157+Math.sin(t*1.5)*3
    p.poly([xx-4,yy,xx-10,yy-fin,xx-10,yy+fin],'#ee7243')
    p.oval(xx,yy,6,4,'#e74a39')
    p.oval(xx+1,yy,5,3,'#ffae45')
    p.v(xx,yy-3,6,'#ffdb6b')
    p.dot(xx+4,yy-1,'#29163d')
  } else if (channel===2) {
    // Late-night local cable shows skiers, even in summer.
    p.bevel(x,y,51,43,p.down(y,43,'#28305b','#876aa4','#f9a96f'),5)
    p.oval(113,149,5,5,'#ffdd91')
    p.poly([102,163,122,147,134,155,149,145,151,165,151,174,102,174],'#494680')
    p.poly([109,158,122,147,129,152,123,151,121,155,121,152],'#beb8d6')
    p.poly([102,156,127,165,151,164,151,175,147,179,106,179,102,175],'#c4dbec')
    const t=s.reduced?.38:(s.t%4.6)/4.6
    const a=108+32*t,b=158+16*t
    p.line(a-6,b-2,a+6,b+2,'#623a55')
    p.line(a-1,b,a+2,b-4,'#241935',2)
    p.line(a,b-5,a+2,b-9,'#e6443c',2)
    p.oval(a+3,b-10,2,2,'#361c41')
    p.line(a-1,b-5,a-5,b-3,'#422145')
    p.h(a-4,b,4,'#fff5e0')
  } else {
    // End of broadcast. A small wandering band of static below the color bars.
    p.bevel(x,y,51,43,'#19182c',5)
    const bars=['#c8cddc','#eec451','#44c9c0','#3c9f74','#aa4c9e','#d3454e','#364aa4']
    for(let i=0;i<7;i++) p.fill(106+6*i,139,6,27,bars[i])
    for(let i=0;i<7;i++) if(i%2===0) p.fill(106+6*i,166,6,5,bars[6-i])
    p.fill(109,172,10,6,'#757199')
    p.fill(119,172,7,6,'#e1d9cb')
    const r=pitch(s.reduced?4:Math.floor(s.t*5))
    for(let i=0;i<33;i++) p.dot(127+18*r(),172+5*r(),'#8489a9')
  }
  if(modern) {
    p.c.restore()
    p.dot(170,180,'#87d06c')
    return
  }
  for(let y=139;y<178;y+=2) p.h(103,y,47,'#1d194d4a')
  if(!s.reduced) {
    const v=(s.t*5.5)%59
    if(v<34) p.fill(104,141+v,45,3,'#e8feff14')
    if(elapsed>=.2 && elapsed<.34) {
      const scan=(elapsed-.2)/.14
      p.fill(104,141,45,34,'#1f1b3a53')
      p.h(105,141+scan*33,43,'#b2d5ffba')
    }
  }
  p.path([103,151,104,144,107,141,113,141],'#f9f4eb86')
  const flutter=s.reduced?0:.035*Math.cos(s.t*3.2)
  p.light(124,158,67,64,['#567efe','#32bbdb','#bd72bd','#df849d'][channel],s.glow*(.56+flutter))
  p.h(104,198,24,'#aebeff96')
}

function lamp(p:Brush,s:Room) {
  p.fill(176,213,50,50,'#231124')
  wood(p,174,215,54,43)
  p.fill(176,247,49,6,'#261425')
  p.fill(174,251,6,14,'#2b1829')
  p.fill(219,251,6,14,'#2b1829')
  p.light(199,264,43,5,'#170f1f',.82,'multiply')
  drawer(p,178,222,46,18)
  wood(p,171,211,60,9)
  p.h(173,211,54,'#ffbe6e')
  p.h(174,212,24,'#b36340')
  // Ceramic foot with the same ochre sprigs as the bedspread.
  p.oval(200,207,13,4,ink)
  p.oval(200,206,12,3,'#bd623b')
  p.h(191,205,17,'#e99c45')
  p.oval(200,195,9,11,'#472235')
  p.oval(200,195,8,10,p.across(192,16,'#883748','#db7844','#ffb15a','#773140'))
  p.cinquefoil(200,195,'#ffd674','#ffa54b','#92422e')
  p.box(197,175,6,12,'#ca753c')
  p.v(201,175,9,'#ffcd5f')
  if(s.shadeOff){
    p.poly([173,175,184,133,217,133,228,175],ink)
    p.poly([174,175,185,134,216,134,227,175],p.across(174,53,'#725171','#885061','#8f4950','#ae6052','#de814c'))
    for(let i=0;i<13;i++){
      p.line(186+i*2.4,135,175+i*4.16,173,'#402b4544')
      p.line(187+i*2.4,135,176+i*4.16,173,'#ffd7c02d')
    }
    p.h(185,134,32,'#c47264')
    p.h(199,131,3,'#ffb580')
    p.oval(200,175,25,3,'#3f263f')
    p.oval(200,175,20,2,'#271c30')
    p.oval(200,176,4,4,'#b98e87')
    p.line(216,134,227,174,'#ffc170')
    return
  }
  const fabric=s.age===1?'#d7572d':'#d36120'
  p.poly([173,175,184,133,217,133,228,175],ink)
  p.poly([174,175,185,134,216,134,227,175],p.down(134,41,fabric,'#ffb534','#ffdc6a','#ffa93b'))
  for (let j=0;j<13;j++) {
    p.line(186+j*2.4,135,175+j*4.16,173,'#9e401958')
    p.line(187+j*2.4,135,176+j*4.16,173,'#ffc55350')
  }
  p.h(184,134,33,'#923229')
  p.h(186,135,29,'#ffbc52')
  p.h(175,173,50,'#ba481c')
  p.oval(200,175,26,3,'#88331e');p.oval(200,175,24,2,'#ffd25c')
  p.oval(200,175,14,2,'#ffef9d')
  p.oval(200,176,4,4,'#fff4be')
  p.oval(200,132,2,2,'#ffc966')
  p.light(200,171,63,59,'#ff8120',.66*s.glow)
  p.light(200,172,39,32,'#ffe05a',.49*s.glow)
}

function bedFrame(p:Brush) {
  p.light(323,267,163,12,'#120b19',1,'multiply')
  p.fill(220,153,12,111,ink)
  p.fill(222,156,8,105,p.across(222,8,'#72322e','#ba6436','#5b242b'))
  p.box(219,156,14,5,'#934a30')
  p.h(219,156,12,'#f7a660')
  p.oval(226,150,7,7,ink)
  p.oval(226,150,6,6,p.across(220,11,'#9c5735','#e69948','#612029'))
  p.oval(224,147,2,1,'#ffd675')
  p.h(220,162,11,'#ffa944')
  p.box(230,164,4,40,'#683032')
  p.v(230,165,35,'#ed9050')
  p.fill(226,222,205,41,'#251326')
  p.fill(225,259,15,10,'#1b1022')
  p.fill(408,259,13,10,'#1e1023')
  wood(p,228,246,199,17)
  p.fill(229,246,197,15,p.down(246,15,'#190e22f0','#190e2200'))
  p.h(265,261,104,'#794145')
}

function quilt(p:Brush,s:Room) {
  // Eight pointed denim blocks alternate with the cinquefoil sewn on a warm ochre square.
  const turquoise=['#288588','#366577','#425269','#3d7d7d'][s.age]
  const rust=['#ba3640','#904344','#984f54','#aa373b'][s.age]
  const motes=pitch(97)
  p.bevel(224,200,206,45,ink,6)
  p.bevel(225,201,204,44,p.down(201,40,'#fee9ad','#e9bb8c','#c87669','#713355'),5)
  p.h(232,201,193,'#ffecc5')
  p.h(226,217,190,'#f5cb9f')
  p.h(226,219,193,'#9d5d62')
  p.v(227,214,26,'#fee4bb')
  p.bevel(246,199,190,54,'#2c1627',6)
  p.bevel(247,200,188,52,'#903844',5)
  p.bevel(247,201,187,48,turquoise,5)
  // Distinct facet on top, rounded seam, deep shadow under the rolled edge.
  p.fill(249,202,181,14,'#5a6880')
  for(let row=0;row<3;row++) {
    const sy=[203,219,239][row],unit=row===0?13:row===1?18:10
    for(let j=0;j<9;j++) {
      const x=253+20*j
      const even=(row+j)%2===0
      p.fill(x-1,sy,20,unit,even?turquoise:rust)
      if (row===2) {
        p.h(x+1,sy+3,15,'#ecab62')
        p.poly([x+2,sy+2,x+10,sy+8,x+17,sy+2],'#39355b')
        continue
      }
      const y=sy+round(unit/2)
      const hh=round(unit/2)-1
      p.poly([x,y,x+8,y-hh,x+17,y,x+8,y+hh],even?'#f2bd7c':'#382642')
      if(even) {
        p.poly([x+2,y,x+8,y-hh+2,x+15,y,x+8,y+hh-2],'#4c2c4e')
        p.cinquefoil(x+8,y,'#fff0bd','#fca94d','#cf653d')
      } else {
        for(const m of [-1,1]) {
          p.path([x+1,y,x+6,y+m*(hh-1),x+11,y+m*(hh-1),x+16,y],'#f3bc6c')
          p.h(x+7,y+m*2,4,'#e99a47')
        }
        p.h(x+5,y,8,'#f6d497')
        p.h(x+7,y,4,turquoise)
        p.dot(x+9,y,'#f9e2a4')
      }
      p.v(x-1,sy,unit,'#44264f98')
      if(row===1) for(let k=1;k<18;k+=3) p.dot(x-1,sy+k,'#d8a26f')
    }
  }
  p.h(250,201,179,'#f7b262')
  p.fill(247,216,187,3,'#612034')
  p.h(247,216,187,'#e4a771');p.h(248,218,185,'#401c3d')
  p.h(247,237,187,'#db8a4f')
  p.h(248,239,185,'#6e2545')
  p.fill(247,202,187,46,p.down(202,46,'#ffaf573c','#ffe68c2d','#240f2948','#280f2f91'))
  p.fill(247,202,187,46,p.across(247,187,'#ffb4375f','#ff9a2800','#250f2635','#670d1f05'))
  for(let i=0;i<460;i++) p.h(249+motes()*182,202+motes()*45,motes()*2+1,motes()<.6?'#1c11333c':'#ffc37937')
  for (const [x,w,h] of [[257,5,22],[290,15,18],[307,4,29],[344,13,19],[368,6,25],[402,12,23],[419,8,28]]) {
    p.poly([x,248,x+1,248-h,x+w,248],p.down(248-h,h,'#180b2300','#3110287d'))
    p.poly([x+1,248-h,x+w,248,x+w+4,248],'#f5a75d33')
  }
  for(let i=0;i<62;i++) {
    const y=248+round(Math.cos(i*.3)*2)+round(motes()*1.8)
    const x=248+i*3
    p.v(x,y,4+motes()*2,'#3c1933')
    p.v(x+1,y,4+motes()*2,'#c4865e')
    p.h(x,y,3,'#e3ae79')
    p.dot(x+2,y,'#4a233d')
  }
  p.h(253,202,172,'#f7c587')
  p.h(427,214,7,'#ffc665')
}

function pillows(p:Brush) {
  for (const [x,y,w] of [[231,182,59],[230,193,63]]) {
    p.poly([x+2,y+9,x-3,y+1,x+8,y+1,x+22,y-4,x+w-6,y-2,x+w+3,y-3,x+w-2,y+6,x+w,y+15,x+6,y+16,x-1,y+17],ink)
    p.poly([x+2,y+8,x-1,y+2,x+9,y+2,x+22,y-3,x+w-6,y-1,x+w+1,y-2,x+w-3,y+7,x+w-2,y+12,x+7,y+14,x+1,y+16],
      p.down(y-2,15,'#ffedbc','#ffd492','#cd7963','#663149'))
    p.path([x+2,y+2,x+7,y+6,x+16,y+5,x+8,y+7,x+1,y+13],'#a86555')
    p.h(x+13,y+3,20,'#ffeab9')
    p.path([x+w-7,y+1,x+w-11,y+5,x+w-16,y+6,x+w-11,y+7,x+w-5,y+10],'#de9568')
    p.h(x+18,y+10,24,'#e4a072')
    p.path([x+3,y+11,x+17,y+8,x+39,y+9,x+w-3,y+6],'#ffe4b5')
    p.light(x+9,y,43,21,'#ffab34',.47)
  }
}

function lowerView(p:Brush) {
  // A row of spruce under the eave ends just above the balcony rail.
  const r=pitch(78421)
  p.fill(369,197,241,7,'#21112b')
  for(const [x,apex,w] of [[406,123,20],[419,158,13],[441,176,9],[504,167,12],[542,134,17],[550,159,8],[559,147,11],[578,112,22]]) {
    p.fill(x-1,apex,2,205-apex,'#21132f')
    for(let y=apex+3;y<203;y+=2) {
      const faded=(y-apex)/(203-apex)
      const h=(.14+.86*faded)*w
      for(const sign of [-1,1]) {
        const len=h*sign*(.54+r()*.6)
        const d=1+r()*4
        const c=r()<.28?'#392444':'#241530'
        p.line(x,y,x+len,y+d,c,2)
        if(sign!==Math.sign(461-x)) continue
        for(let i=0;i<3;i++) {
          const step=r()
          p.h(x+len*step,y-1+d*step,1+r()*2,r()<.7?'#642e47':'#975048')
        }
      }
    }
  }
  p.fill(369,186,240,5,'#20122c')
  p.h(369,186,240,'#af5541')
  p.h(388,186,93,'#e7853f')
  for(let x=389;x<610;x+=32) {
    p.box(x-1,191,4,11,'#372340')
    p.v(x+2,191,12,'#bd6c3e')
  }
}

function windowFrame(p:Brush) {
  p.fill(355,34,269,181,'#170c2572')
  wood(p,361,38,257,174,true)
  p.c.clearRect(369,42,241,161)
  lowerView(p)
  for(const x of [368,487,609]) {
    p.box(x-2,44,5,165,p.across(x-2,4,'#261231','#893c3c','#56253c'))
    p.v(x+2,48,149,'#fb874a')
    p.v(x-2,68,136,'#ffa342')
  }
  p.box(367,79,245,7,'#572239')
  p.h(370,78,235,'#d76545')
  p.h(370,86,237,'#ffaf58')
  p.h(370,84,238,'#2e1530')
  wood(p,355,202,266,9)
  p.h(371,202,227,'#ffd679')
  p.h(370,203,235,'#ff9450')
  p.fill(356,211,264,6,p.down(211,6,'#140c21d0','#110c1800'))
  // Folded-up venetian blinds, with crooked slats and the pull ring.
  p.box(367,39,247,9,'#542137')
  for(let i=0;i<6;i++) {
    p.line(367,44+3*i,611,43+3*i,'#692532',2)
    p.line(367,44+3*i,612,43+3*i,'#f19252')
  }
  p.h(368,62,243,'#30122d')
  for(const x of [426,549]) {
    p.v(x,41,21,'#39162e')
    p.v(x+1,41,20,'#df794e')
  }
  p.v(562,58,51,'#461c39')
  p.v(563,63,44,'#ce6b49')
  p.oval(562,110,3,4,'#271533')
  p.oval(562,110,2,3,'#d56a49')
  p.oval(562,110,1,2,'#592441')
  p.fill(372,87,235,114,p.down(87,114,'#3b16331e','#480f2000','#65112926'))
  p.poly([411,87,432,87,468,201,448,201],'#ffd68e15')
  p.poly([436,87,440,87,476,201,472,201],'#ffd68e17')
  p.poly([514,87,540,87,571,201,544,201],'#ffc98110')
  p.stamp(481,155,['..a..','.ama.','..a..','..a..','mmsmm','sssss','hhhhh'],{a:'#30162b',m:'#f59556',h:'#a74633',s:coal},2)
  p.box(360,32,265,3,'#402134')
  p.h(362,32,262,'#cc7344')
  for(const x of [358,627]) {
    p.oval(x,33,6,5,'#371526')
    p.oval(x,33,5,4,p.down(29,8,'#cd7c40','#8d412d','#3b1d2b'))
    p.h(x-2,30,4,'#ffb869')
  }
  p.h(420,33,107,'#a95c40')
}

const drapes = [plate(70,182),plate(70,182)]
function curtain(p:Brush,side:number,s:Room,air:number) {
  const sign=side===0 ? 1:-1
  const cloth=drapes[side](s.age,t=>{
    const jet=s.age===1
    const hue=jet?['#27263f','#5b5670','#b29b88','#ede1ab','#a8756c','#442940']:
      ['#381528','#89323b','#ca5f4a','#ef974d','#bc4136','#552034']
    const r=pitch(4571+side)
    for(let j=0;j<6;j++) {
      const a=j*11
      const low=171+(j*7+side)%6
      t.box(a+3,4,3,7,'#db9059')
      t.h(a+3,4,3,'#ffc769')
      t.v(a+4,7,5,'#833045')
      t.fill(a,10,11,low-9,t.across(a,11,...hue))
      t.h(a,11,11,'#481b2a')
      t.h(a,13,11,'#ec8551')
      t.v(a+9,17,low-19,'#67304b4d')
      t.h(a,low,11,'#401629')
      for(let k=0;k<50;k++) t.v(a+1+r()*8,16+r()*141,1+r()*8,r()>.5?'#ffdb8530':'#6012292d')
      for(const v of [27,32,low-15,low-10]) {
        t.h(a,v,11,'#ffd67a89')
        t.h(a,v+2,11,'#49193179')
      }
      for(let k=0;k<6;k++) {
        const b=44+k*19+(j%2)*5
        t.stamp(a+3,b,['..h..','.hsh.','h.s.h','.hsh.','..h..'],{h:'#ffe28c78',s:'#71224156'})
      }
      for(let m=1;m<10;m+=3) {
        t.v(a+m,low+1,3+r()*2,'#882c30')
        t.v(a+m+1,low+1,2+r()*3,'#d5844b')
      }
      t.fill(a,14,11,low-18,t.down(14,low-18,'#2b0e2391','#50152314','#ffc05617','#3b102739'))
    }
    t.fill(0,10,66,160,t.across(0,66,...(side?['#ffe19472','#ff805c1c','#29112856']:['#1c132848','#260e2d14','#ffcb636e'])))
    t.v(side ? 1 : 65,14,157,'#ffd585')
    t.v(side ? 0 : 64,14,154,'#ffc262')
  })
  // Fan pressure is concentrated at the hem. The shadow and cloth share the deformation.
  const t=s.reduced?0:s.t
  const wind=s.reduced?0:s.wind
  const x0=side?561:366
  const height=round(182 - air*(side?22:8))
  let begin=0,lastX=x0,lastY=0
  for(let i=0; i<=height;i++) {
    const u=i/height
    const hem=clamp((u-.53)/.47)
    const swell=.5+.5*Math.sin(t*2.7+side-u*3.6)
    const dx=round(-sign*9*Math.sin(u*3.1)**2 + hem*hem*(air*(3+7*swell+7*side)+wind*3))
    const nextX=x0+dx
    if(nextX!==lastX || i===height) {
      const cut=round(182*i/height)
      if(i>begin) p.c.drawImage(cloth,0,lastY,70,cut-lastY,lastX,26+begin,70,i-begin)
      begin=i;lastX=nextX;lastY=cut
    }
  }
}

function airConditioner(p:Brush,s:Room) {
  p.fill(490,211,95,42,'#1d0e22')
  p.bevel(492,211,91,40,p.down(211,40,'#9b6757','#bf8973','#8b6266'),2)
  p.h(494,211,85,'#ffd394')
  p.h(493,213,88,'#dfa473')
  p.v(493,214,33,'#ffc180')
  p.bevel(496,215,83,10,'#361e36')
  p.h(496,215,82,'#432137')
  p.h(496,225,82,'#f1ab83')
  for(let i=0;i<3;i++) {
    p.h(497,217+i*3,81,'#774651')
    p.h(498,216+i*3,79,'#a67664')
  }
  for(let i=0; i<7;i++) p.v(501+12*i,215,9,'#6e4148')
  p.box(497,229,61,18,'#603144','#77414b')
  for(let i=0;i<6;i++) {
    p.h(497,229+i*3,60,'#eaa779')
    p.h(497,230+i*3,60,'#a87360')
  }
  p.v(519,229,17,'#bf8768');p.v(540,229,17,'#b07261')
  p.box(562,229,16,18,'#995967','#733543')
  if(s.age<2) {
    for(const x of [566,574]) {
      p.oval(x,235,3,4,'#3b1e35')
      p.oval(x,234,3,3,p.down(231,6,'#ffe0a1','#be9475','#77495a'))
      p.line(x,234,x+1,232,'#5d2941')
    }
  } else {
    p.box(564,231,12,7,'#201934')
    p.stamp(566,232,['hh.hhh','.h.h.h','.h.h.h','.h.hhh'],{h:'#62cfbe'})
  }
  p.h(564,241,10,'#693545')
  p.h(565,243,6,'#542c45')
  p.h(495,249,82,'#6b4455')
  p.light(538,247,87,13,'#231126',.4,'multiply')
}

function iceAndCups(p:Brush) {
  wood(p,430,211,58,50)
  wood(p,426,207,62,7)
  p.h(429,207,58,'#ffc375')
  drawer(p,434,217,50,15)
  p.box(435,236,48,22,'#281328')
  for (let i=0; i<2; i++) {
    p.bevel(440+i,246-i*7,36+i*2,8,p.down(245-i*7,8,'#ffc384','#ed8c65','#854657'),3)
    p.v(445,247-i*7,5,'#f4b381')
    p.v(447,247-i*7,5,'#a44c55')
    p.h(471,250-i*7,4,'#874757')
  }
  p.light(461,261,45,6,'#150e20',.7,'multiply')
}

function bucket(p:Brush) {
  p.oval(451,205,22,3,'#2b1738')
  // A chip in the pressed blue ice bucket and a white hotel liner.
  p.poly([432,177,466,177,463,204,459,206,438,206,434,202],ink)
  p.poly([433,178,465,178,462,203,458,205,439,205,435,202],p.across(433,32,'#48829a','#98d7dd','#9dc9d7','#737ca7','#3a405d'))
  p.oval(449,180,17,4,'#405073')
  p.oval(449,179,16,4,'#c3f5eb')
  p.oval(449,179,14,3,'#679bbb')
  p.poly([433,179,434,174,437,176,441,171,446,177,454,174,459,175,464,170,464,180,461,181,460,186,455,181,448,183,440,181,438,185],
    '#f6eada')
  p.poly([441,178,444,172,450,174,454,178,453,181,446,182],'#a5cfe4')
  p.h(447,174,4,'#fff9eb')
  p.v(438,187,12,'#d8f7df')
  p.h(440,202,10,'#95e6e6')
  p.cinquefoil(450,191,'#e9ebc1','#95d1d5','#5587ac')
  p.oval(475,205,8,2,'#462347')
  p.poly([469,186,482,186,480,205,471,205],p.across(469,13,'#a47972','#ffddb6','#cb9080','#9f6772'))
  p.h(469,186,13,'#fff2bc')
  p.h(470,189,11,'#943e54')
  p.h(470,191,11,'#a64c58')
  p.h(473,201,6,'#ffd5ad')
}

function chain(p:Brush,s:Room) {
  const q=s.pull??0, loose=Math.max(0,(q-.56)*1.08)
  const d=ease((q-.32)/.17)*(1-ease(loose/.091))
  const x=188+(s.reduced?0:round(3.4*Math.sin(18*loose)*Math.exp(-5*loose)))
  const y=194+round(d*10)
  p.line(188,177,x,y,'#754341')
  for(let i=0;i<y-177;i+=2)
    p.dot(188+round((x-188)*i/(y-177)),177+i,s.shadeOff?'#ffbe8a':'#ffac52')
  p.oval(x,y,1,2,s.shadeOff?'#ffc794':'#ffe080')
  p.dot(x,y-1,'#fff4d1')
}

function tongs(p:Brush,s:Room) {
  const t=s.ice??-1
  const tap=t>=0&&t<.6?Math.sin(47*t)*Math.exp(-t*7):0
  const knock=(q:number)=>q>.76?Math.sin((q-.76)*43)*Math.exp(-10*(q-.76)):0
  const shock=s.reduced?0:tap+.34*knock(s.bounce)+.19*knock(s.otherBounce??0)
  const dx=round(6*shock), dy=round(shock*3), lift=round(3*Math.abs(shock))
  p.path([434,188,434,195,441,200-lift,454,201-lift,463,195,463,188],'#315679')
  p.path([434,187,434,194,441,199-lift,454,200-lift,463,194,463,187],'#abe6de')
  p.fill(434,186,2,3,'#4e6587')
  // The joined end turns about the trapped end. A cube rocks into
  // sunlight, then drops back under the crinkled liner.
  p.line(454,174,467+dx,158+dy,'#3a3956',2)
  p.line(454,174,467+dx,158+dy,'#fee5ba')
  p.line(451,178,462+dx,157+dy,'#354161',2)
  p.line(452,177,462+dx,157+dy,'#ffd997')
  p.line(462+dx,157+dy,467+dx,158+dy,'#ffe8ad')
  if(t>=0&&t<.36){
    const x=444+round(2*shock), y=174-lift
    p.poly([x,y+5,x,y,x+5,y-2,x+8,y,x+8,y+5,x+3,y+6],'#b2e9ed')
    p.line(x,y,x+5,y-2,'#fffee3')
    p.line(x+3,y+5,x+7,y+2,'#87b1da')
    p.v(x+3,y+1,4,'#fffbd8')
  }
}

function reflections(p:Brush,s:Room) {
  const elapsed=s.page??10
  const channel=((s.channel??0)+(elapsed>=0&&elapsed<.2?3:0))%4
  const c=p.c
  c.save()
  c.globalCompositeOperation='multiply'
  p.fill(0,0,640,360,p.across(0,640,'#685895','#6e5d9b','#875689','#aa7396','#fff8f0','#ffebdc','#bc87ac'))
  c.restore()
  p.fill(0,0,384,360,p.across(0,384,'#19153a64','#2d1f501d','#24144346','#180f3600'))
  if(channel===0&&s.age>1)return
  const hue=['#578bfe','#45cdde','#ca80d4','#ffc5ab'][channel]
  const pulse=s.glow*(s.reduced?.88:.91+.051*Math.sin(s.t*3.1)+.036*Math.sin(s.t*5.9))
  p.light(125,157,137,147,hue,.34*pulse)
  p.light(144,280,90,13,hue,.19*pulse)
  p.light(127,157,43,39,hue,.22*pulse)
  p.light(201,147,40,72,hue,.21*pulse)
}

function luggage(p:Brush,s:Room) {
  p.light(602,269,60,12,'#110e1a',.9,'multiply')
  p.path([593,216,593,208,596,205,608,205,609,207,609,216],ink,4)
  p.path([594,216,594,208,596,206,607,206,610,208,610,216],'#bc795a')
  p.bevel(574,214,55,56,coal,6)
  p.bevel(576,215,51,53,p.down(215,53,'#99513c','#5e2d36','#361c2f'),5)
  p.h(581,215,41,'#ffb05b');p.h(583,217,32,'#c66844')
  p.v(576,221,39,'#e17149')
  for(const x of [584,615]) {
    p.fill(x,216,5,51,'#34162a')
    p.v(x,218,43,'#ac6444')
    p.box(x-1,222,7,6,'#8d4a3f')
    p.h(x,222,6,'#ffd483')
    p.h(x,226,6,'#c97b43')
    p.v(x+4,223,3,'#ee9458')
    p.bevel(x-2,266,9,5,'#251527')
  }
  p.box(590,231,21,16,'#b87551','#753849')
  p.fill(591,232,19,13,'#e3924c')
  p.oval(603,236,3,3,'#ffe98d')
  p.poly([591,244,598,236,603,241,606,239,610,242,610,245,591,245],'#40395c')
  p.h(593,245,15,'#e6af6f')
  if(s.age===0) {
    p.path([603,209,610,222,615,230],'#ffb543')
    p.box(609,228,10,17,'#3b898a','#381f35')
    p.fill(610,231,8,10,'#e8cc9b')
    p.h(612,233,5,'#90554d')
    p.h(611,235,6,'#94645e')
    p.h(612,237,4,'#73384b')
  } else {
    p.box(584,202,34,11,'#36213a')
    p.bevel(582,201,39,12,p.down(201,13,'#e57954','#a43545','#651b33'))
    p.h(588,203,29,'#ffae62')
    for(let j=0;j<4;j++) p.h(617,209+j*2,5+j,'#cd4b53')
  }
}

/** The springs dip under her feet and lift the much lighter rabbit a fraction later. */
function bounce(p:Brush,s:Room) {
  const u=s.bounce,v=s.otherBounce??0
  const compression=mainSpring(s),other=farSpring(s)
  const image=bedding(s.age,t=>quilt(t,s))
  const wobble = (x:number) => sag(x,compression,other)
  if (Math.abs(compression)+Math.abs(other) < .49) p.c.drawImage(image,201,191)
  else {
    let from=0, dy=0
    for(let x=0;x<=image.width;x++) {
      const next=wobble(201+x)
      if(next!==dy || x===image.width) {
        p.c.drawImage(image,from,0,x-from,image.height,201+from,191+dy,x-from,image.height)
        from=x;dy=next
      }
    }
  }
  pillows(p)
  quiltRabbit(p,s,wobble)
  if(u>0 || s.onBed) {
    p.oval(hit,mattress+wobble(hit),25-round(flight(u)*12),3,`rgba(61,18,38,${.53-flight(u)*.32})`)
  }
  if(v>0 || s.otherOnBed) {
    p.oval(otherHit,mattress+wobble(otherHit),19-round(flight(v)*10),3,`rgba(61,18,38,${.5-flight(v)*.31})`)
  }
}

function sunset(p:Brush,s:Room,air:number) {
  const sun=1-s.night
  const r=pitch(51)
  p.fill(0,0,640,360,p.across(0,640,'#100a2364','#190c1f00','#200f2200','#28152e00','#14092052'))
  p.fill(0,0,640,64,p.down(0,64,'#0b0b17cf','#170d2100'))
  p.fill(0,266,640,94,p.down(266,94,'#22193900','#120c239c'))
  p.c.save()
  p.c.globalAlpha=s.night*.43
  p.fill(0,0,640,360,p.across(0,640,'#2519424d','#35164d00','#31174754','#120d43'))
  p.c.restore()
  if(sun>.05) {
    p.c.save()
    p.c.globalAlpha=sun*(s.glow*.72+.28)
    p.poly([428,103,503,109,316,271,97,291],p.grad(459,105,-196,168,'#ffc84942','#ff8d4915','#ff855000'))
    p.poly([461,114,518,129,488,271,378,267],p.grad(477,115,-63,149,'#ffb63730','#ff985019','#ed712600'))
    p.light(473,120,116,93,'#ff8b26',.46)
    p.light(478,125,42,46,'#ffc843',.37)
    p.light(438,202,66,16,'#ff9235',.4)
    p.c.restore()
  }
  // A handful of motes trace the real current between the AC and the window.
  const time=s.reduced?0:s.t
  for(let i=0; i<24; i++) {
    const z=.3+r()*.7
    const u=r()*230
    const v=(r()*219 + time*2*z + 6*air*Math.sin(i+.8*time))%219
    const x=335+u-26*Math.sin(z*i+time*.2)*z+15*air*Math.sin(z*3+time*.45)
    const y=43+v
    if (x<383 || y<185 || x>474) {
      p.c.globalAlpha=Math.max(0,Math.sin(i+time*.65))*.74*sun*z
      p.dot(x,y,'#ffeeb7')
    }
  }
  p.c.globalAlpha=1
}

// The same little high A you can hear under the rattle. An uneven face
// of the ice catches the light from the window. When the cube tips, the
// reflection crosses a few inches of wallpaper and settles back down.
function throughIce(p:Brush,s:Room) {
  const held=ease(s.sustain*1.12)
  if(held<.002)return
  const t=Math.max(0,s.ice??10)
  const ring=ease(t/.14)*ease((2.35-t)/2.15)
  const kick=s.reduced?0:ease(t/.1)*Math.exp(-2.2*t)*Math.sin(9.7*t)
  const x=s.reduced?320:round(320+ring*9+19*kick)
  const y=s.reduced?128:round(128-ring*18-11*kick)
  const c=p.c
  const warm=1-s.night*.7
  const level=held*(.65+.35*warm)*(s.reduced?.79+.21*ring:1)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=level
  p.light(446,175,23,19,'#8deaff',s.glow*(.57+.24*ring))
  p.v(448,168,13,'#a1d5ee')
  p.h(441,173,15,'#fffcbe')
  p.h(445,172,6,'#fffbdc')
  p.dot(439,174,'#ffc77e')
  p.dot(451,169,'#ddfeff')
  p.light(x,y,40,23,warm>.54?'#ffac5f':'#5faeff',s.glow*.31)
  // A sharp edge broken by a chip. The interior spreads out towards blue.
  for(let i=-17;i<17;i++){
    const u=(i+17)/34
    const a=Math.sin(Math.PI*u)
    const edge=y+round(.019*i*i-.37*i-(s.reduced?0:2*ring)+(i>6?2:0))
    const w=round(4*a+(s.reduced?0:ring*4*u)+1)
    const hot=i===4||i===5||i===-9
    c.globalAlpha=level*a*(hot?.9:i===-6?.24:.48+.18*ring)
    p.v(x+i,edge-2,2,'#f96137')
    p.v(x+i,edge,w,'#ffbe4f')
    p.v(x+i,edge+w,2,'#57f4ce')
    p.v(x+i,edge+w+2,2,'#598aff')
    p.dot(x+i,edge+w+4,'#b777d0')
    if(i<7)p.dot(x+i,edge+1,'#fffbb9')
  }
  c.globalAlpha=level*(.44+.25*ring)
  p.path([x+7,y-10,x+13,y-11,x+17,y-10],'#ffb659')
  p.h(x+10,y-10,4,'#dbeaff')
  p.path([x-21,y+5,x-18,y+1,x-14,y-1],'#7cafec')
  p.dot(x-4,y+11,'#e6fcc7')
  p.h(x-2,y+10,2,'#ffcb74')
  c.restore()
}

export function motel(ctx:Ctx,s:Room) {
  const p=new Brush(ctx)
  ctx.save()
  ctx.beginPath()
  ctx.rect(364,38,251,168)
  ctx.clip()
  ctx.translate(28,-57)
  p.fill(335,95,263,169,p.down(172,86,'#965275','#201632'))
  drawValley(ctx,{...s,place:'motel',camera:1024,shift:0})
  ctx.restore()
  ctx.drawImage((s.shadeOff?unlit:shell)(s.age*2+s.glow,base=>{
    wallpaperAndFloor(base,s)
    door(base,s)
    base.c.save()
    base.c.translate(-51,0)
    mountains(base)
    base.c.restore()
    base.light(331,129,72,92,'#ffa341',.28)
    windowFrame(base)
    television(base,s)
    lamp(base,s)
    bedFrame(base)
    airConditioner(base,s)
    iceAndCups(base)
  }),0,0)
  const clock=s.t%26
  const air=s.reduced?0:ease((clock-1.5)/1.9)*ease((15-clock)/2)
  p.fill(564,245,2,1,air>.6?'#c1ff9b':'#581e37')
  // Metal vanes tip up first. The fabric follows as pressure builds.
  if(air>.12) {
    const lift=round(air*(1.65+.55*Math.sin(clock*.96)))
    for(let j=0;j<3;j++) {
      const y=218+j*3
      p.h(497,y,80,'#4a2541')
      for(let x=502;x<575;x+=12) {
        p.h(x,y-lift,10,'#ce9170')
        p.h(x+1,y-lift,4,'#eba771')
      }
    }
  }
  chain(p,s)
  channels(p,s)
  curtain(p,0,s,air)
  curtain(p,1,s,air)
  ctx.drawImage(table(0,bucket),424,151)
  tongs(p,s)
  luggage(p,s)
  bounce(p,s)
  if(s.shadeOff)reflections(p,s)
  sunset(p,s,air)
  throughIce(p,s)
}
