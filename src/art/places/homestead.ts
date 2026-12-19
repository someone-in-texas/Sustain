import type { Room } from '../types'
import { Brush, clamp, ease, pitch, round, stagedPlate, ink } from './pixels'

// The near window and the little tree on the right are visible to the
// naked eye too. Keep them on the same sides of the house in both views.
const kitchen=81, treeFoot=158, shore=136, uphill=-4
const gold='#ffdc85'

function pine(p:Brush,x:number,y:number,h:number,near=false) {
  const r=pitch(x*97+y*69)
  const trunk=near?'#17122b':'#30203b'
  const low=near?'#26152e':'#4d2847'
  const rim=near?'#9d4c52':'#8d495a'
  p.v(x,y-h,h,trunk)
  const sun=x<90?1:-1
  for(let j=2;j<h-1;j++) {
    const w=round(j*(.105+r()*.145))
    p.h(x-w,y-h+j,2*w+1,trunk)
    if(r()>.59) p.h(x-w+1,y-h+j,w+1,low)
    if(r()>.54) p.h(x+sun*w,y-h+j,1+r()*2,r()>.36?rim:low)
  }
}

/** One cluster of turned leaves, lit at the crown, coolest underneath. */
function leaves(p:Brush,x:number,y:number,w:number,h:number,r:()=>number,autumn:boolean) {
  const colors=autumn
    ? ['#4b1c32','#782737','#bb4430','#ee7130','#ffae47','#ffdb72']
    : ['#221632','#492538','#723d3f','#9a4d3d','#d68038','#ffae43']
  p.oval(x,y+1,w,h,colors[0])
  p.oval(x-1,y-1,w-1,h-1,colors[1])
  p.oval(x-w*.14,y-h*.41,w*.73,h*.62,colors[2])
  for(let n=0;n<w*h*.64;n++) {
    const u=r()*2-1,v=(r()*2-1)*Math.sqrt(1-u*u)
    const a=x+w*u,b=y+h*v
    const l=clamp(round(1.4-v*2.5-u*.8+(r()-.4)*2.86),0,5)
    p.h(a,b,1+r()*2,colors[l])
    if(l>2&&n%2===0)p.dot(a+1,b+1,colors[l-2])
  }
}

function* upland(p:Brush) {
  const r=pitch(41109)
  p.poly([0,44,56,71,78,78,128,71,200,42,200,135,0,135],
    p.down(59,73,'#493361','#371e3b','#221c39'))
  for(let i=0;i<111;i++) {
    const x=round(r()*200), y=round(86-.304*Math.abs(95-x)+r()*16)
    pine(p,x,y,round(8+r()*15))
    if(i===53)yield
  }
  p.poly([0,92,37,86,106,91,141,86,171,77,200,75,200,134,0,134],
    p.down(84,49,'#411f3c','#8b4240','#481f2d'))
  for(let i=0;i<24;i++){
    const x=round(8+r()*186),y=round(86+r()*29)
    leaves(p,x,y,3+r()*5,3+r()*5,r,false)
  }
  yield
  // A small opening in the spruces. The trunks close in on both edges of the glass.
  for(let i=0;i<24;i++) {
    const x=i%2?round(r()*51):round(173+r()*30),y=round(94+r()*25)
    pine(p,x,y,round(24+r()*28+Math.max(0,Math.abs(103-x)-61)*.71),true)
    if(i===11)yield
  }
  p.poly([0,121,34,106,49,108,72,103,140,105,171,110,200,119,200,140,0,140],
    p.down(105,32,'#36182f','#90483d','#492233','#33192b'))
  for(let i=0;i<316;i++) {
    const x=r()*200,y=112+r()*19
    p.h(x,y,1+r()*6,r()>.47?'#ff974738':'#25153070')
  }
  // Weathered boards, then the footpath to the two stones at the water.
  for(const x of [15,126]) {
    const end=x+42
    p.h(x,108,42,'#b66544')
    p.h(x,109,42,'#431931')
    p.h(x,112,42,'#74323b')
    for(let u=x;u<end;u+=9) {
      p.fill(u,105,2,11,'#2d1630')
      p.v(u,105,7,'#a75341')
      p.h(u,105,2,'#e8975d')
    }
  }
  p.oval(91,118,48,4,'#261127')
  p.path([110,121,112,124,110,126,91,129,88,131,93,134],'#60313b',5)
  p.path([111,121,113,124,111,126,92,129,89,131,94,134],'#bd6740',3)
  p.path([112,122,114,124,111,126,92,129,89,131],'#ee9a50')
  for(const [x,y,n] of [[110,123,5],[106,126,5],[97,128,6],[89,130,4],[92,133,3]]) {
    p.h(x,y,n,'#98474a')
    p.h(x,y-1,n-1,'#ffd277')
  }
}

function bank(p:Brush) {
  const r=pitch(5608)
  p.fill(0,shore,200,200-shore,p.down(shore,62,'#302344','#3c3972','#452758','#222044'))
  for(let i=0;i<170;i++) {
    const x=round(r()*200),y=round(shore-3+2.4*Math.sin(x*.115)+r()*3)
    p.oval(x,y,2+r()*2,1+r(),'#261931')
    p.h(x-1,y+2,3+r()*5,r()>.8?'#92515f':'#1b1a38')
    p.h(x-2,y-1,2+r()*3,r()>.5?'#613647':'#462037')
    if(i%5===0)p.h(x,y-1,1+r()*2,'#d57241')
  }
  for(const [x,y,n] of [[93,134,10],[97,136,8],[90,137,6],[80,135,5],[63,133,7]]) {
    p.oval(x,y+1,n*.67,2,'#20172d')
    p.h(x-3,y,n,'#875252')
    p.h(x-2,y-1,n*.62,'#d27e53')
  }
}

