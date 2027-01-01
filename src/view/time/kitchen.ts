import type { Age, Ctx } from '../../art/types'
import type { Trace } from '../../game/memory'
import { wire as timing } from '../../game/timeline'
import { clamp, smooth, type Moment, type Point } from './model'
import { dot, filament, halo, light, line } from './paint'

const cream='#fff0ac', red='#ff5243', brass='#ffa652'
const round=Math.round

/** A point on the wire outside the window. Between pins it has a little
 * of the weight of the washing. The wire never doubles back on itself. */
type Wire = (x:number)=>number

function washing(c:Ctx,age:Age,x:number,wire:Wire,k:number,t:number) {
  const cloth=(left:number,w:number,h:number,shade:string,shirt=false)=>{
    const a=round(x+left*k), top=wire(a),width=round(w*k)
    const turn=round(Math.sin(t*2+left*.17)*k)
    const height=round(h*k)
    for(let j=0;j<height;j++){
      const u=j/height
      const at=a+round(turn*u)
      dot(c,at,top+j+1,shade,width)
      dot(c,at,top+j+1,shade===red?'#ff9d5d':'#fffac6')
      dot(c,at+width-1,top+j+1,shade===red?'#de3840':'#e98964')
      if(k>1.32)dot(c,at+round(width*.62),top+j+1,shade===red?'#ee3131':'#ffa760')
      if(shirt&&u<.4) {
        const sleeve=round((w>4?2:1)*k)
        dot(c,at-sleeve,top+j+1,j?shade:'#ffbd70',sleeve+1)
        dot(c,at+width,top+j+1,j?shade:'#ffbd70',sleeve)
        if(!j)dot(c,at+round(k),top+1,'#431732',width-2*round(k))
      }
    }
    dot(c,a+turn,top+height,shade===red?'#ff6a45':'#ffdb91',width-1)
    if(k>1)dot(c,a+turn+1,top+height+1,shade,round(width*.59))
    dot(c,a,top-1,cream)
    dot(c,a+width-1,top,cream)
  }
  const sock=(left:number)=>{
    const a=round(x+left*k),b=wire(a)
    const w=round(2*k),h=round(5*k)
    const dx=round(Math.sin(t*2+left*.17))
    line(c,a,b+1,a+dx,b+h-1,red,w)
    line(c,a,b+1,a+dx,b+h-1,'#ff794a')
    dot(c,a+dx,b+h-1,'#ff473c',2*w,w)
    dot(c,a+dx+1,b+h-2+w,'#dc3a3d',2*w-2)
    dot(c,a+dx+2*w-2,b+h-1,'#ff9950')
    dot(c,a+dx+2*w-1,b+h-1,'#ffac70')
    dot(c,a,b,cream,w,Math.max(1,round(k)))
  }
  if(age===0 || age===3){
    cloth(-26,5,6,'#ffc285')
    sock(-19)
    sock(-13)
  } else if(age===1){
    cloth(-26,5,6,'#ffc285')
    cloth(-17,5,8,red,true)
  } else {
    cloth(-26,5,8,red,true)
    cloth(-17,3,5,'#ffc285',true)
    sock(-12)
  }
}

/** Sparse turned leaves catch the same light as the pegs. Only an older
 * tree has a limb strong enough for the plank and its two lengths of rope. */
