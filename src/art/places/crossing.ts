import type { Room } from '../types'
import { Brush, clamp, ease, pitch, round, stagedPlate } from './pixels'

/**
 * From the high trail there are three banks, each at its own depth. The far
 * kitchen looks over the bend. The train comes through a cut on the near
 * bank before crossing the bend. The timber fence is on our own ledge.
 */
const rail = (x:number) => {
  if(x < -31) return 211 + round((-31-x)*.115)
  if(x < 29) return 211
  return 211 + round(29*ease((x-29)/169)-10*ease((x-203)/103))
}
const far = stagedPlate(315,111,across,40,158)
const cut = stagedPlate(423,111,crossing,-90,158)
const verge = stagedPlate(229,111,nearBank,-90,158)
type Banks = { hill:HTMLCanvasElement; grade:HTMLCanvasElement; screen:HTMLCanvasElement }
export function* paintBanks(age:Room['age']) {
  const hill=yield* far(age)
  yield
  const grade=yield* cut(age)
  yield
  const screen=yield* verge(age)
  return {hill,grade,screen}
}

function fir(p:Brush,x:number,y:number,h:number,dark:string,light:string) {
  p.v(x,y-h,h,dark)
  for(let j=2;j<h;j++) {
    const w=round(j*(.18+.052*Math.sin(7*j+x)))
    p.h(x-w,y-h+j,2*w+1,dark)
    if((j+x)%4===0) p.dot(x+w,y-h+j,light)
  }
}

// Leave no straight join between this wooded shoulder and the real hills.
function haze(p:Brush,x:number,w:number,left:number,right:number,tint:string) {
  p.c.globalCompositeOperation='source-atop'
  p.fill(x,158,w,111,tint)
  p.c.globalCompositeOperation='destination-in'
  p.fill(x,158,w,111,p.across(x,left,'#00000000','#000000'))
  p.fill(x,158,w,111,p.across(x+w-right,right,'#000000','#00000000'))
  p.c.globalCompositeOperation='source-over'
}