function garden(p:Brush,age:number) {
  const r=pitch(2704)
  for(const [x,y,w,h] of [[29,126,22,12],[56,124,17,9],[75,121,17,7],[139,125,20,9],[170,128,16,13]]) {
    p.oval(x,y,w,2,'#21142c')
    for(let i=0;i<w*2;i++) {
      const a=x+(r()-.5)*w*1.48
      const b=y-h*(.23+r()*.71)
      const u=(r()-.52)*5
      p.line(a,y,a+u,b,i%2?'#532739':'#2c1633')
      if(i%2===0)p.h(a+u,b,1+r()*2,'#ad5738')
      if(i%3===0){
        p.oval(a+u,b,1,1,'#6a2d30')
        p.h(a+u,b-1,1+r(),i%2?'#ffb43b':age===2?'#fc7d74':'#fd713a')
        p.dot(a+u,b-2,i%2?'#ffe478':'#ffb660')
      }
    }
  }
}

// Fluted flower box in front of the kitchen sill, among the dahlias.
function flowerBox(p:Brush,age:number) {
  const r=pitch(867)
  if(age>0){
    p.box(67,109,28,4,'#863838')
    p.h(67,109,28,'#ffbd66')
    p.h(68,111,22,'#b45031')
    for(let j=0;j<23;j++) {
      const a=67+r()*26,b=109-r()*4
      p.oval(a,b,2,1,'#813237')
      p.h(a,b-1,2,r()>.5?'#ffdb5f':'#ff6553')
      if(j%2===0)p.dot(a,b-2,'#fff19a')
    }
  }
}

function cottage(p:Brush,age:number) {
  // Clapboards under the west eave, seen slightly from one side.
  p.fill(60,77,70,42,'#241029')
  p.fill(61,79,40,36,p.across(61,40,'#924433','#c65c37','#823339'))
  for(let y=80;y<116;y+=3) {
    p.h(61,y,39,'#6f2830')
    p.h(62,y+1,37,'#df7641')
    p.h(95,y+1,6,'#a84133')
  }
  for(const x of [60,98]) {
    p.fill(x,79,3,36,'#702434')
    p.v(x+1,81,33,'#fcac60')
  }
  p.h(60,115,42,'#351631')
  p.h(61,117,22,'#7c3840')
  p.h(85,117,15,'#8f4547')
  p.box(101,79,27,37,'#582039')
  for(let y=79;y<115;y+=3) {
    p.h(102,y,26,'#30152a')
    p.h(102,y+1,25,'#7e3137')
  }
  // The deep porch gets glazed between visits, but the same kitchen
  // stays bright to its left.
  p.box(105,88,12,26,'#a23b32')
  p.h(105,89,11,'#fe8850')
  p.box(107,92,8,11,p.down(92,11,'#cc452b','#ffbc53','#ffde7c'),'#692333')
  p.v(110,92,11,'#ab4d31')
  p.h(107,95,8,'#99412a')
  p.box(106,106,9,7,'#8e2b30','#6e2334')
  p.dot(114,106,'#ffdc8c')
  if(age>=2) {
    p.box(119,90,10,16,p.down(90,16,'#e0602c','#febe55','#ff992d'),'#35122e')
    p.h(119,95,10,'#80352c')
    p.v(123,90,16,'#713134')
    p.fill(124,101,4,5,'#97412c')
    p.h(120,107,8,'#e79148')
  } else {
    p.box(120,93,6,8,'#53263a')
    p.h(120,95,5,'#cb7040')
    if(age===1){
      p.line(124,85,121,94,'#df9b65')
      p.line(124,85,127,94,'#db8653')
      p.oval(124,95,4,2,'#39808a')
      p.h(120,94,8,'#71cac4')
      p.h(122,96,4,'#416890')
      for(const [x,y] of [[121,92],[125,92],[127,91],[119,94]]) {
        p.oval(x,y,1,1,'#cf384d')
        p.h(x,y-1,2,'#ffb655')
      }
    }
  }
  for(const x of [100,129]) {
    p.fill(x,80,3,37,'#27152c')
    p.v(x+1,82,33,'#d3743d')
    p.v(x,102,13,'#873435')
    p.line(x+1,91,x+(x===100?9:-7),83,'#873938',2)
    p.line(x+1,91,x+(x===100?9:-7),83,'#f3944f')
  }
  p.h(117,108,13,'#f39a4b')
  for(let x=118;x<130;x+=3)p.v(x,109,6,'#ac4e31')
  for(const [y,w] of [[115,14],[117,17],[119,21]]) {
    p.fill(111-w/2,y,w,2,'#591c2b')
    p.h(111-w/2,y,w,'#e3793d')
  }
  p.fill(99,79,34,5,'#30142b')
  p.h(100,84,32,'#aa4835')
  p.h(101,81,32,'#592034')
  p.h(104,80,30,'#ff9346')
  // Substantial brick chimney. The right side meets the sloping roof.
  p.box(109,43,10,26,'#642436')
  for(let y=44;y<66;y+=3) {
    p.h(109,y,10,'#40162b')
    p.h(109,y+1,7,'#a64a36')
    p.v(111+y%2*3,y+1,2,'#78243a')
  }
  p.v(109,43,11,'#db723c')
  p.box(107,41,14,3,'#703238')
  p.h(107,41,14,'#ffb35c')
  p.h(108,43,12,'#8f2931')
  const slate=age===3
  const roof=[80,44,115,51,139,80,104,79]
  p.poly(roof,ink)
  p.poly([81,46,114,52,137,78,102,77],
    p.down(45,33,...(slate?['#a0ccd9','#557ba5','#273960']:['#cf5032','#912737','#56203a'])))
  if(slate) {
    for(let x=86;x<=114;x+=6) {
      const y=46+(x-81)*.18
      p.line(x,y,x+22,77,'#202541',2)
      p.line(x,y,x+22,77,'#c3edf2')
    }
  } else {
    const r=pitch(8389)
    for(let j=0;j<9;j++) {
      const x=84+j*2.42,y=48+3*j
      p.line(x,y,x+29,y+4,'#5c1f32')
      for(let i=0;i<5;i++) {
        const u=r()*28
        p.h(x+u,y+u*.13+1,1+r()*5,r()>.56?'#b03a34':'#7a2432')
      }
    }
  }
  p.line(81,44,115,51,slate?'#e5fbf1':'#ff9854')
  p.line(115,51,138,79,slate?'#bfd6ec':'#ca5736')
  p.h(102,79,37,slate?'#93c3d5':'#f08a46')
  // Overhanging front bargeboards and an attic window.
  p.poly([53,82,81,44,109,82],'#33152b')
  p.poly([57,81,81,50,105,81],p.down(51,30,'#953436','#d26a37','#873136'))
  for(let y=57;y<81;y+=3) {
    const w=round((y-53)*.75)
    p.h(81-w,y,2*w+1,'#763034')
    p.h(81-w,y+1,2*w+1,'#d57440')
  }
  p.path([54,81,81,44,108,81],'#2e1227',3)
  p.path([53,81,81,43,109,81],slate?'#abd9e2':'#e26835',2)
  p.path([52,81,81,42,110,81],slate?'#fff7c8':'#ffbd6b')
  p.path([58,81,81,52,104,81],'#ffab59')
  p.h(60,80,42,'#662030')
  p.h(61,81,40,'#e28143')
  p.oval(81,67,7,7,'#6a1f30')
  p.oval(81,67,6,6,'#ea8446')
  p.oval(81,67,5,5,'#3b1530')
  p.oval(81,67,4,4,p.down(63,8,'#ef7631','#fff1a3','#ffa931'))
  p.v(81,63,9,'#8d382e')
  p.h(77,67,9,'#96452d')
  p.box(66,85,30,24,'#763039')
  p.box(67,86,28,22,'#ffb151','#ee7d3c')
  p.h(66,109,30,'#ffc46a')
  p.fill(67,110,28,2,'#552232')
  p.h(67,112,28,'#b74f38')
}