function branches(c:Ctx,age:Age,x:number,floor:number,k:number,t:number,glow:number) {
  const X=(u:number)=>round(x+u*k)
  const Y=(v:number)=>round(floor-v*k)
  const h=[8,16,19,21][age]
  const root=X(23)
  line(c,root,floor,X(22),Y(h),'#ae5243',round(k))
  line(c,root,Y(1),X(22),Y(h*.63),'#ff994e')
  line(c,root,Y(h*.48),X(26),Y(h*.79),brass)
  line(c,X(22),Y(h*.54),X(19),Y(h*.82),brass)
  if(age===0) {
    line(c,X(21),Y(6),X(21),floor,'#a75c4c')
    dot(c,X(21),Y(3),red,round(4*k))
  } else if(age===1){
    dot(c,X(18),Y(9),'#72242f',round(7*k),round(7*k))
    dot(c,X(19),Y(8),brass,round(5*k),round(5*k))
    line(c,X(17),Y(8),X(21),Y(12),cream)
    line(c,X(21),Y(12),X(25),Y(8),cream)
    dot(c,X(20),Y(7),'#421535',round(2*k),round(2*k))
    dot(c,X(21),Y(4),cream,round(4*k))
  } else {
    const d=round(k*1.4*Math.sin(t*2.18))
    // Keep the far wire behind the two thin swing ropes.
    dot(c,X(15),Y(10),'#150f2e',round(7*k),round(8*k))
    line(c,X(23),Y(10),X(19),Y(13),'#db7844',1,2)
    line(c,X(19),Y(13),X(15),Y(14),brass)
    for(const i of [16,21]){
      line(c,X(i),Y(i===16?14:12),X(i)+d,Y(2),'#ffe287')
      dot(c,X(i)+d,Y(3),brass,round(k))
    }
    dot(c,X(15)+d,Y(2),red,round(8*k),round(2*k))
    dot(c,X(15)+d,Y(2),cream,round(8*k))
  }
  const span=[.42,.69,.88,1][age]
  halo(c,root,Y(h),9*k,8*k,'#fa602f',.34*glow)
  for(const [i,j] of [[-6,1],[-4,2],[0,3],[3,2],[5,-1],[-2,-1],[2,0],[1,-3],[4,-3],[-5,-2]]){
    const a=X(22+i*span),b=Y(h+j*span)
    const w=round(k*(age===0?.6:1.34))
    line(c,X(22),Y(h-3),a,b,'#a14938')
    dot(c,a-w,b,'#ad4233',2*w+1,w)
    dot(c,a-w,b-1,age<2?'#ed9a47':'#ff622c',2*w)
    dot(c,a,b-2,i<=1?cream:brass)
    if(k>=1.25)dot(c,a+w,b-1,'#ffa13f')
  }
}

/** The round attic light sits directly above the brightest point of
 * the kitchen, as it does on the other side of the valley. */
function gable(c:Ctx,age:Age,x:number,floor:number,k:number,glow:number,strength:number) {
  const X=(u:number)=>round(x+u*k)
  const Y=(v:number)=>round(floor-v*k)
  const edge=age===3?'#bde8ff':'#ffad58'
  const mid=age===3?'#4e75a6':'#852d37'
  const dark='#341932'
  const span=(a:number,b:number,h:number,tint:string)=>dot(c,X(a),Y(h),tint,X(b)-X(a)+1)
  dot(c,X(-7),Y(11),dark,X(14)-X(-7),Y(0)-Y(11))
  dot(c,X(8),Y(21),'#963839',round(3*k),round(5*k))
  span(7,11,21,brass)
  line(c,X(8),Y(20),X(8),Y(16),'#cb7247')
  const depth=Y(10)-Y(19)
  for(let i=0;i<=depth;i++){
    const u=i/depth,w=round(8*k*u)
    const end=round((8+8*u)*k)
    dot(c,x-w,Y(19)+i,dark,w*2+1)
    dot(c,x+w,Y(19)+i,age<3&&i%4===2?'#bd493d':mid,end-w)
    if(i%3===1&&w>2)dot(c,x-w+1,Y(19)+i,'#834035',w*2-1)
  }
  if(k>1.12)for(const h of [2,4,6,8,10]){
    span(-6,-5,h,'#bc6a4a')
    span(5,6,h,'#9d4337')
  }
  line(c,X(0),Y(19),X(10),Y(17),edge)
  line(c,X(10),Y(17),X(16),Y(10),edge)
  line(c,X(6),Y(10),X(16),Y(10),edge)
  if(age===3)for(let i=2;i<9;i+=3)line(c,X(i),Y(18),X(i+6),Y(10),'#80bcd9')
  line(c,X(-8),Y(10),X(0),Y(19),cream)
  line(c,X(0),Y(19),X(8),Y(10),cream)
  for(const i of [-7,7,13])line(c,X(i),Y(10),X(i),Y(0),'#df783e')
  span(-7,14,0,'#fd9556')
  span(-5,5,2,'#ffae61')
  span(-6,6,9,'#cc5541')
  span(8,13,8,'#b7533a')
  span(8,12,-1,brass)
  dot(c,X(9),Y(8),'#df6336',round(3*k),round(8*k))
  dot(c,X(9),Y(7),age>=2?cream:'#ffc763',round(3*k),round(3*k))
  span(9,11,3,'#742939')
  dot(c,X(-4),Y(8),'#f68036',X(4)-X(-4),Y(2)-Y(8))
  dot(c,X(-3),Y(7),cream,X(3)-X(-3),Y(2)-Y(7))
  line(c,x,Y(8),x,Y(2),'#bc5633')
  span(-4,3,6,'#ed913c')
  halo(c,x,Y(5),14*k,12*k,'#ff7833',glow*(.24+.26*strength))
  dot(c,X(-1),Y(14),'#fff0a2',round(3*k),round(3*k))
  dot(c,x,Y(13),'#ff9741')
  if(k>1){
    dot(c,X(-1),Y(14),'#9a4934')
    dot(c,X(2)-1,Y(14),'#9a4934')
    line(c,x,Y(14),x,Y(11),'#ce8039')
  }
  light(c,x,Y(14),.54+strength*.17,glow)
  light(c,x-1,Y(4),.63+strength*.27,glow)
}

