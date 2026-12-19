import type { Ctx, Station } from '../types'
import { abs, cos, dice, floor, halo, heldNear, ink, max, min, painting, place, plate, round, sin, staged, windAt } from './paint'
import type { Brush, Plate } from './paint'

const left = -128, width = 896
const platform=staged(makeFloor)
const rim: Plate[] = []
const breeze: Plate[] = []
const inkBlack = '#140f24'
const back = (x:number) => round(214 + .898 * (x-214))

/** The side facing the valley catches a last slice of sun between the
 * boards. Narrow spots of shellac survive at the edges of the worn path. */
function wear(b: Brush, x:number, span:number, a:number, rng:ReturnType<typeof dice>) {
  const {r,l,p,poly}=b
  const through=(v:number)=>round(a+(x-a)*v/30)
  const lit=max(0,1-min(abs(x-176)/89,abs(x-430)/102,abs(x-578)/53))
  const near=x<195?2:span-2
  const thickness=1+floor(rng(3)), far=x<195?near+thickness:near-thickness
  const y=2+floor(rng(8)), z=17+floor(rng(11))
  const tint=lit>.4?'#ffad4833':'#ce735626'
  poly([through(y)+near,267+y,through(y)+far,267+y,
    through(z)+far,267+z,through(z)+near,267+z],tint)
  if(rng()<.56+lit*.28) {
    const k=y+floor(rng(7)), w=k+2+floor(rng(7))
    l(through(k)+near,267+k,through(w)+near,267+w,lit>.18?'#f79a4c8b':'#fa9e6042')
  }
  // Uneven lipping at the step. One or two corners have broken away.
  const lip=1+floor(rng(4)), len=3+floor(rng(span-lip-4))
  r(x+lip,296,len,1,lit>.28?'#ffc15cdb':'#f09159a5')
  if(rng()<.28) {
    p(x+1,296,'#2e1324')
    r(x+1,297,2,1,'#7a3331')
    p(x+2,295,'#e58144')
  }
  if(rng()<.49) {
    const split=x+3+floor(rng(span-5))
    r(split,298,1,3+floor(rng(4)),'#130e2290')
    r(split-1,299,1,2,'#ab503444')
  }
}