const home=200, bank=211
function* across(p:Brush,age:number) {
  const r=pitch(8799)
  // Needles on the ridge catch alpenglow behind the chimney.
  p.poly([40,250,98,228,139,219,156,208,188,203,232,198,250,195,289,209,326,216,355,240,355,266,40,266],
    p.down(194,49,'#493055','#372449','#281b3d'))
  for(let j=0;j<125;j++) {
    const x=round(86+260*r()),d=x-233
    const y=round(205+.0013*d*d+r()*8+3*Math.sin(.075*x))
    fir(p,x,y,round(4+r()*8),'#392343','#643653')
    if(j===61) yield
  }
  for(let j=0;j<340;j++) {
    const x=110+r()*205,y=201+r()*41
    if(y<202+(x-223)**2*.0023) continue
    p.h(x,y,1+r()*4,r()>.75?'#94546085':'#1c153572')
  }
  // The eddy just below the kitchen. A darker inshore stripe undercuts
  // the bright grass, keeping a visible distinction between bank and water.
  for(let y=214;y<266;y++) {
    const v=y-214, x=194+round(Math.sin(v*.1)*12)
    const w=round(34+v*1.39+r()*8)
    p.h(x-w,y,2*w,'#251b38')
    p.h(x-w+3,y,2*w-6,v<7?'#6d4764':'#503861')
    for(let i=0;i<5;i++) {
      const pos=x+(r()-.5)*w*1.69
      p.h(pos,y,1+r()*10,r()>.6?'#a45d71':'#372d58')
    }
  }
  p.path([144,222,165,216,177,215,192,213,207,213,221,212,232,214,244,211],'#b56b54')
  p.h(172,214,52,'#653346')
  p.h(193,216,16,'#8a5267')
  yield
  // The same gable, kitchen corner, chimney and tree as the view in the glass.
  const x=home,y=bank
  p.poly([146,219,167,208,179,207,193,202,204,207,221,206,240,202,257,204,271,209,277,218,236,215,218,217,207,215,186,216,170,215], '#42223d')
  p.poly([148,219,171,210,179,211,194,209,215,212,228,211,241,210,256,211,264,216,240,214,227,213,215,216,205,214,189,215,171,214], '#7b3c43')
  p.path([167,213,182,212,190,213,199,213,206,214,214,213,221,214,229,212,239,213],'#c27c52')
  for(let j=0;j<57;j++){
    const u=round(165+r()*95), v=213-round(4*r())
    p.h(u,v,1+r()*4,r()>.4?'#8e4b42':'#532841')
    if((u<182||u>222)&&j%3===0) fir(p,u,v+1,round(5+r()*10),'#281e38','#884154')
  }
  p.oval(x,y,15,2,'#2b1932')
  p.box(x-8,y-8,18,8,'#813d3b','#391d32')
  p.v(x+5,y-16,2,'#b4674c')
  p.fill(x+4,y-15,2,6,'#472136')
  p.poly([x-6,y-15,x+5,y-15,x+12,y-8,x-9,y-8],age===3?'#6895a5':'#983932')
  p.h(x-6,y-15,11,age===3?'#dbf4f3':'#fc964e')
  p.poly([x-10,y-8,x-4,y-16,x+3,y-8],'#a84c37')
  p.path([x-11,y-8,x-4,y-16,x+3,y-8],age===3?'#96d0df':'#ffb66d')
  p.dot(x-4,y-11,'#ffe28e')
  p.fill(x-7,y-7,6,5,'#da6433')
  p.fill(x-6,y-6,4,4,'#ffdb7b')
  p.v(x-4,y-6,4,'#bd663d')
  p.h(x-7,y-2,6,'#f39248')
  p.fill(x+2,y-6,3,5,'#f89546')
  p.h(x+1,y-7,9,'#d97647')
  p.v(x+7,y-6,6,'#4b2239')
  p.h(x+1,y,5,'#f18e43')
  p.v(x-17,y-5,5,'#311834')
  p.h(x-16,y-5,8,'#b2695b')
  p.fill(x-15,y-4,3,2,'#ffe4b5')
  p.h(x-11,y-4,2,'#fd6c42')
  const h=[5,10,16,19][age]
  p.v(x+17,y-h,h,'#341731')
  for(let i=0;i<5+age*7;i++){
    const u=x+17+(r()-.5)*h*.94,v=y-h+(r()-.5)*h*.63
    p.oval(u,v,age?2:1,1,'#824044')
    p.h(u-1,v-1,2,r()<.5?'#e27c41':'#b95a43')
  }
  p.h(x-13,y+1,9,'#b86b44')
  p.h(x+4,y+1,6,'#ea944f')
  p.h(x+3,y+2,5,'#ffb75a')
  p.h(x+9,y+3,4,'#53283c')
  for(const a of [-23,-14,11,20,24]) {
    p.v(x+a,y-2,4,'#36213a')
    p.h(x+a-1,y+1,3,'#683042')
    p.dot(x+a,y-3,'#cc7152')
  }
  p.h(x+15,y,8,'#412438')
  p.h(x+12,y-1,4,'#df8953')
  haze(p,40,315,94,104,'#73598430')
}