// The clothesline and the nesting box are on this side of the garden,
// down by the water. A pool of shade under the hedge separates the red
// wool and the two pale ropes from the sunlit fence further uphill.
function hedge(p:Brush,x:number,y:number,w:number,h:number) {
  const r=pitch(x*67)
  p.oval(x,y,w,h,p.down(y-h,h*1.9,'#301934','#17122a','#24142c'))
  for(let j=0;j<29;j++) {
    const a=j*Math.PI*2/29,depth=.84+.09*r()
    const u=x+Math.cos(a)*w*depth,v=y+Math.sin(a)*h*depth
    p.oval(u,v,2+r()*3,2+r()*2,'#21142d')
    if(j%3===1)p.h(u-1,v-2,2+r()*2,'#4a2340')
    if(j>15)p.h(u-2,v-3,1+r()*4,j%2?'#572336':'#8a393d')
  }
  for(let i=0;i<69;i++){
    const u=x+(r()-.5)*w*1.7,v=y+(r()-.5)*h*1.68
    p.h(u,v,1+r()*3,r()>.42?'#351631':'#1b122c')
    if(i%9===0)p.h(u,v-1,1+r()*2,'#613145')
  }
}

const limb=[166,122,164,104,166,91,163,78,157,68,151,65]
function tree(p:Brush,age:number) {
  const r=pitch(9163)
  p.oval(treeFoot+(age?5:-3),119,7+age*3,2,'#3a1d33')
  p.light(155,95,19,29,'#ff9639',.22)
  if(age===0) {
    p.v(153,95,24,'#401532')
    p.v(154,96,23,'#e38145')
    p.line(158,118,157,89,'#f3813c')
    p.line(158,110,166,101,'#813639')
    p.path([158,103,153,98,149,97],'#9b4635')
    for(const [x,y,w] of [[164,100,4],[151,96,5],[160,95,5],[156,89,5],[162,88,3]])leaves(p,x,y,w,w-1,r,false)
    p.h(153,107,6,'#ff8a53')
    p.h(154,108,6,'#d6263b')
    for(const [a,b] of [[150,94],[155,88],[161,88],[164,98]]) {
      p.h(a,b,3,'#ffcc50')
      p.h(a+2,b+1,2,'#f68536')
    }
    return
  }
  const mature=age>1,w=age===1?2:age===2?4:6
  hedge(p,153,105,18,18)
  p.path(limb,'#21102a',w)
  p.path(limb,'#733338',Math.ceil(w*.58))
  p.path([166,119,164,104,166,91,163,78,157,68],'#e28147')
  p.v(165,103,6,'#ae5238')
  p.h(160,119,4,'#ef8b46')
  p.path([157,121,164,115,169,118,175,121],'#6b2c31',2)
  if(mature) {
    // One low limb beneath the leaves bears a real hanging plank.
    p.path([165,86,158,79,139,77,134,74,130,66],'#200e23',5)
    p.path([166,88,158,80,139,78,134,74,130,67],'#793236',3)
    p.path([165,86,158,78,139,76,134,72,130,65],'#ffc16a')
    p.path([166,87,157,82,148,80,138,79],'#451731')
    p.path([149,77,144,74,138,70],'#6e2c30',2)
    p.path([166,92,171,85,172,76,178,70],'#321330',3)
    p.path([166,92,171,84,172,75,177,70],'#a45037')
  }
  for(let j=0;j<17;j++) {
    const x=155+(r()-.45)*(16+age*10),y=81-age*10+(r()-.5)*(14+age*7)
    p.line(162,79,x,y,'#452033',2)
    p.line(162,78,x,y,'#8e4339')
  }
  if(age===1) {
    p.path([164,97,156,91,150,81],'#38172d',2)
    p.path([166,94,172,89,177,76],'#34172d',2)
  }
  // Open on the left, to give a clear silhouette to the rope and seat.
  for(const [x,y,radius] of [
    [145,69,8],[153,69,8],[165,74,7],[172,68,8],[160,63,12],[141,62,10],[164,56,10],
    [175,57,11],[149,55,10],[138,55,8],[152,45,10],[172,46,9],[164,44,12],[150,40,7],
  ]){
    const a=age===1?.64:age===2?.86:1
    const u=155+(x-155)*a,v=80+(y-80)*a
    const reach=radius*a
    leaves(p,u,v,reach,reach*.79,r,true)
    for(let i=0;i<5;i++) {
      const t=i*.5+.2
      const q=u-Math.sin(t)*reach,h=v-Math.cos(t)*reach*.7
      p.h(q,h,1+r()*3,t<1.5?'#ffb545':'#cb5436')
      p.h(q+1,h+1,1+r()*2,'#e36c35')
    }
  }
}