/** A floorboard widens from a five-inch tongue into worn end grain at the lip. */
function* boards(b: Brush, joins:number[]) {
  const {poly,l,r,p,path,grad,motes} = b
  const rng = dice(1674)
  const wood=dice(1181)
  const sawn = ['#59283b','#68323b','#77403f','#78413f','#763b43','#813d3c','#522c44','#6b3841']
  const flare = ['#351831','#411b2a','#642c27','#321427','#422031','#451e2d','#552232','#78342a']
  // The rear lip covers the terrain even on the exact frame in which the
  // camera admits the first pixel of the neighbouring trail.
  r(left,265,width,2,'#31172c')
  r(left,266,width,1,'#6c3038')
  r(left,267,width,31,grad(left,267,0,31,'#4d2338','#874744','#482034'))
  r(left,297,width,32,grad(left,297,0,28,'#461f2e','#1a1225','#100d1b','#180e21'))
  // Recessed beams and the spacing of the girders under the floor.
  for(let x=-136;x<794;x+=68) {
    r(x-5,304,26,24,'#100e20')
    r(x-1,305,17,22,'#261320')
    r(x,306,14,20,grad(x,309,0,17,'#1c1024','#412232','#62303b'))
    r(x,311,2,13,'#3b1c29')
    r(x+10,308,1,15,'#331326')
    motes(x,311,13,11,17,['#7e40403d','#110e2286'],38+x,2,4)
    path([x+1,323,x+1,319,x,317,x+1,315,x+1,312],'#a95b3c')
    r(x+17,308,40,1,'#28192a')
    r(x+19,310,32,2,'#150f23')
    r(x+22,318,35,1,'#2b1c30')
    r(x+30,319,10,1,'#362337')
    r(x+41,316,12,1,'#221324')
  }
  yield
  for(let x=left-34;x<831;) {
    joins.push(x)
    const span=12+floor(rng(5))
    const a=back(x), z=back(x+span)
    const c=sawn[floor(rng(sawn.length))]
    poly([a,267,z,267,x+span,297,x,297],c)
    r(x,298,span,10,flare[floor(rng(flare.length))])
    // Sap streaks around a knot, dents and nail heads. Let a few planks stay quiet.
    const n=5+floor(rng(13))
    for (let j=0;j<n;j++) {
      const h=floor(rng(28)), length=min(29-h,1+floor(rng(8)))
      const u=1+floor(rng(span-3))
      const x0=a+(x-a)*h/30+u, x1=a+(x-a)*(h+length)/30+u
      l(x0,267+h,x1,267+h+length,rng()<.45 ? '#34132b66' : '#f687472f')
      if(rng()<.3) p(x0+1,267+h,'#ffbc6338')
    }
    if(rng()<.34) {
      const h=8+floor(rng(16)), u=round(a+(x-a)*h/30+span*.47)
      p(u,h+267,'#2e142e')
      p(u+1,h+267,'#3b192d')
      p(u-1,h+268,'#ffa4423d')
    }
    l(a,267,x,297,'#281529')
    l(a+1,268,x+1,296,'#fc88425a')
    l(a+3,267,z-2,267,'#dc734878')
    r(x,298,1,10,inkBlack)
    r(x+1,300,1,6,'#ad524142')
    r(x+1,297,span-1,1,'#2a1427')
    r(x+3,298,span-7,1,'#8d3c325f')
    r(x+3,296,span-5,1,'#ffa56750')
    wear(b,x,span,a,wood)
    for(const j of [3,span-4]) {
      p(x+j+(a-x)*.13,293,inkBlack)
      p(x+j+(a-x)*.1,294,'#e89d5a')
      p(a+j+(x-a)*.1,270,'#240c20')
      p(x+j,305,'#241225')
    }
    for(let i=0;i<8;i++) p(x+1+floor(rng(span-1)),299+floor(rng(8)),rng()<.5 ? '#130f2360' : '#d8523740')
    if (rng()<.4) {
      const split=x+5+floor(rng(span-9))
      path([split,299,split,301,split-1,302,split,305], '#25102280')
    }
    x+=span
    if(joins.length%12===0)yield
  }
  r(left,306,width,2,'#130f2366')
  r(left,308,width,2,'#140d1f')
  r(left,310,width,1,'#452031')
  for(let x=left-10;x<784;x+=67) {
    r(x+1,309,17,1,'#7c392c')
    r(x+19,309,4,1,'#502630')
  }
  // Thin plank-end border and a sunbeam from the valley, with a dark gap
  // where the last standing seam interrupts the reflection.
  halo(b.ctx,435,273,180,47,'#e75824',.52)
  halo(b.ctx,432,271,73,19,'#ff871c',.54)
  halo(b.ctx,429,268,36,7,'#fff286',.34)
  halo(b.ctx,174,282,129,32,'#ff661d',.42)
  halo(b.ctx,183,281,66,15,'#ff9623',.39)
  halo(b.ctx,34,275,68,17,'#eb7131',.23)
  halo(b.ctx,572,277,75,26,'#e66f35',.34)
  halo(b.ctx,515,283,36,9,'#fa8641',.24)
  for (const anchor of [176,431]) {
    for (let i=0;i<168;i++) {
      const u=rng(2)-1, h=rng(29)
      const dx=round((anchor===431?85:69)*u+anchor+h*(anchor===431?.35:-.15))
      if (rng()>abs(u)) {
        const len=1+floor(rng(4))
        l(dx,267+h,dx+(anchor===431?1:0),min(296,267+h+len),'#ffc55b52')
        if(rng()>.65) p(dx+1,268+h,'#ffdc8185')
      }
    }
  }
  // The long, soft-edged cast shadows read even when the glow setting is off.
  poly([left,267,105,267,53,295,left,295],'#180f2a69')
  poly([183,267,261,267,251,279,205,280,164,276],'#1a0f2885')
  poly([109,268,121,268,80,291,64,291],'#29142953')
  poly([276,267,288,267,257,296,235,296],'#1f163048')
  poly([289,279,305,279,291,296,269,296],'#1a103378')
  poly([337,267,353,267,342,286,319,286],'#24162e5f')
  // Iron bench legs and slats cast distinct shadows. Leave a patch of
  // burnished grain where shoes have scuffed the old varnish away.
  poly([474,267,556,267,571,278,490,278],'#21133965')
  for (const x of [481,550]) {
    poly([x-5,275,x+6,275,x+25,289,x+18,289],'#1911309e')
    poly([x-5,274,x+7,274,x+14,281,x+2,281],'#1c112b5e')
  }
  poly([496,280,568,280,571,282,499,282],'#2213375d')
  poly([509,287,580,287,582,288,511,288],'#27153b51')
  for(const [x,y,w] of [[501,283,6],[512,285,7],[516,284,5],[525,284,9],[533,285,3]]) {
    r(x,y,w,1,'#ffbb6835')
    r(x-1,y-1,w-2,1,'#ce734734')
  }
}

