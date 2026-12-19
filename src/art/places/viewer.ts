import type { Ctx, Room } from '../types'
import { headHeight, viewerPhase } from '../../game/eyepiece'
import { Brush, plate, ease, round, tau, coal, clamp } from './pixels'
import { homeInGlass, paintHome } from './homestead'

export function finder(p:Brush,s:Room,offset:number,home:HTMLCanvasElement,sky?:HTMLCanvasElement) {
  const glint=clamp(s.sustain)*s.glow
  if(glint>.001) {
    const y=191+headHeight[s.age]
    p.light(170,y,10,15,'#ffbc56',glint*.57)
    p.light(148,y+3,13,12,'#ffd47a',glint*.47)
    p.c.globalAlpha=glint
    p.h(169,y-2,3,'#ffdf98')
    p.v(171,y-1,4,'#ffba63')
    p.c.globalAlpha=1
  }
  const t=viewerPhase(s.look??0)
  if(!t)return
  const on=ease(t/.24)
  const w=s.reduced?11:round(11*on)
  if(w>0) {
    const y=179+headHeight[s.age]
    p.fill(132-w,y-4,w,9,'#22132c')
    p.h(132-w,y-4,w,'#a15f5a')
    for(let j=1;j<w;j+=3) p.v(132-j,y-3,7,'#494161')
    p.oval(132-w,y,2,6,coal)
    p.h(131-w,y-5,2,'#a2939f')
  }
  const open=ease((t-.11)/.28)
  if(open<=0) return
  p.c.save()
  p.c.translate(31-offset,49)
  p.c.globalAlpha=open
  glass(p,s,home,sky)
  p.c.restore()
}

const optics = plate(200,200)
let field:Ctx | undefined

// Split the painted shore over ordinary walking frames, just like the
// banks and instrument, so operating the viewer is cheap on first use.
export function* lensPlates(age:Room['age']) {
  optics(0,eyepiece)
  yield
  return yield* paintHome(age)
}

function eyepiece(p:Brush) {
  p.oval(100,100,98,98,coal)
  p.oval(100,100,96,96,p.down(4,192,'#e6ad71','#44567c','#261937','#6a414b','#372539'))
  p.oval(100,100,94,94,p.down(6,188,'#4c4662','#211638','#110d22'))
  p.oval(100,100,90,90,'#090d1a')
  p.oval(100,100,88,88,'#342a48')
  for(let j=0;j<90;j++) {
    const a=tau*j/90
    p.line(100+94*Math.cos(a),100+94*Math.sin(a),100+91*Math.cos(a),100+91*Math.sin(a),
      j%5?'#120f23':'#827594')
  }
  for(let j=0;j<4;j++) {
    const a=tau*(j+.5)/4, x=100+94*Math.cos(a), y=100+94*Math.sin(a)
    p.oval(x,y,3,3,'#141125')
    p.oval(x,y,2,2,'#85514a')
    p.h(x-1,y-1,3,'#fbb75d')
    p.dot(x,y,coal)
  }
}

function glass(p:Brush,s:Room,home:HTMLCanvasElement,sky?:HTMLCanvasElement) {
  field ??= (() => {
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=200
    return canvas.getContext('2d')!
  })()
  field.clearRect(0,0,200,200)
  field.drawImage(optics(0,eyepiece),0,0)
  field.save()
  field.beginPath()
  field.arc(100,100,87.5,0,tau)
  field.clip()
  const q=new Brush(field)
  q.fill(0,0,200,200,q.down(0,200,'#432451','#ed8159','#2d1e42'))
  if(sky) field.drawImage(sky,329,129,200,200,0,0,200,200)
  homeInGlass(q,s,home)
  const vignette=field.createRadialGradient(100,100,51,100,100,88)
  vignette.addColorStop(0,'#120c2200')
  vignette.addColorStop(.8,'#100c2117')
  vignette.addColorStop(1,'#0d0d1cbc')
  q.fill(0,0,200,200,vignette)
  q.light(45,63,24,23,'#acbdff',s.glow*.1)
  field.restore()
  p.c.drawImage(field.canvas,0,0)
}