// A single dark entrance, a little perch and the overhang of the folded
// metal roof are the important shapes, even on a 390px portrait screen.
function birdhouse(p:Brush) {
  // The box is on a post closer than the porch, turned slightly toward
  // the water. The spare blue paint came from the hanging planter.
  p.box(149,118,6,20,'#512133')
  p.fill(149,123,3,13,'#aa4934')
  p.v(150,122,9,'#ffb15a')
  p.v(151,127,8,'#7c3337')
  p.v(154,122,13,'#301333')
  p.path([144,119,149,125,153,126],'#35122a',2)
  p.line(144,119,149,124,'#ec8241')
  p.line(154,125,160,118,'#6f2a33',2)
  p.poly([140,98,148,89,157,98,157,118,140,118],'#311128')
  p.poly([141,99,148,91,156,99,156,117,141,117],p.down(93,24,'#cc622d','#ffe67d','#ffb745'))
  p.poly([156,97,163,95,163,114,156,118],'#a84331')
  p.h(141,99,15,'#f5a441')
  p.v(141,100,16,'#ffe78d')
  p.v(155,100,17,'#f18938')
  p.v(157,101,14,'#d66638')
  p.v(160,97,12,'#703037')
  p.v(161,108,5,'#8b3031')
  p.v(163,100,13,'#2d122e')
  p.h(142,113,5,'#f97027')
  p.h(151,112,3,'#e27c31')
  p.v(143,101,6,'#f7a141')
  p.dot(143,114,'#9c552e')
  p.dot(153,114,'#9c552e')
  p.dot(153,115,'#fff487')
  p.oval(148,104,6,6,'#ef9532')
  p.oval(148,104,5,5,'#7f3134')
  p.oval(148,104,4,4,'#1a0c23')
  p.h(146,109,5,'#fff898')
  p.line(142,112,148,111,'#691f2c',2)
  p.line(142,111,148,110,'#fff0a4')
  p.oval(142,112,1,1,'#ffc567')
  p.poly([137,116,157,116,166,113,166,116,157,120,137,120],'#361230')
  p.h(138,116,19,'#ffe78e')
  p.h(138,117,19,'#da7335')
  p.h(140,118,16,'#954134')
  p.line(157,116,164,113,'#fc8d41')
  p.line(157,118,163,115,'#7e3434')
  p.poly([148,86,156,85,168,97,157,101],'#190f2a')
  p.poly([149,88,156,86,166,96,159,99],'#225174')
  p.line(152,88,161,97,'#478590',2)
  p.line(156,87,164,95,'#8dc9ac')
  p.path([136,100,148,87,159,100],'#2a1830',3)
  p.path([136,99,148,86,159,99],'#3b9b9e',2)
  p.path([136,99,148,86,159,99],'#daffd0')
  p.line(148,86,155,85,'#ffeda1')
  p.line(160,100,167,97,'#3a8585')
  p.h(137,100,3,'#264862')
}