const lamps=[-8,9]
function station(p:Brush,age:number) {
  // Inset gravel, stone foundations and a flush row of sleepers. The
  // outside edge is broken up by the switchback below it.
  const x=-40, y=207
  p.oval(-5,y,44,4,'#281931')
  p.fill(x-2,y-1,67,4,'#472139')
  p.h(x-2,y,63,'#ac5947')
  p.h(x+7,y+1,39,'#713646')
  p.box(x,y-15,20,14,'#612335','#351c32')
  p.h(x+1,y-13,19,'#874337')
  p.fill(x+2,y-11,7,8,'#f88037')
  p.fill(x+3,y-10,5,6,'#ffd266')
  p.v(x+5,y-10,6,'#9e4836')
  p.h(x+2,y-8,7,'#bc5330')
  p.box(x+12,y-10,6,9,'#a62931','#481830')
  p.fill(x+13,y-9,4,4,'#ffa149')
  p.dot(x+13,y-4,'#ffdc6c')
  for(const a of [-19,-1,17]) {
    p.v(a,y-15,15,'#24162d')
    p.v(a+1,y-11,10,'#8d5144')
    p.line(a+1,y-10,a+5,y-14,'#b56447')
    p.line(a-1,y-11,a-4,y-14,'#59253b')
  }
  p.poly([x-4,y-20,x+65,y-20,x+60,y-14,x-1,y-14],'#512038')
  p.h(x-4,y-20,69,'#c67351')
  p.h(-20,y-20,9,'#f3924b')
  p.h(-2,y-20,7,'#784045')
  p.h(15,y-20,6,'#ae6041')
  p.h(x-3,y-19,66,'#763947')
  p.h(x-3,y-17,66,'#f08641')
  p.h(x-1,y-15,61,'#27132c')
  p.h(x-1,y-14,60,'#45192c')
  p.line(x+64,y-20,x+60,y-15,'#ffac53')
  p.h(x+6,y-19,19,'#91423a')
  p.h(x+43,y-19,14,'#a65031')
  p.fill(-11,y-5,6,5,'#42192b')
  p.h(-11,y-5,6,'#b4593e')
  p.h(-13,y-2,3,'#ffe083')
  p.v(-13,y-1,1,'#431732')
  p.h(5,y-4,8,'#813541')
  p.h(4,y-2,10,'#d17740')
  p.h(-16,y,12,'#ffb851')
  p.h(4,y,11,'#ffa551')
  for(const a of lamps) {
    p.v(a,y-14,3,'#3a1935')
    p.h(a-2,y-11,5,'#e8722b')
    p.h(a-2,y-10,5,'#ffa139')
    p.h(a-1,y-9,3,'#fffaac')
    p.dot(a,y-8,'#ffbd54')
  }
  const r=pitch(94000),h=[7,14,24,32][age]
  p.line(27,y-1,28,y-h,'#341731',age?2:1)
  for(let j=0;j<age*14+4;j++) {
    const a=28+(r()-.5)*h,b=y-h+(r()-.5)*h*.55
    p.line(27,y-h*.48,a,b,'#391731')
    p.oval(a,b,1+r()*age,1+r()*age,'#632e3c')
    p.h(a-1,b-1,2+r()*2,r()>.5?'#b64d36':'#9b4d4a')
    p.h(a-1,b-2,1+r()*2,r()>.52?'#ff984b':'#de743e')
  }
}