/** The blue above the ridge replaces the sun's reflection as the light
 * goes. Both polished rail heads keep a fine edge of pendant gold. */
function nightGlaze(b:Brush) {
  const {ctx,r}=b
  halo(ctx,435,271,136,32,'#151445',.45,'source-over')
  halo(ctx,441,269,85,34,'#4d70cc',.14)
  for(const y of [327,347]) {
    const dx=y===327?0:4
    halo(ctx,436+dx,y,135,11,'#16143d',.43,'source-over')
    halo(ctx,436+dx,y,87,5,'#5863ab',.27)
    halo(ctx,174+dx,y,42,3,'#fa6c19',.42)
    for (const [x,w] of [[386,12],[412,7],[429,19],[450,8],[464,3],[480,14]]) {
      r(x+dx,y,w,1,'#9ea4e174')
    }
    r(157+dx,y,9,1,'#ffbd75aa')
    r(169+dx,y,19,1,'#ffe3a8cc')
    r(193+dx,y,4,1,'#ff9348b5')
  }
}

// Separate patches of sunlight. Their positions are fixed on the boards,
// so the glow moves between surfaces instead of following like a torch.
const pools=[
  [-64,281,51], [40,287,62], [161,284,74], [268,280,55],
  [349,281,71], [432,278,68], [518,284,76], [603,278,58], [702,280,72]
]

function sheen(b:Brush,joins:number[],x:number,y:number,w:number) {
  const {ctx,l,r,p}=b
  const rng=dice(x+808)
  halo(ctx,x,y,w+21,19,'#ff7722',.38)
  halo(ctx,x,y,w*.58,9,'#ffa92b',.41)
  halo(ctx,x+7,295,w,5,'#fe8221',.22)
  for(const v of [327,347]) {
    const dx=v===327?0:4
    halo(ctx,x+dx,v,w+13,4,'#ff731c',.42)
    r(x+dx-w*.4,v,w*.76,1,'#ffb54072')
    r(x+dx-8,v,13,1,'#ffdf7ed3')
    r(x+dx-21,v,6,1,'#ffbc65e5')
    r(x+dx+14,v,4,1,'#ffba39d3')
  }
  for(const u of joins) {
    const a=back(u), v=(a+u)/2, k=max(0,1-abs(v-x)/(w+1))
    if(!k)continue
    ctx.globalAlpha=k
    const mid=round(y-267+rng(4)-2)
    const offset=(h:number)=>round(a+(u-a)*h/30)
    const d=mid-4-floor(rng(6)), e=min(28,mid+2+floor(rng(6)))
    l(offset(d)+1,d+267,offset(e)+1,e+267,'#ffbb39ae')
    for(let i=0;i<6;i++) {
      const h=mid-5+floor(rng(10)), dx=2+floor(rng(9))
      l(offset(h)+dx,267+h,offset(h+2)+dx,269+h,'#ffa43963')
      p(offset(h)+dx,267+h,'#ffd35b78')
    }
    r(u+2,296,8,1,'#ffd650a8')
    // The reflection breaks at each join.
    ctx.globalCompositeOperation='destination-out'
    l(a,267,u,297,'#000000bb')
    ctx.globalCompositeOperation='source-over'
  }
  ctx.globalAlpha=1
}

function* makeFloor() {
  const joins:number[]=[]
  const floor=yield* painting(left,265,width,95,function* (b) {
    yield* boards(b,joins)
    yield
    yield* ballast(b)
    yield
    thresholds(b)
  },.63)
  const dusk=floor.dusk!.getContext('2d')!
  dusk.save()
  dusk.translate(-left,-265)
  nightGlaze(ink(dusk))
  dusk.restore()
  // Preserve a fine edge to the wood even inside each bright reflection.
  const seams=plate(72,267,450,31,b=>{
    for(const x of joins) {
      const u=min(abs(x-176)/85,abs(x-436)/75)
      if(u>=1)continue
      b.ctx.globalAlpha=(1-u)*.42
      b.l(back(x),267,x,296,'#461523')
    }
  },0)
  const patches:(Plate|undefined)[]=[]
  return {floor,seams,joins,patches}
}

function reflected(ctx:Ctx,s:Station,d:ReturnType<typeof platform.get>) {
  if(s.walker===undefined||s.sustain<.005)return
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<pools.length;i++) {
    const [x,y,w]=pools[i]
    const gain=heldNear(s,x,130)
    if(gain<.005)continue
    const warm=(i===2||i===5) ? .54 : .86
    ctx.globalAlpha=gain*warm*(.34+.66*s.glow)*(1-s.night*.22)
    const start=max(left,x-w-22),end=min(left+width,x+w+23)
    d.patches[i] ??= plate(start,265,end-start,90,b=>sheen(b,d.joins,x,y,w),0)
    place(ctx,d.patches[i]!)
  }
  ctx.restore()
}