// The two little spits of earth jut out toward the viewer. At their
// tips the tall grasses and the last dahlias overlap the near posts.
function waterside(p:Brush,age:number) {
  const r=pitch(1429)
  p.poly([12,122,25,119,49,125,70,124,78,130,69,136,40,138,12,137],'#27122b')
  p.poly([129,124,153,122,168,119,179,125,185,138,141,138,132,134,118,133],'#29122d')
  for(const [x,y,w] of [[67,133,8],[46,133,12],[35,137,17],[137,132,11],[155,136,17],[174,134,8]]) {
    p.oval(x,y,w,3,'#1d132f')
    p.h(x-w*.8,y-2,w*1.5,'#713146')
    p.h(x-w*.4,y-3,w*.68,'#c56245')
    p.h(x-w*.65,y+1,w*.61,'#3b233d')
  }
  if(age===1)birdhouse(p)
  // The line runs from the near point back up to a post by the steps.
  p.box(15,96,5,41,'#421730')
  p.v(18,97,36,'#db804f')
  p.h(14,96,7,'#edad70')
  p.box(63,88,3,41,'#38152c')
  p.v(64,89,35,'#b45432')
  p.h(62,88,5,'#ffd281')
  p.h(62,91,5,'#6b2f31')
  p.path([57,128,62,124,63,120],'#934335')
  p.path([59,126,62,123,63,120],'#ea8053')
  p.h(60,128,10,'#251328')
  for(const [x,y,w,h]of [[42,132,19,9],[67,132,8,11],[129,129,5,8],[153,137,18,11],[170,129,8,13]]) {
    p.oval(x,y-2,w,3,'#1a122d')
    for(let i=0;i<w*1.45;i++){
      const u=x+(r()-.5)*w*2,v=y-h*(.34+r()*.75)
      const a=u+(r()-.5)*8
      p.line(u,y-2,a,v,i%3?'#492139':'#602736')
      if(i%3===0)p.h(a-1,v,2,r()>.4?'#bf5938':'#743034')
      if(i%6===0) {
        p.oval(a,v-1,2,1,'#7b2435')
        p.h(a-1,v-2,2,'#f15d36')
        p.dot(a,v-3,'#ffc267')
      }
    }
  }
  // Reed edges catch ribbons of copper over the dark silt.
  for(const [x,y,h] of [[61,133,10],[71,132,14],[128,131,11],[145,134,10],[156,134,14],[160,134,10]]) {
    p.line(x,y,x-3,y-h,'#3e1734',2)
    p.line(x,y,x-3,y-h,'#974632')
    p.line(x-2,y-h+3,x-3,y-h,'#ef9849')
    p.line(x+1,y,x+5,y-h*.74,'#713331')
    p.h(x+4,y-h*.74,2,'#da5c31')
    p.h(x-3,y+1,7,'#130f26')
  }
  for(const [x,y]of [[59,131],[70,122],[132,126],[147,123],[161,125]]){
    p.oval(x,y,3,2,'#5c1831')
    p.oval(x,y-1,2,1,'#c83638')
    p.h(x-1,y-2,3,'#ff8943')
    p.dot(x-1,y-2,'#ffe190')
    p.dot(x+2,y,'#ef6340')
  }
  if(age===1)p.v(149,129,4,'#cb5734')
}

export const paintHome=stagedPlate(200,200,function* (p:Brush,age) {
  yield* upland(p)
  yield
  bank(p)
  p.c.save()
  p.c.translate(0,uphill)
  cottage(p,age)
  p.c.restore()
  yield
  tree(p,age)
  yield
  garden(p,age)
  hedge(p,40,108,22,16)
  yield
  waterside(p,age)
})