function* crossing(p:Brush,age:number) {
  const r=pitch(82799)
  // The whole spur is cut into this shelf. Its rock face drops behind
  // the foreground fence, well past the horizon of the path.
  p.poly([-90,206,-73,192,-52,194,-11,204,21,197,50,202,78,211,94,215,118,232,126,264,-90,264],
    p.down(184,71,'#432445','#3d2342','#2d1d38','#1f1631'))
  p.poly([211,263,222,242,259,221,276,216,315,224,333,248,333,265],
    p.down(214,52,'#432445','#2e1a39','#1f1631'))
  for(let j=0;j<88;j++){
    const x=round(-80+r()*186)
    const y=round(202+(x+36)*.096+r()*7+4*Math.sin(x*.11))
    fir(p,x,y,round(5+(.25+.75*ease((Math.abs(x)-5)/64))*r()*19),'#2e1d37','#60354a')
    if(x>47)fir(p,x+187,y+21,round(5+r()*21),'#211435','#6e3851')
    if(j===40)yield
  }
  for(let x=-87;x<317;x+=2) {
    const y=rail(x)
    if(x<105||x>228){
      p.fill(x,y-4,2,8,'#573249')
      p.fill(x,y+4,2,260-y,'#311d39')
      const height=round(r()*11)
      if(r()>.78)p.v(x,y+5,height,'#533049')
      p.h(x,y+6+height,2+r()*5,'#3b2341')
      p.h(x,y-4-r()*5,1+r()*6,'#894948')
      p.h(x,y-3,2,'#8b4a4c')
      if(r()>.68) p.h(x,y+10,2,'#9f5751')
    }
  }
  // A mossy wall turns the road toward the station yard. The sloping
  // light along it is kept separate from the level header of the fence.
  for(const line of [
    [-78,205,-63,202,-51,205,-47,210],
    [31,209,39,209,49,206,67,209,73,213],
    [40,210,55,208,70,212,82,222],
    [51,211,59,210,70,213,78,220],
  ])p.path(line,'#80434a')
  for(let j=0;j<126;j++) {
    const x=round(r()*182)-84
    const y=rail(x)+6+round(19*r())
    p.h(x,y,2+r()*5,r()<.4?'#643348':'#20182e')
    p.h(x+2,y+1,1+r()*3,'#2c182e')
  }
  yield
  station(p,age)
  const road=[31,208,42,208,55,212,64,213,69,216,65,219,43,225,37,229,39,231,76,241,81,248,60,260]
  p.path(road,'#23162e',3)
  p.path(road,'#8d4e48',2)
  p.path(road,'#b7634f')
  for(let x=-86;x<308;x++){
    const y=rail(x)
    if(x>101&&x<235){
      const u=(x-102)%22
      if(u<3) p.v(x,y,266-y,'#19172b')
      if(u===2)p.v(x,y+4,261-y,'#844151')
      p.dot(x,y+4+Math.abs(u-11),'#704056')
      p.dot(x,y+5+Math.abs(u-11),'#1a1732')
      p.v(x,y-1,7,'#271835')
    }
    p.v(x,y,5,x%3===0?'#281631':'#462240')
    p.dot(x,y,r()<.39?'#db744e':'#904345')
    p.dot(x,y+2,r()<.51?'#b95546':'#733841')
    p.dot(x,y+4,'#241731')
    if(x===73)yield
  }
  for(const x of [-62,62,104,156,204,240,284]){
    const y=rail(x)
    p.v(x,y-8,8,'#26132c')
    p.h(x-2,y-7,5,'#402239')
    p.dot(x+2,y-7,'#c7654f')
  }
  haze(p,-90,423,31,72,'#59457434')
}

function* nearBank(p:Brush) {
  const r=pitch(98008)
  // This is in front of the moving train. Two wooded outcrops break the
  // long, level tracks on either side of the light under the canopy.
  p.poly([-90,205,-67,203,-52,210,-37,213,-31,212,-24,217,-14,214,1,219,16,216,23,212,36,216,55,219,68,227,98,222,134,244,139,266,-90,266],
    p.down(209,37,'#7a424b','#4d2945','#281930','#1c1531'))
  for(const [x,y,n] of [
    [-63,212,21],[-49,217,13],[-36,215,11],[-24,220,8],[-13,217,14],[3,221,8],
    [-6,223,10],[11,218,10],[18,215,14],[31,219,11],[42,221,10],[51,225,12],[67,231,19],[83,227,14],
  ]) {
    p.poly([x-2,y,x+n*.7,y-2,x+n,y+2,x+n-4,y+12,x+2,y+19],
      p.down(y-2,16,'#6d3c51','#3c263e','#261b35'))
    p.line(x-2,y,x+n*.7,y-2,'#97525b')
    p.line(x+1,y+1,x+2,y+9,'#914345')
    p.line(x+n*.7,y,x+n,y+4,'#472039')
    p.h(x+3,y+5,n*.56,'#6b3850')
    p.h(x+2,y+7,n*.35,'#322037')
    p.h(x+n*.32,y,n*.36,'#b25b4c')
  }
  for(let j=0;j<120;j++) {
    const x=round(r()*155)-55,y=226+round(r()*15)
    p.h(x,y,1+r()*5,r()>.59?'#543145':'#301e3b')
  }
  // Water drains diagonally into the cut, away from the rails.
  p.path([-55,220,-43,217,-35,221,-29,222,-23,226,-16,230,-9,241],'#502740',3)
  p.path([-57,219,-43,218,-35,222,-29,223,-24,226,-17,231,-11,240],'#9e514d')
  p.path([30,218,53,222,59,224,40,231,35,234,37,236,66,245],'#442139',3)
  p.path([30,218,53,222,59,224,40,231,35,234,37,236,66,245],'#955057')
  p.path([36,219,53,222,59,224,40,231,35,234,37,236,66,245],'#c16c55')
  yield
  for(const [x,y,h] of [
    [-72,220,24],[-63,224,34],[-56,221,38],[-49,219,21],[-43,219,27],[-36,222,18],
    [-31,224,14],[-21,224,15],[-18,225,18],[-14,224,10],[-3,229,9],[8,224,8],
    [19,223,14],[24,221,18],[28,220,12],[33,222,17],[42,221,26],[47,223,14],
    [67,233,15],[75,233,21],[87,236,15],[91,233,10],[97,229,19],[108,241,17],
  ]) {
    fir(p,x,y,h,'#211635','#94444b')
    for(let u=0;u<5;u++){
      const n=round(h*(.19+.77*r()))
      p.h(x+round(n*.16),y-h+n,1+r()*2,u%2?'#704056':'#bd5c46')
      p.h(x+round(n*.1),y-h+n+1,2,'#643249')
    }
  }
  yield
  // Trunks rooted below the tracks hide part of the embankment.
  for(let j=0;j<99;j++){
    const x=round(-85+r()*196)
    const foot=round(246+r()*21)
    const h=round(8+r()*13+(Math.abs(x)>74?11:0))
    if(x>14&&x<78&&h>16) continue
    fir(p,x,foot,h,r()<.5?'#1b1531':'#251833','#673549')
    if(j===50)yield
  }
  haze(p,-90,229,32,26,'#62476e26')
}