function* ballast(b: Brush) {
  const {r,p,l,cut,motes,grad}=b
  const rng=dice(1127)
  const stones=['#25132d','#42294c','#241831','#482641','#57304b','#5c2a38','#1d162b','#30203b','#633743']
  const sun='#f98838'
  r(left,322,width,38,grad(left,318,0,42,'#171024','#28182d','#3a1d2c','#231328'))
  for(let i=0;i<2620;i++) {
    if(i && i%400===0)yield
    const x=left+floor(rng(width)),y=320+floor(rng(42))
    const size=1+floor(rng(4))
    const c=stones[floor(rng(stones.length))]
    cut(x,y,size+2,size,'#100c1e',1)
    if(size>1) cut(x+1,y-1,size+1,size,c,1)
    else r(x,y,2,1,c)
    if (rng()<.53) r(x+1,y-1,1+floor(rng(size)) ,1,rng()<.86?'#ad675741':'#fc864853')
    if(rng()>.96) p(x+1,y-1,'#d77143')
  }
  // Ties and paired rail clips.
  yield
  for(let x=left-33;x<825;x+=28) {
    const d = round((x-180)*.037)
    const w = 11+floor(rng(4))
    b.poly([x,324,x+w,324,x+w+d,359,x+d,359],'#130e21')
    const amber=abs(x-176)<65||abs(x-435)<88
    b.poly([x+1,324,x+w-2,324,x+w-2+d,359,x+1+d,359], amber?'#743232':'#4c263a')
    l(x+1,324,x+1+d,359,amber?'#db6738':'#884137')
    l(x+2,324,x+2+d,359,amber?'#97422e':'#5e2933')
    l(x+w-2,324,x+w-2+d,359,'#291022')
    for (let i=0;i<9;i++) {
      const h=floor(rng(34)), xx=x+2+floor(rng(w-4))
      l(xx+d*h/36,324+h,xx+d*(h+3)/36,327+h,'#240e256a')
    }
    for(const y of [335,345,355]) {
      const xx=x+round(d*(y-324)/36)
      cut(xx+1,y-1,w-2,3,'#160f23')
      r(xx+3,y-1,w-6,1,'#6f3341')
      p(xx+3,y-1,'#bc6c40')
      p(xx+w-4,y-1,'#9d5939')
    }
  }
  // Crushed granite against the beams and the shaded ends of each sleeper.
  yield
  const bed=dice(3210)
  for(let i=0;i<560;i++) {
    const x=left+floor(bed(width))
    const y=316+floor(bed(11))
    const w=2+floor(bed(6)), h=2+floor(bed(4))
    if(y<319 && x%68<15) continue
    cut(x,y,w+2,h+1,'#130e22',1)
    cut(x+1,y,w,h,stones[floor(bed(stones.length))],1)
    const catchLight=bed()>.8
    r(x+1,y,w-1,1,catchLight?'#a45759':'#653749')
    r(x+1,y+1,1,1,catchLight?'#ed9254':'#784044')
  }
  for(let x=left-33;x<825;x+=28) {
    const slope=round((x-180)*.037)
    for(const h of [335,357]) {
      const xx=x+round(slope*(h-324)/36)
      const hot=abs(xx-176)<65 || abs(xx-435)<78
      for(let i=0;i<6;i++) {
        const u=xx+floor(bed(9)),v=h+1+floor(bed(6))
        l(u,v,u+slope*.1,v+3,hot?'#f36b304a':'#dc77413e',2)
        if(hot && bed()<.7) p(u,v,'#ff9f47')
      }
    }
  }
  for(const y of [327,347]) {
    yield
    r(left,y,width,8,'#110c1d')
    r(left,y+2,width,2,'#512a3f')
    r(left,y+3,width,2,'#201122')
    r(left,y+6,width,1,'#61252a')
    r(left,y,width,2,'#682e37')
    r(left,y,width,1,grad(left,y,width,0,'#da7352','#846798','#bd6b48','#9f758b','#e48047','#9a7189','#f37945'))
    for(let i=0;i<175;i++) {
      const x=left+floor(rng(width))
      r(x,y,1+floor(rng(12)),1,rng()>.56?'#f48f599a':'#45234f82')
      if (rng()<.5) r(x,y+1,1+floor(rng(16)),1,'#9b483c')
      p(x,y+2+floor(rng(5)),rng()<.5?'#501e2b':'#a44831')
    }
    for(const [x,w] of [[31,37],[103,21],[225,51],[312,22],[487,37],[587,27],[676,52]]) {
      const a=x+(y===347?14:0)
      r(a,y,w,1,'#b29de4a2')
      r(a+3,y+1,w-5,1,'#7f4275ac')
      r(a-9,y+6,w+7,1,'#803434b5')
      r(a+5,y,7,1,'#f8beabab')
    }
    for (const anchor of [175,436]) {
      const X=anchor+(y===347?4:0), span=anchor===175?55:95
      halo(b.ctx,X,y,span+51,7,'#ea4f18',.32)
      halo(b.ctx,X,y,span,3,'#ff8b26',.47)
      for(let i=0;i<44;i++) {
        const u=2*rng()-1
        const x=round(X+span*u)
        if(rng()>.34*abs(u)) r(x,y,1+floor(rng(7)),1,rng()>abs(u)?'#fff099':sun)
        if(rng()>.6) p(x,y+1,'#ffbf58')
      }
    }
    // Below the polished head a darker web gives the metal some weight.
    r(left,y+2,width,1,'#21142ebf')
    r(left,y+7,width,2,'#140d22b3')
    for(let x=-79; x<770; x+=206) {
      const dx=x+(y===347?7:0)
      r(dx,y,2,6,'#201527')
      r(dx-10,y+3,22,3,'#452030')
      r(dx-9,y+3,19,1,'#713233')
      for(const u of [-7,-3,3,8]) {
        r(dx+u,y+4,2,2,'#201326')
        p(dx+u,y+4,'#9b4632')
      }
    }
  }
  motes(left,357,width,3,350,['#92534a','#44213c','#100d21'],44,2)
}