function wash(p:Brush,s:Room,t:number) {
  const gust=s.reduced?0:(.45+s.wind*.92)*(.79+.21*Math.sin(t*.88))
  // The wet socks pull the line down. Between the pins and the two
  // posts, each length hangs in a shallow curve over the bank.
  const socks=s.age===0||s.age===3
  const load=(u:number,v:number)=>Math.min(u,v)*(1-Math.max(u,v))
  const rope=(x:number)=>{
    const u=(x-17)/48
    const pull=socks?23*(load(u,18/48)+load(u,33/48)):29*load(u,.54)
    return round(100-6*u+pull+2*Math.sin(u*Math.PI))
  }
  for(let x=17;x<=65;x++)p.dot(x,rope(x),'#deaa79')
  // Two pegs carry the corners. The line holds still at the posts. Each
  // fold moves further at the hem and catches a separate edge of sunset.
  function cloth(x:number,w:number,h:number,red=false,shirt=false) {
    const end=x+w-1
    const top=Math.max(rope(x),rope(end)),bottom=top+h
    const tones=red ? ['#7c1d36','#bd2436','#ed4432','#ff8658'] :
      ['#93515a','#e7936b','#ffd694','#fff3c8']
    for(let i=0;i<w;i++){
      const y=rope(x+i)
      p.v(x+i,y+1,Math.max(0,top-y),i<w*.2?tones[3]:tones[2])
    }
    for(let j=0;j<h;j++){
      const u=j/h
      const drift=round(u*gust*(2.6+1.65*Math.sin(j*.17+t*2.7-x*.13)+.8*Math.cos(t*4.3-u*5)))
      const a=x+drift
      const far=x+w+round(drift*.72)
      const y=top+1+j
      p.h(a-1,y,far-a+2,'#612231')
      p.h(a,y,far-a,tones[2])
      p.h(a,y,1+w*.18,tones[3])
      if(w>4) {
        p.h(far-2,y,2,tones[1])
        p.dot(far-1,y,tones[2])
        p.h(a+round(w*.43+Math.sin(u*3)),y,w*.14,tones[1])
      }
      if(!shirt&&(j===h-4||j===h-2)) {
        p.h(a,y,far-a,'#a95143')
        p.h(a,y,Math.max(2,w*.23),'#ce8d61')
      }
      if(j===0&&shirt)p.h(a+2,y,w-4,'#36152a')
      if(shirt&&j<5) {
        p.h(a-2,y,2,tones[3])
        p.h(far,y,2,tones[1])
      }
      if(j===h-1) {
        p.h(a,y,far-a,tones[1])
        p.h(a+1,y,Math.max(1,w*.25),tones[3])
        p.h(a+2,bottom+1,Math.max(1,w*.34),tones[1])
      }
    }
    p.v(x,rope(x)-1,3,'#864743')
    p.dot(x,rope(x)-1,gold)
    p.v(end,rope(end)-1,3,'#eab06b')
  }
  function sock(x:number,h:number) {
    const top=rope(x+2),foot=top+h
    const sway=Math.min(2.4, gust*(.87+1.56*Math.sin(t*2.7-x*.053)))
    const toe=x+round(sway)
    for(let j=1;j<=h-3;j++){
      const a=x+round(sway*(j/h)**1.28)
      const y=top+j
      p.h(a-1,y,9,'#270e23')
      p.h(a,y,7,'#ff262c')
      p.h(a,y,2,'#ff6242')
      p.h(a+5,y,2,'#d3162e')
      if(j%3===1)p.h(a+2,y,2,'#ff4a36')
    }
    p.bevel(toe-1,foot-6,14,8,'#2f0e24',2)
    p.bevel(toe,foot-5,12,6,'#ff2b2d',2)
    p.h(toe,foot-6,7,'#ff3329')
    p.h(toe+1,foot-6,2,'#ff6242')
    p.h(toe+5,foot-6,2,'#db1b2e')
    p.h(toe,foot-5,7,'#ff4531')
    p.h(toe+6,foot-5,4,'#ff8850')
    p.h(toe+2,foot,8,'#c91532')
    p.h(toe+1,foot-1,4,'#ed1732')
    p.h(toe,foot-3,3,'#ff7451')
    p.h(toe,foot-2,2,'#ff533e')
    p.h(toe+10,foot-4,2,'#ffb151')
    p.v(toe+11,foot-3,2,'#ff7950')
    p.fill(x-1,top+1,9,3,'#fff6b6')
    p.h(x,top+3,8,'#ffb75c')
    p.h(x,top+5,7,'#ff7743')
    p.line(x+2,top-2,x+3,top+1,'#692b30',2)
    p.line(x+2,top-2,x+3,top+1,'#ed9c49')
    p.h(x+2,top-2,2,'#ffec98')
  }
  if(socks) {
    cloth(21,8,22)
    sock(33,21)
    sock(48,19)
  } else if(s.age===1) {
    cloth(24,11,22)
    cloth(42,12,17,true,true)
  } else {
    cloth(24,9,16,true,true)
    cloth(38,7,12,false,true)
    sock(50,16)
  }
}

function swing(p:Brush,s:Room,t:number) {
  if(s.age<2)return
  const sway=s.reduced?0:(.51+s.wind*.73)
  const d=round(sway*4.3*Math.sin(t*2.18))
  const y=113-round(d*d/45)
  p.oval(148+d*.65,123,11,2,'#28132d')
  p.h(141+d*.53,123,12,'#190e24')
  for(const [x,top,end] of [[142,76,y],[157,78,y-2]]) {
    p.line(x-1,top,x+d-1,end,'#311529',4)
    p.line(x,top,x+d,end,'#ad5535',3)
    p.line(x,top,x+d,end,'#ffe088',2)
    for(let j=top+4;j<end-1;j+=4){
      const a=round(x+d*(j-top)/(end-top))
      p.dot(a,j,'#ffeeb5')
      p.dot(a+1,j+1,'#cd7749')
    }
    p.h(x-1,top-1,5,'#ffdf7f')
    p.h(x-1,top,5,'#de713b')
    p.h(x-1,top+3,5,'#99402f')
    p.h(x-1,top+4,5,'#ffe28e')
  }
  p.poly([138+d,y,141+d,y-2,162+d,y-5,162+d,y-1,159+d,y+2,138+d,y+5],'#210f28')
  p.poly([139+d,y,142+d,y-2,161+d,y-4,158+d,y-1,139+d,y+2],'#ffb34f')
  p.line(139+d,y,158+d,y-2,'#fff495')
  p.line(139+d,y+1,158+d,y-1,'#ed6f35')
  p.line(139+d,y+2,158+d,y,'#b33b2f')
  p.h(143+d,y+1,6,'#ef893f')
  p.line(159+d,y+1,161+d,y-2,'#773334')
  for(const [x,end] of [[142+d,y],[157+d,y-2]]){
    p.h(x-1,end-3,4,'#ffc574')
    p.h(x,end-2,2,'#b65c33')
    p.h(x-1,end+4,4,'#7c342c')
    p.h(x,end+5,2,'#dc8141')
  }
}