/** One line, threaded through only the windows the player looked at.
 * It catches the travelling copper light just as it arrives from the hand. */
export function kitchen(c:Ctx,s:Moment,m:Trace,x:number,y:number):Point {
  if(!m.house)return {x,y}
  const visits:Age[]=[m.age]
  for(const q of s.history.traces)if(q.house && q.t>=m.t && !visits.includes(q.age))visits.push(q.age)
  const count=visits.length
  const k=[0,1.77,1.48,1.2,1][count]
  const pitch=round(58*k)
  const half=(count-1)*pitch/2
  const reach=half+round(29*k)+[0,17,10,5,3][count]
  const center=round(clamp(x,283+reach,535-reach))
  const left=round(center-reach),right=round(center+reach)
  const t=s.reduced?0:s.inspect
  const wire:Wire=u=>round(y-8+(u-center)*.018-4*((u-center)/reach)**2+
    1.38*Math.sin((u-center)*Math.PI*2/pitch))
  const phase=(t*timing.speed%3.75-timing.start)/timing.length
  const bead=left+(right-left)*phase
  const aura=s.glow
  const path:Point[]=[]
  for(let i=left;i<=right;i++)path.push({x:i,y:wire(i)})
  c.save()
  const a=c.globalAlpha
  filament(c,path,'#ffd28a','#ed743e',.83,aura)
  for(let j=0;j<count;j++){
    const age=visits[j]
    const cx=round(center-half+j*pitch)
    const floor=round(wire(cx)+6*k)
    const size=1-smooth(0,20*k,Math.abs(bead-cx))
    washing(c,age,cx,wire,k,t)
    branches(c,age,cx,floor,k,t,aura)
    gable(c,age,cx,floor,k,aura,size)
    for(let i=1;i<=6;i++){
      c.globalAlpha=a*(.8-i*.1)
      const wave=2*Math.sin(t*1.86+i*3.61)
      dot(c,cx+wave-k*(4-i*.46),floor+1+i,i%2?brass:cream,round(k*(8-i)))
    }
    c.globalAlpha=a
    halo(c,cx,floor+4,k*13,7,'#f56930',aura*(.22+.37*size))
  }
  if(phase>0&&phase<1)light(c,bead,wire(bead),.71,aura)
  c.restore()
  return path[0]
}