function grass(b: Brush, x: number, y: number, size: number, rng: ReturnType<typeof dice>, sun: boolean, phase: number) {
  const colors = sun?['#8f5223','#d28122','#f3b439','#9c6f29','#795128']:['#553036','#906334','#ad6224','#75442f','#422238']
  const {l,p,e}=b
  for(let i=0;i<8;i++) {
    const u = round(rng(size)-size*.5)
    const tip = x+u*1.45+phase*size*.23
    const h=2+round(rng(size))
    const c=colors[floor(rng(colors.length))]
    l(x+u*.6,y,x+u,y-h*.65, i%2===0?'#2b1a2a':c)
    l(x+u,y-h*.65,tip,y-h,c)
    if(i%3===0) p(tip,y-h,sun?'#ffe67e':'#daa34b')
  }
  if (size>10 && rng()<.72) {
    const X = x+round(rng(size))-size*.5+phase*2
    const h = size*.93+rng(7)
    l(x,y,X,y-h,sun?'#9d5f1c':'#6d3e2b')
    if(rng()<.55) {
      for(let j=0;j<4;j++) {
        const dx=X-(X-x)*j*3/h
        const dy=y-h+j*3
        e(dx+(j%2?1:-1),dy,1,1, j>1?'#8f5080':'#d67db1')
        p(dx+(j%2?1:-1),dy-1,'#ffc8cb')
      }
    } else {
      for(let j=0;j<5;j++) {
        const a=j*1.256637
        b.r(X+cos(a)*2,y-h+sin(a)*2,2,2,'#eb8b24')
        p(X+cos(a)*2,y-h+sin(a)*2,'#ffcf50')
      }
      p(X,y-h,'#863320')
      p(X-1,y-h,'#fff7ae')
    }
  }
}

function stone(b:Brush, x:number,y:number,w:number,h:number) {
  const {poly,path,l,p}=b
  const pts=[x-w,y,x-w+1,y-h*.6,x-w*.4,y-h,x+w*.4,y-h*.95,x+w*.84,y-h*.5,x+w,y]
  poly(pts,'#2d1d36')
  poly([x-w,y,x-w+2,y-h*.61,x-w*.37,y-h+1,x+w*.35,y-h+1,x+w*.64,y-h*.6,x+w*.49,y-h*.2,x+w*.3,y],'#543454')
  poly([x-w+1,y-h*.56,x-w*.4,y-h,x+w*.35,y-h*.96,x+w*.64,y-h*.56,x,y-h*.65,x-w*.56,y-h*.3], '#885461')
  path([x-w*.37,y-h,x+w*.35,y-h,x+w*.8,y-h*.5],'#e5996b')
  path([x-w*.03,y-h+2,x+w*.2,y-h*.65,x,y-h*.24],'#331831')
  l(x-w*.74,y-h*.64,x-w*.2,y-h*.87,'#b36a5d')
  p(x+w*.47,y-h*.82,'#ffce80')
  p(x-w*.5,y-h*.38,'#d98a62')
}