export function banks(p:Brush,s:Room,offset:number,plates:Banks) {
  const t=s.reduced?0:s.t
  // The tree beside the water moves less than the platform, which moves
  // less than the rail in reach of the player's hand.
  const dx=s.reduced?0:round(104*Math.tanh((199-offset)/157))
  const near=s.reduced?0:round(38*Math.tanh((199-offset)/105))
  const c=p.c
  c.save()
  c.translate(dx,0)
  c.drawImage(plates.hill,40,158)
  const light=s.sustain
  const kitchen=home-4
  p.light(kitchen,205,9,7,'#ff9824',s.glow*(.53+light*.31))
  for(let j=0;j<16;j++) {
    const y=216+j
    const wave=Math.sin(t*2.01+j*32)+Math.cos(t*1.26-j*46)
    c.globalAlpha=clamp(.73-j*.055+wave*.13+light*.27)
    p.h(kitchen+wave*2-1,y,2+Math.sin(j*23)+light*(1+j*.16),j%3?'#ffba59':'#ffe79a')
    p.h(kitchen+8+wave*2,y,1+light,'#ff8641')
  }
  c.restore()
  c.save()
  c.translate(near,0)
  c.drawImage(plates.grade,-90,158)
  // A short light crosses the open cut. It is always scenery.
  const advance=(t+13+Math.sin(t*.034)*6)%89
  if(advance<18 && !s.reduced) {
    const head=round(-103+advance*21)
    for(let j=0;j<5;j++){
      const x=head-j*12,y=rail(x)
      if(x < -65)break
      c.globalAlpha=clamp(ease((x+65)/21)*ease((18-advance)/2))
      p.fill(x-10,y-5,11,6,j===0?'#8d3541':'#44213a')
      p.h(x-10,y-5,11,'#bc5f47')
      p.h(x-10,y,11,'#171529')
      for(let k=0;k<3;k++)p.h(x-9+3*k,y-3,2,j===0?'#ffe28c':'#fd9153')
      if(j===0){
        p.h(x,y-1,3,'#fff18f')
        p.light(x+1,y-2,12,6,'#ff8924',s.glow*.88)
      }
    }
    c.globalAlpha=1
  }
  c.drawImage(plates.screen,-90,158)
  for(const x of lamps)p.light(x,198,9,9,'#fe811f',s.glow*(.56+.11*Math.sin(t*1.1+x)+light*.23))
  c.restore()
}
