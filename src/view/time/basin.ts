import type { Ctx } from '../../art/types'
import { grain, Print, mix as tint } from '../../art/valley/ink'
import { plate } from './atlas'
import { clamp, dice, mix, smooth, type Moment, type Point, type Stage } from './model'
import { dot, halo, layer, light, line } from './paint'

export function outlook(s:Moment,p: Stage) {
  const step=smooth(.001,.235,s.scale)
  const scale=Math.pow(.008,step)
  const x=mix(320,268,smooth(.03,.218,s.scale))-clamp(s.distance*scale,-904,904)
  const base=p.plane(320-p.pan,278)
  const y=mix(base,190,smooth(.043,.208,s.scale))
  const alpha=1-smooth(.155,.234,s.scale)
  const visible=smooth(747,436,Math.abs(s.distance))
  const map=(pt: Point)=>({x:x+(pt.x-320)*scale,y:y+(pt.y-base)*scale})
  return {x,y,base,scale,step,alpha,visible,map}
}
export type Outlook = ReturnType<typeof outlook>

/** Close foreground beats. These trees belong to the slope in front of
 * the platform, and give the little building somewhere to stand when the
 * camera draws back through and beyond the mountains. */
const bluff=plate(function* () {
  const film=new Print(864,202)
  const r=dice(72883)
  for(let x=0;x<864;x++) {
    if(x%26===0)yield
    for(let y=0;y<202;y++) {
      const m=grain((x+.22*y)*.037,y*.035)
      const light=clamp((1-y/142)*(.58+.48*m))
      let col=tint(0x0d112c,0x21152d,light)
      const d=grain((x-.13*y)*.105,y*.085)
      col=tint(col,0x583053,clamp((light*.63+d*.61)-.61))
      if(r()>.965)col=tint(col,0xb6564c,.065+.1*r())
      film.dot(x,y,col)
    }
  }
  return film.bake()
})

function pine(c:Ctx,x:number,y:number,h:number,id:number) {
  const rng=dice(id*57)
  const top=y-h
  const drift=(rng()-.5)*h*.07
  const col=id%3===0?'#121026':'#151127'
  line(c,x,y,x+drift,top,col,2)
  for(let j=0;j<h*.55;j++) {
    const f=j/(h*.55)
    const H=top+f*h
    const r=.9+h*.131*f
    const w=.63+rng()*.53
    const dx=x+drift*(1-f)
    for(const d of [-1,1]) {
      const width=r*w*(.55+rng()*.51)
      line(c,dx,H,dx+d*width,H+width*.48,col,2,2)
      if(rng()>.48) dot(c,dx+d*(width-1),H+width*.48,id%3===0?'#52233c':'#43203a',2)
      if(d<0 && rng()>.83) dot(c,dx+d*width,H+width*.39,'#af4f3f')
    }
  }
}

// Set the tree shapes once. A branch keeps its length and asymmetry as
// the camera recedes, including when another tree is outside the crop.
const rim=plate(function* () {
  const b=layer(32*31,68)
  for(let id=0;id<31;id++) {
    if(id%7===0)yield
    pine(b,id*32+15,65,64,id+121)
  }
  return b.canvas
})
const spruce=plate(function* () {
  const b=layer(936,242)
  for(const direction of [-1,1]) {
    for(let i=0;i<15;i++) {
      if(i%4===0)yield
      const off=direction<0 ? 0 : .35
      const dx=direction*(366+Math.sin(i*15.59+off)*63)
      const base=173+dx*.043+33+5*Math.cos(i*.92)
      const height=72+95*Math.sin(i*8.13+off)**2
      pine(b,468+dx,base,height,97+i+direction*51)
    }
  }
  return b.canvas
})

export function foothill(c: Ctx,s:Moment,l:Outlook) {
  if(l.alpha<=0 || l.step<=0) return
  const h=smooth(0,.035,s.scale)
  const z=clamp(l.scale)
  const half=386*z
  const d=s.reduced ? 0 : Math.tanh(s.distance/681)*61
  const root=l.x
  const base=l.y+16*z
  const slope=(x:number)=>{
    const u=Math.max(0,Math.abs(x-root)-half)
    return base + (x-root)*.043 + Math.min(75,u*.27) + Math.min(1,u/50)*
      (Math.sin(u*.058)*5 + grain((x-root)*.041,4)*14 + grain((x-root)*.018,5.7)*7)
  }
  c.save()
  c.globalAlpha=l.alpha*h
  c.beginPath()
  c.moveTo(0,360)
  for(let x=0;x<640;x+=2) c.lineTo(x,Math.floor(slope(x)))
  c.lineTo(640,Math.floor(slope(640)))
  c.lineTo(640,360)
  c.closePath()
  c.save()
  c.clip()
  c.drawImage(bluff(),Math.round(111*-1-d),Math.round(base-36),864,233)
  c.restore()
  const r=dice(913)
  const t=s.reduced ? 0 : s.t
  for(let j=0;j<241;j++) {
    const u=j/241
    const x=root-282*u+124*Math.sin(7.2*u)
    const y=base+8+164*u+Math.sin(8*u)*18
    // Consume the same samples on either side of the horizon. A newly
    // revealed house must never move the rest of the lights down the road.
    const a=.12+.45*r()
    const dx=x+22*r()-11, dy=y+(r()-.5)*14
    const width=1+Math.floor(r()*2)
    if(y<slope(x)) continue
    c.globalAlpha=l.alpha*h*a
    dot(c,x,y,'#eb8660',2)
    if(j%3===0) {
      dot(c,dx,dy,'#ffe583',width)
      if(j%27===0) halo(c,dx,dy,5,3,'#ff7b14',.61*s.glow)
    }
  }
  for(let direction=-1;direction<=1;direction+=2) {
    const start=root+direction*(half-22*z)
    const trees=dice(441+direction)
    for(let j=0;j<108;j++) {
      const x=start+direction*j*3
      const fraction=.24+(.94*trees())**2
      if(x< -16 || x>656)continue
      const y=slope(x)
      const k=grain(j*.017,direction*5)
      c.globalAlpha=l.alpha*h
      const tall=Math.max(2,Math.round((3+28*z+17*k)*fraction))
      const kind=(j+direction*17+31)%31
      const w=Math.max(2,Math.round(tall*.28))
      c.drawImage(rim(),kind*32,0,32,68,Math.round(x)-w,Math.round(y)+2-tall,2*w+1,tall+2)
      if(j%5===0) {
        const shade=.35+.27*Math.sin(.58*t+j)
        light(c,x,y+4,shade,s.glow)
      }
    }
  }
  c.restore()
}

/** Near spruce branches overlap the platform's exposed support walls. */
export function firs(c:Ctx,l:Outlook) {
  const q=l.scale
  const amount=smooth(.996,.65,q)*smooth(.007,.07,q)
  if(!amount) return
  c.save()
  c.globalAlpha=l.alpha*amount
  c.drawImage(spruce(),l.x-468*q,l.y-173*q,936*q,242*q)
  c.restore()
}

export function lamp(c:Ctx,s:Moment,l:Outlook) {
  if(l.alpha<=0 || l.step<.12) return
  const strength=smooth(.12,.64,l.step)*l.alpha*l.visible
  if(strength<.01)return
  const x=l.x
  const y=l.y
  c.save()
  c.globalAlpha=strength
  halo(c,x,y,52,15,'#ff6717',s.glow*.49)
  for(let j=0;j<5;j++) {
    const dx=(j-2)*Math.max(2,134*l.scale)
    const yy=y+dx*.044
    light(c,x+dx,yy,.83,s.glow)
  }
  c.restore()
}