/** A bevelled oak threshold set into the path. Its drop ends in a pair of
 * ballast stones, preventing a sheer vertical join to the walking terrain. */
function thresholds(b: Brush) {
  const {ctx,r,p,poly,l,path,grad,motes}=b
  for(const side of [1,-1]) {
    const k=side>0?15:26
    const rng=dice(8107+side)
    ctx.save()
    ctx.translate(side>0?left:left+width,0)
    ctx.scale(side,1)
    // The earth rises in front of the end of the deck.
    poly([0,266,k+5,266,6,298,7,315,0,319],grad(0,266,0,51,'#583042','#ce7d5e','#da8c65','#b36655','#462640','#301830'))
    poly([0,290,4,293,6,292,8,298,13,296,23,305,14,313,27,318,27,321,0,320],grad(0,292,0,29,'#723e46','#46263e','#231730','#2b1d34'))
    motes(0,290,9,25,41,['#341939','#693349','#9f5d5274'],303,3)
    motes(0,306,18,13,38,['#422a3f','#36203b','#93545484'],1472,3)
    for(let i=0;i<29;i++) {
      const y=268+rng(25)
      const x=rng(k*(296-y)/30+1)
      r(x,y,1+floor(rng(3)),1,rng()<.53?'#fff7bb41':'#4017385c')
    }
    // A narrow pitch-finished cap has two brass spikes just proud of its face.
    poly([k,266,k+13,266,17,297,16,305,6,304,3,298],inkBlack)
    poly([k+1,267,k+12,267,15,296,5,296],grad(0,267,0,29,'#9d4f43','#834039','#a25642','#6e3235'))
    l(k+1,267,5,296,'#e8844e')
    l(k+3,268,7,295,'#be603b')
    l(k+9,268,12,295,'#482033')
    l(k+10,268,13,295,'#894338')
    l(k+2,267,k+12,267,'#f69853')
    r(6,296,8,1,'#f59453')
    r(7,298,9,6,'#562536')
    r(8,298,1,6,'#98413a')
    for(const y of [270,291]) {
      const x=round(k+5+(5-k)*(y-267)/30)
      r(x-1,y,3,2,inkBlack)
      r(x-1,y,2,1,'#c17047')
      p(x,y,'#ffe7a1')
    }
    for(let i=0;i<21;i++) {
      const y=269+floor(rng(22))
      const x=round(k+3+(4-k)*(y-267)/30+rng(6))
      l(x,y,x-.42*(k-4)/9,y+1+floor(rng(4)),rng()>.6?'#e48c535a':'#6a2f32aa')
    }
    stone(b,11,313,11,9)
    stone(b,24,318,7,6)
    grass(b,6,302,9,rng,false,.16)
    grass(b,19,310,13,rng,true,-.16)
    path([0,318,7,318,9,316,12,316,15,317],'#734352')
    // Carry the rose reflection across the splice into the landscape.
    for(const y of [327,347]) {
      r(0,y-1,15,1,'#d39262')
      r(0,y,19,1,'#ffd48c')
      r(0,y+1,18,1,'#b25949')
      r(0,y+2,21,1,'#51263b')
      r(0,y+5,21,1,'#4e263f')
      r(0,y+6,21,1,'#683044')
      r(0,y+7,21,1,'#2c182d')
      r(0,y+8,21,2,inkBlack)
      r(15,y,6,1,'#ed9254')
      r(21,y,3,1,'#ffcd84')
      r(26,y,2,1,'#ffbd72')
      p(32,y,'#ffca7e')
      const seam=y===327?15:21
      r(seam,y,2,7,inkBlack)
      r(seam-11,y+3,24,5,inkBlack)
      r(seam-10,y+3,22,4,'#73333b')
      r(seam-10,y+3,22,1,'#ac5540')
      for(const dx of [-8,-4,3,8]) {
        r(seam+dx,y+4,2,2,inkBlack)
        p(seam+dx,y+4,'#d57552')
      }
    }
    ctx.restore()
  }
}