// Wait at the glass and a small blue crown appears at the opening.
// Keep the eye dark and put the bright point on the bill.
function visitor(p:Brush,s:Room,t:number) {
  if(s.age!==1 || !s.sustain)return
  const wait=s.reduced?1:ease(((s.look??0)-3.06)/.73)
  if(!wait)return
  const light=wait*ease(s.sustain*1.5)
  p.c.globalAlpha=light
  const stretch=round(light*4)
  const dip=s.reduced?0:t%8.23
  const bob=dip>5.21&&dip<5.48?1:0
  const x=141-stretch,y=99+bob
  p.stamp(x,y,[
    '......kkkkk...',
    '.....ktcccsb..',
    '....kccssssbb.',
    '....ksebbssbw.',
    '..kkksebbbbwkk',
    '.kaaaatbbwwwk.',
    'kkrrkoooobwwk.',
    '....kroorrrwk.',
    '.....krrrrkk..',
  ],{k:'#1c112a',t:'#bff8bf',c:'#6ee8ed',s:'#43b1e9',b:'#327ac2',w:'#28457e',
      e:'#110e22',a:'#ffd47b',r:'#ae4636',o:'#ffac5d'})
  p.c.globalAlpha=1
}

function treeInWind(p:Brush,s:Room,t:number) {
  if(s.age===0) {
    // A red strip of fabric ties the new tree to its stake.
    const y=s.reduced?0:round(s.wind*2*Math.sin(t*3.42))
    p.path([158,107,162,105+y,165,106+y],'#ff7051')
    p.path([158,108,163,108+y,165,110+y],'#ff9b58')
    return
  }
  if(s.reduced) return
  const depth=s.age===1?.64:s.age===2?.86:1
  for(const [u,v] of [[146,38],[141,49],[139,58],[149,59],[160,45],[166,51],[170,66]]) {
    const x=155+(u-155)*depth,y=80+(v-80)*depth
    const wind=s.wind*Math.sin(t*2.28-u*.13)
    p.h(x+wind,y+wind,2,'#d96131')
    p.h(x+wind,y+wind-1,2,'#f99e45')
  }
}

// A single leaf from the now-grown tree turns over in the air. It can
// reach the water while the visitor is lingering with the pedal down.
function driftingLeaf(p:Brush,s:Room,t:number) {
  if(s.reduced||s.age===0)return
  const elapsed=(t+s.seed%43+11*s.age)%(37+3*s.age)
  if(elapsed>8.5)return
  const u=clamp(elapsed/4.6), drop=Math.max(0,elapsed-4.6)
  const x=142+u*10+(4+s.wind)*Math.sin(u*5*Math.PI)-drop*1.34
  const y=59+88*u-1.25*Math.sin(10*Math.PI*u)+Math.sin(drop*3)*.6
  const fade=ease(elapsed/.4)*ease((8.5-elapsed)/1.4)
  if(drop>0) {
    const size=clamp(drop/1.9)
    const r=2+size*11
    p.c.globalAlpha=(1-size)*(.58+s.sustain*.27)
    for(const side of [-1,1]){
      p.h(152-r,147+side*size,4,'#ffab70')
      p.h(152+r-4,147+side*size,4,'#ffab70')
      p.h(148,147+side*size*2,9,'#e79473')
    }
  }
  p.c.globalAlpha=fade
  const w=drop>0?2:round(Math.cos(7*elapsed)*1.45)
  p.line(x,y,x+w,y-1,'#ff9d43')
  p.h(x-1,y+1,2,'#c24c31')
  p.dot(x,y,'#ffdc75')
  p.c.globalAlpha=1
}

function windowLight(p:Brush,s:Room,t:number) {
  const breeze=s.reduced?0:round((.32+.84*s.wind)*Math.sin(t*1.74)*2)
  p.fill(68,87,26,21,p.down(87,21,'#ec672f','#ffe890','#ffd267'))
  p.v(81,87,21,'#92422f')
  p.h(68,93,26,'#a45230')
  p.v(88,87,7,'#833937')
  p.poly([86,94,90,94,92,99,84,99],'#d15d2a')
  p.h(85,99,6,'#fffab7')
  p.v(88,100,2,'#fff8b3')
  // The same enamel pot on the sill, one bright leaf catching the pendant.
  p.fill(75,104,5,4,'#527679')
  p.h(74,104,7,'#3f5857')
  p.v(77,99,5,'#66472b')
  p.path([77,103,74,101,74,100,77,101],'#8f5928')
  p.path([78,101,80,98,79,98],'#805028')
  p.dot(77,98,'#bef19f')
  p.poly([68,87,76,87,73,94,72,100,74+breeze,107,68,108],'#b43132')
  p.poly([68,87,73,87,71,95,70,100,72+breeze,106,68,107],'#e94c32')
  p.poly([90,87,94,87,94,108,91+breeze,106,92,100],'#a72b32')
  p.h(68,87,26,'#a83224')
  p.h(69,98,4,'#ff9852')
  p.h(92,98,2,'#fc9951')
  p.h(72,107,4,'#d68a48')
  p.h(84,105,4,'#a46539')
  p.fill(85,106,3,2,'#95412e')
  const held=s.sustain
  flowerBox(p,s.age)
  p.light(80,96,26,26,'#fb5e0f',s.glow*(.51+.21*held))
  p.light(86,99,14,15,'#ffb220',s.glow*(.52+.14*held))
  p.light(81,67,15,14,'#ff8522',s.glow*(.54+.13*held))
  p.light(111,97,15,17,'#ff6015',s.glow*(.62+.12*held))
  if(s.age>=2)p.light(123,95,13,16,'#ff7421',s.glow*.48)
}