// Distinct flower beds. Their seeds set the position of a stem, and three
// cels bend that same stem when the front of a gust reaches it.
const beds=[
  [-127,-86,9],[94,127,7],[250,337,19],[340,404,18],
  [405,456,6],[467,516,7],[557,618,17],[625,681,10],[686,766,18]
]
function cinquefoil(b:Brush, x:number, y:number, h:number, lean:number) {
  const {path,l,r,p}=b
  const stem='#a06f23', amber='#f99515', sun='#ffdf50'
  const X=x+round(lean*h*.29), Y=y-h
  path([x,y,x+lean,y-.34*h,x+lean*3,y-.67*h,X,Y+1],'#5f4424',2,1)
  path([x+lean,y-.34*h,x+lean*3,y-.67*h,X,Y+2],stem)
  for(const d of [-1,1]) {
    const u=x+round(lean*1.8),v=y-round(.42*h)+d*2
    l(u,v,u+d*5,v-3,'#775424',1,2)
    l(u+d*3,v-2,u+d*6,v-4,stem)
    p(u+d*6,v-4,'#ffa928')
  }
  for(const d of [-1,1]) {
    r(X+d*3-1,Y-1,3,2,amber)
    r(X+d*3,Y-2,2,2,sun)
    r(X+d*2-1,Y+1,2,2,'#dc7816')
    r(X+d*2-1,Y+1,2,1,sun)
    p(X+d*3,Y+2,amber)
  }
  r(X-1,Y-4,2,3,amber)
  p(X-1,Y-4,'#fff8a1')
  r(X-1,Y-1,2,3,'#893717')
  p(X,Y-1,'#ffc52d')
  p(X+1,Y-2,'#fff9aa')
}
function plants(b:Brush,index:number,wind:number) {
  const [start,end,count]=beds[index]
  const rng=dice(305+index*197)
  for(let i=0;i<count;i++) {
    const x=start+rng(end-start)
    const h=(x>400&&x<550?2:5)+floor(rng(12))
    grass(b,round(x),267+floor(rng(3)),h,rng,i%3!==0,wind)
  }
  if(index===0) stone(b,-108,269,13,7)
  if(index===3) {
    stone(b,356,268,21,14)
    stone(b,370,269,13,8)
  }
  if(index===6) stone(b,610,269,17,10)
  for (const x of [102,290,311,330,337,344,374,383,402,436,478,572,598,623,696,720]) {
    if(start<=x&&x<=end) grass(b,x,269,6+floor(rng(10)),rng,true,wind)
  }
  for(const [x,h,lean] of [[311,28,.43],[322,21,-.6],[397,13,.71],[410,16,-.5],[421,22,.68],[450,10,-.62],[595,20,-.53],[650,23,.7],[741,17,-.54]]) {
    if(start<=x&&x<=end) cinquefoil(b,x,267,h,lean+.27*wind)
  }
}
function fringe(b:Brush,wind:number) {
  const rng=dice(2371)
  for(const x of [-92,-79,-55,9,22,34,58,295,342,556,570,580,600,623,655,716,755]) {
    const y=x>550?297:300
    if(x<95 || x>548) {
      grass(b,x,y-2,8+floor(rng(9)),rng,true,wind)
      grass(b,x-7,y-1,5+floor(rng(6)),rng,false,0)
    }
    grass(b,x+14,326,6+floor(rng(7)),rng,false,.2)
  }
  for (let i=0;i<31;i++) {
    const x=left+floor(rng(width))
    grass(b,x,325,3+floor(rng(5)),rng,false,.1)
  }
  cinquefoil(b,27,296,28,.5+.28*wind)
  cinquefoil(b,44,297,13,-.7+.27*wind)
  cinquefoil(b,598,295,15,.63+.3*wind)
}

function flowers(i:number,phase:number) {
  const key=i*3+phase
  if(!breeze[key]) {
    const [start,end]=beds[i]
    const x=max(left,start-21),w=min(left+width,end+21)-x
    breeze[key]=plate(x,231,w,42,b=>plants(b,i,phase-1),.52,true)
  }
  return breeze[key]
}

function edge(phase:number) {
  return rim[phase] ??= plate(left,260,width,68,b=>fringe(b,phase-1),.51,true)
}

export function* preparePlatform() {
  yield* platform.prepare()
  // Each stem has just three cels. No dependence on clock or wind here.
  for(const phase of [1,0,2]) {
    if(rim[phase])continue
    for(let i=0;i<beds.length;i++) {
      flowers(i,phase)
      if(i===4)yield
    }
    edge(phase)
    yield
  }
}

export function drawPlatform(ctx: Ctx, s: Station) {
  const deck=platform.get()
  place(ctx,deck.floor,s.night)
  // The dark platform retains one amber pool long after sunset.
  const lamp = s.lamp * (.56+.44*s.night)
  halo(ctx,177,283,95,23,'#ff7d1e',lamp*.44)
  halo(ctx,180,284,62,10,'#ffac38',lamp*.28)
  halo(ctx,176,328,68,5,'#ff932c',lamp*.46)
  halo(ctx,176,347,53,3,'#ff702b',lamp*.38)
  place(ctx,deck.seams)
  reflected(ctx,s,deck)
  for(let i=0;i<beds.length;i++) {
    const [start,end]=beds[i]
    const phase=1+round(windAt(s,(start+end)*.5,252))
    place(ctx,flowers(i,phase),s.night)
  }
  // Replacement boards in later years keep their square-headed screw pattern.
  const {p,l,r}=ink(ctx)
  for (let i=0;i<s.age;i++) {
    const X=[360,555,89][i]
    const dx=back(X)-X
    l(X+dx,268,X,296,'#e7a35a2a',10)
    l(X+dx+1,268,X+1,296,'#662c2e5e')
    for(const y of [269,294]) for(const u of [2,8]) {
      const x=X+u+(y===269?dx:0)
      p(x,y,'#281625')
      p(x,y+1,'#f8b55b')
    }
  }
  if(!s.reduced) {
    // A clearing in the clouds carries a narrow glint along one rail.
    for(const y of [327,347]) {
      const f=(s.t+y*.38)%9.73
      if(f<2.5) {
        const x=round(373+f*53)
        const a=sin(f*1.2566)*s.glow*(1-s.night)
        halo(ctx,x,y,23,5,'#ff941c',a*.74)
        if(a>.19) r(x-2,y,6,1,'#ffe58f')
        if(a>.68) p(x,y,'#ffffd2')
      }
    }
  }
}

export function drawFringe(ctx:Ctx,s:Station) {
  const phase=1+round(windAt(s,28,292))
  place(ctx,edge(phase),s.night)
}

// Seeds caught in the updraft. X and Y are the head of a plant or a dusty
// ledge, then the height of the eddy and the offset within its period.
const drifts=[
  [-111,260,52,.9],[-74,262,39,.2],[-46,257,71,.7],[-17,251,81,.42],
  [13,289,54,.68],[33,275,84,.17],[62,291,61,.5],[89,264,104,.83],
  [113,249,62,.45],[151,219,86,.15],[185,139,39,.9],[203,151,49,.2],
  [237,141,32,.7],[246,260,70,.39],[276,245,82,.07],
  [304,254,57,.7],[309,236,71,.31],[327,247,50,.86],
  [357,243,56,.46],[370,254,73,.14],[385,253,52,.72],[405,258,39,.41],
  [429,260,47,.94],[459,252,45,.66],[474,257,62,.16],
  [495,258,41,.73],[533,254,47,.52],[553,246,72,.12],[571,264,66,.92],
  [585,256,44,.35],[603,262,72,.11],[621,264,69,.68],[644,248,40,.4],
  [675,264,74,.84],[697,257,50,.27],[717,258,62,.59],[738,253,39,.36]
]

/** The seeds have the same paths whether a note is held or released.
 * Sustaining keeps their warm afterimage, just as a struck key keeps its
 * vibration. This layer is behind the walker, clear of her silhouette. */
export function drawDrift(ctx:Ctx,s:Station) {
  if(s.walker===undefined || s.sustain<.005)return
  const {p,r}=ink(ctx)
  const alpha=ctx.globalAlpha
  for(const [x,y,height,phase] of drifts) {
    const gain=heldNear(s,x+9,119)
    if(gain<.025) continue
    const time=s.reduced?0:s.t
    const period=7.9+sin(x)*1.8
    const q=(phase+time/period)%1
    const fade=min(1,q*5,(1-q)*4)
    const turn=q*9.6+phase*4.2
    const up=round(y-2-height*q+3*cos(turn*.95))
    const drift=4*windAt(s,x,y)
    const east=round(x+q*20+6*sin(turn)+drift)
    const a=gain*fade*(.84+.16*cos(turn*2.1))
    if(a<.02) continue
    ctx.globalAlpha=alpha*a
    const bright=phase>.38
    halo(ctx,east,up,bright?13:8,bright?12:7,'#ff7d13',(.53+s.night*.15)*s.glow)
    halo(ctx,east,up,5,4,'#ffae1f',.73*s.glow)
    if(!s.reduced) {
      const trailing=4/height
      for(let i=1;i<=4;i++) {
        const angle=turn-trailing*2.4*i
        const dx=round(x+(q-i/height)*20+6*sin(angle)+drift)
        const dy=round(y-2-height*q+i+3*cos(angle*.95))
        ctx.globalAlpha=alpha*a*(.76-.15*i)
        p(dx,dy,'#ffae2c')
      }
    }
    ctx.globalAlpha=alpha*a
    if(bright) {
      r(east-1,up,3,1,'#ffc134')
      p(east,up-1,'#ffe75f')
    }
    p(east,up,'#fffec1')
  }
  ctx.globalAlpha=alpha
}