function smoke(p:Brush,s:Room,t:number) {
  const air=s.reduced?.4:s.wind
  for(let j=0;j<31;j++) {
    const u=j/31
    const x=114+u*u*(8+17*air)+u*3*Math.sin(t*1.5-u*7)
    const w=1+u*4+Math.sin(j*.39-t*2.8)*.71
    p.c.globalAlpha=.34*(1-u)
    p.h(x-w,40-j,w*2,'#ffdab6')
    p.c.globalAlpha=.19*(1-u)
    p.h(x-w+2,40-j,w*1.3,'#ccaaed')
  }
  p.c.globalAlpha=1
}

/**
 * Invert a strip of the actual painted shore. The big eddy changes phase
 * more slowly than the wind ripples. Sustain lets the kitchen reflection
 * reach farther with each small current, even after the pedal is lifted.
 */
function reflections(p:Brush,s:Room,t:number,home:HTMLCanvasElement) {
  const held=Math.sqrt(s.sustain)
  const rise=held*(.35+s.glow*.65)*(s.reduced?.62:1)
  const r=pitch(7937)
  const breeze=s.reduced?.4:s.wind
  for(let j=0;j<53;j++) {
    const y=shore+3+j
    const wave=Math.sin(t*1.76-1.53*j)*.72+Math.sin(t*1.12+j*.32)*1.28
    const dx=round(wave*(.92+.038*j)+Math.cos(.4*j+3*t)*breeze)
    const src=round(133-j*1.45+Math.sin(1.82*j-t*1.4)*2)
    p.c.globalAlpha=(.53-.0068*j+rise*.12)*(.92-.27*s.night)
    p.c.drawImage(home,0,src,200,1,dx,y,200,1)
    p.c.globalAlpha=.46
    for(let i=0;i<2;i++) {
      const a=28+142*r()+2*wave
      p.h(a,y,1+r()*12,i?'#b87a8b':'#211e44')
    }
    const size=.9+.58*Math.cos(t*2.12+j*4.69)+.48*Math.cos(j*17+t*1.39)
    const x=kitchen+dx+Math.sin(j*.23+t*.65)*3
    const w=(5+.066*j+rise*5)*size
    const lit=clamp(1-(j/(21+rise*31))**1.8)*(.62+.26*rise)
    if(lit>.01) {
      p.c.globalAlpha=lit
      p.h(x-w,y,w*2,'#fa7d37')
      p.h(x-w*.56,y,w,'#ffb14e')
      if(j%3!==0)p.h(x-w*.29,y,w*.54,'#ffec89')
      p.c.globalAlpha=lit*(s.age<2?.52:.86)
      const beam=s.age<2?3:5
      p.h(110+dx-size*beam*.6,y,size*beam,'#ff9938')
      if(j%2)p.h(111+dx,y,size*beam*.37,'#ffe696')
    }
  }
  p.c.globalAlpha=1
  // The very tips of the bank cast a shorter image, broken up by
  // smaller waves than those under the kitchen.
  if(s.age===0||s.age===3) {
    p.c.globalAlpha=.47
    for(let i=0;i<7;i++) {
      const dx=round(Math.sin(t*2+i*3.81)*2+Math.sin(t*4-i)*1.4)
      const w=6-(i%3)
      p.h(37+dx,144+i,w,i%2?'#b33a47':'#ea4e3d')
      p.h(51-dx,141+i,w-1,i%2?'#aa3345':'#fa643f')
    }
    p.c.globalAlpha=1
  }
  p.light(kitchen,149,20,13+rise*15,'#ff9a28',s.glow*(.24+rise*.29))
  p.light(111,144,10,11,'#ff8838',s.glow*.23)
  if(rise>0)p.light(kitchen+1,169,18,20,'#ff5f0d',rise*.47)
}

export function homeInGlass(p:Brush,s:Room,home:HTMLCanvasElement) {
  const t=s.reduced?0:s.t
  p.c.drawImage(home,0,0)
  p.c.globalAlpha=s.night*.39
  p.fill(0,0,200,200,p.down(44,124,'#14104200','#27114a9a','#131241'))
  p.c.globalAlpha=1
  wash(p,s,t)
  swing(p,s,t)
  treeInWind(p,s,t)
  visitor(p,s,t)
  p.c.save()
  p.c.translate(0,uphill)
  smoke(p,s,t)
  p.light(147,69,29,49,'#f68426',.26*s.glow)
  if(s.age===3) {
    const x=s.reduced?112:110+Math.sin(t*.71)*9
    const progress=(s.sustain*.64+.18)*s.glow
    p.light(x,61,20,21,'#91d7ff',progress*.67)
  }
  windowLight(p,s,t)
  p.c.restore()
  reflections(p,s,t,home)
  driftingLeaf(p,s,t)
}
