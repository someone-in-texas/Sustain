import type { Ctx, Room, Ripple } from '../types'
import { STAGE } from '../../game/map'
import { Brush, plate, stagedPlate, scenery, clamp, pitch, round, ease, ink, coal, tau } from './pixels'
import { lupine, rushes, seedheads, spruce, stones } from './bank'

const west=-128, span=896, waterline=203
const shore=stagedPlate(span,107,farShore,west,98)
const dock=stagedPlate(span,175,boardwalk,west,185)
const bank=stagedPlate(span,360,shoreBank,west,0)
const near=stagedPlate(span,107,nearBank,west,253)
const rakes=plate(span,160,west,200)
let glass: HTMLCanvasElement | undefined

const windows: [number,number,number][] = [
  [63,187,4],[87,188,3],[114,192,3],[217,192,6],[234,192,2],[286,197,2],
  [321,198,1],[476,194,3],[484,193,3],[526,188,7],[553,182,7],[571,185,3],[591,190,3]
]

function* farShore(p:Brush,age:number) {
  // Treeline follows the basin of the far mountain, leaving its notch intact.
  p.c.save()
  p.c.beginPath()
  p.c.rect(-27,127,694,79)
  p.c.clip()
  const r=pitch(310972)
  const slope=(x:number)=>Math.min(1,Math.abs(x-401)/369)**1.6
  for(let x=west;x<768;x++) {
    const distance=slope(x)
    const y=round(202-24*distance-2*Math.sin(x*.06)-1.4*Math.sin(x*.012)-r()*2)
    p.v(x,y,205-y,'#4e2f53')
    p.v(x,y+2,205-y-2,'#3c2546')
    p.v(x,y+6,Math.max(0,199-y),'#231933')
    if(r()<.18) p.h(x,y+1,1+r()*2,'#8b4d5f')
    if(x%384===256) yield
  }
  for(let i=0;i<750;i++) {
    if(i%240===0) yield
    const x=west+r()*span
    const f=slope(x)
    const shade=['#282042','#1b1831','#29193b','#4f2b49'][round(r()*3)]
    const ground=round(203-f*13-r()*4)
    const h=round(2+(f*16+6)*r())
    p.v(x,ground-h,h,shade)
    for(let k=0;k<h;k+=2) {
      p.h(x-r()*k*.2,ground-h+k,1+r()*k*.37,shade)
    }
  }
  for(const [x,y,size] of windows) {
    const w=4+size
    p.fill(x-w,y-1,2*w,204-y,'#2d1930')
    p.poly([x-w-1,y-1,x,y-4-size*.39,x+w+1,y-1],'#21182f')
    p.line(x-w,y-2,x,y-4-size*.39,'#854251')
    p.fill(x-1,y,2,2,'#ff994b')
    p.dot(x,y,'#fff1a2')
    if(size>3) {
      p.fill(x-5,y,2,2,'#f08041')
      p.h(x+4,y+1,2,'#ffd261')
      p.oval(x,y-3,1,1,'#f7a546')
      if(age>0) p.h(x-4,y-2,9,'#b85b3c')
    }
    p.light(x,y,7,4,'#ec4a1d',.75)
    for(let j=0;j<12;j++) {
      const d=r()-.5
      p.dot(x+39*d,y+4+r()*5,r()>.7?'#ff9d42':'#f26644')
    }
  }
  for(let i=0; i<450;i++) {
    const x=west+span*r(),y=round(201-r()*(1+slope(x)*9))
    p.h(x,y,2+r()*4,r()>.67?'#5a3146':'#271b31')
  }
  p.h(west,203,span,'#140f2b')
  p.h(west,204,span,'#896077')
  for(let i=0;i<90;i++) p.h(r()*640,203,r()*9,'#dd7b4e')
  p.c.restore()
}

function wake(p:Brush) {
  const r=pitch(10214)
  for (let i=0;i<2020;i++) {
    const x=-110+r()*851
    const f=r()
    const y=205+154*f
    const w=round(1+r()*(4+f*15))
    p.h(x,y,w,r()>.58?'#ffbab328':'#0d173446')
    if(r()>.58) p.h(x+w*.3,y+1,w*.4,'#150f2942')
  }
  p.fill(west,267,span,89,p.down(267,89,'#100c2412','#17122a96','#100e2416','#1d133638'))
}

/** Mirror world layers already drawn this frame, including the particular lit windows.
 * A lightly dispersive surface compresses the vertical field enough to catch the spiral.
 */
function reservoir(p:Brush,s:Room,offset:number,far:HTMLCanvasElement,glass:HTMLCanvasElement,valley?:HTMLCanvasElement) {
  const c=p.c
  const time=s.reduced?0:s.t
  c.drawImage(far,west,98)
  const g=glass.getContext('2d')!
  g.imageSmoothingEnabled=false
  g.clearRect(0,0,640,205)
  g.drawImage(valley ?? c.canvas,0,0)
  if(valley) g.drawImage(far,offset+west,98)
  c.save()
  c.beginPath()
  c.rect(-20,204,680,156)
  c.clip()
  p.fill(-20,204,680,156,p.down(204,156,'#6b4869','#64436e','#291c49','#171735'))
  const breeze=(s.reduced?.2:.5+s.wind*.5)*(1-s.sustain*.42)
  for(let y=205;y<360;y++) {
    const d=(y-waterline)/156
    const f=Math.sin(y*.53-time*1.9)
    const j=Math.sin(y*4.1+time*.79)
    const r=Math.sin(time*1.19-y*2.13)
    const dx=round(breeze*(1+5*d)*(f+j*.66+r*.5))
    const sy=round(clamp(205-(y-204)*1.3 + (1+2*d)*(f+j)*breeze,0,204))
    // Shift the bright and dark slivers in opposite directions. Hold still under the pedal.
    c.drawImage(glass,0,sy,640,1,-offset+dx,y,640,1)
    if(dx>0) c.drawImage(glass,0,sy,1,1,-offset,y,dx,1)
    if(dx<0) c.drawImage(glass,639,sy,1,1,640-offset+dx,y,-dx,1)
  }
  p.fill(-20,204,680,156,p.down(204,156,'#210f3359','#6e355438','#29134378','#16163764','#130e2783'))
  c.drawImage(rakes(0,wake),west,200)
  const r=pitch(108)
  for (const [x,y,n] of windows) {
    const b=204+round((203-y)*.68)
    p.light(x,b,7,11,'#ff7626',.26*s.glow)
    for(let i=0;i<4+n;i++) {
      const q=r()
      const a=x+Math.sin(time*1.1+q*32)*2
      p.h(a-r()*2,b+q*19-4,1+r()*3,r()>.48?'#f38b4b':'#ffdc7788')
    }
  }
  const camera=STAGE.lake.x-offset
  const sun=442-(s.reduced?0:round(40*Math.tanh(camera/6000)))-offset
  const day=1-ease((s.night-.17)/.8)
  const trail=.32+s.sustain*.68
  p.light(sun,228,68,42,'#ff8632',.53*s.glow*day)
  p.light(sun,240,21,44,'#ffbe5d',.39*s.glow*day)
  p.light(sun,323,47,49,'#ff8e32',.37*s.glow*day)
  for(let i=0;i<305;i++) {
    const d=r(), y=213+d*154
    const spread=(r()-.5)*(39+47*d)
    const u=i*1.25
    const x=sun+spread+Math.sin(y*.35-time*1.1)*7 + Math.sin(time*.78+u)*7
    const glow=.5+.5*Math.sin(y*.43-time*1.39+u)
    const intensity=(day*.9+(1-day)*.12)*(.41+glow*.59)*(1-d*.5)
    c.globalAlpha=clamp(intensity*(1-Math.abs(spread)*.019)*1.2)
    const hue=s.night>.76?'#d3ccff':glow<.5?'#ff9530':glow<.84?'#ffc65d':'#fff3b3'
    p.h(x,y,1+r()*8*(.78+trail),hue)
  }
  // Silver glints on moving water, much quieter than the sun track.
  for(let i=0;i<245;i++) {
    const x=r()*786-67
    const d=r()
    const v=clamp((Math.sin(time*.87+51*r())-.18)*1.2)
    const a=x+Math.sin(time*.4+d*41)*7
    c.globalAlpha=(.07+v*.35)*(1+s.sustain*.7)
    const y=207+d*158
    p.h(a,y,1+6*r()*(.7+d),r()>.55?'#a7c1ff':'#ffd4ad')
  }
  c.globalAlpha=1
  if(s.sustain>.008) sunlight(p,s,sun)
  c.restore()
}

/** The reflected sun (or afterglow) stretches all the way to this side of
 * the pier. Form the reflection out of facets of water. As the pedal sinks
 * each facet broadens towards the next, and backlit crests catch the light. */
function sunlight(p:Brush,s:Room,sun:number) {
  const c=p.c
  const t=s.reduced?0:s.t
  const power=s.sustain
  const strength=power*(.51+.49*s.glow)*(s.reduced?.79:1)*(1-.2*s.night)
  const spread=.4+.6*power
  p.light(sun,246,118*spread,33,'#ff7620',power*s.glow*.63)
  p.light(sun-29,335,145*spread,35,'#ff772a',power*s.glow*.49)
  const r=pitch(208712)
  for(let y=205;y<360;y++) {
    if(y>=266 && y<302) continue
    const near=y>301
    const z=near?(y-302)/57:(y-205)/61
    const swell=.88+.18*Math.sin(y*.29+t*.42)+.14*Math.sin(y*.42-t*.36)
    const half=(near?58+z*43:8+54*z)*spread*swell
    const offset=Math.sin(y*.78-t*.77)*.18 + .13*Math.cos(y*2.75-t*.91)
    const center=sun+(near?-24-z*20:-z*15)+offset*half+5*Math.sin(y*.17-t*.48)
    const h=.5+.5*Math.sin(y*1.52+t*1.08+Math.sin(y*.83+t*.4))
    // Warm trough, deep red at the outer edges, white where the water
    // meets the last of the sky. Width varies with the angle to the eye.
    c.globalAlpha=strength*(.08+.2*h)
    p.h(center-half,y,half*2,h<.27?'#722c42':'#ff882a')
    c.globalAlpha=strength*(.16+.36*h)
    const w=(.18+h*.56)*half
    p.h(center-w,y,w*2,h<.22?'#eb7151':'#ffbe44')
    for(let i=0;i<6;i++) {
      const side=(r()-.5)*2.45
      const phase=t*(.95+.49*r())+r()*tau
      const v=.5+.5*Math.sin(phase)
      const x=center + half * side + Math.cos(phase)*5
      const length=round((2+15*r())*(.54+v*.58)*spread)
      const bright=v*.5+h*.42+(1-Math.abs(side))*.37
      c.globalAlpha=strength*clamp(bright+.11)*(.55+h*.45)
      p.h(x-length/2,y,length,bright>.78?'#fff8c0':bright>.56?'#ffde67':'#ff9c38')
      if(bright>1.03) p.h(x-length*.3,y-1,length*.6,'#fffce1')
    }
  }
  c.globalAlpha=1
  // Lamps on the opposite bank grow into separate, wavering paths.
  for(const [x,span] of [[63,17],[113,12],[219,30],[237,15],[321,14],[482,19],[526,32],[554,14]]) {
    c.globalAlpha=1
    p.light(x,213,12,span,'#ff761a',power*s.glow*.39)
    for(let j=0;j<span;j++) {
      const u=j/span
      const width=(2+r()*(5+11*u))*spread
      const f=.74+.26*Math.cos(t*.91+x+j*1.41)
      const pos=x + Math.sin(t*.78+j*2.9)*u*6 + (r()-.5)*5
      c.globalAlpha=strength*f*(1-u*u)
      p.h(pos-width/2,204+j,width,j%3===0?'#ff9d34':j%3===1?'#fff2ad':'#f58b46')
    }
  }
  c.globalAlpha=1
}

const skips = [0,.32,.535,.69]
const afterglow=7.25

/** The sloping face of a crest catches sky from a different height. Sample
 * the live reflection inside the ellipse so the actual ridge and the shore
 * windows break up at a stone contact. Leave interlaced slices undisturbed. */
function refract(c:Ctx,offset:number,x:number,y:number,r:number,e:number,d:number) {
  if(!glass || d>2.4 || r<4 || x+offset+r<0 || x+offset-r>=640) return
  const rows=round(r*e)
  const strength=1-ease(d/2.4)
  c.globalAlpha=.47*strength
  for(let k=1-rows;k<rows;k+=2) {
    const u=k/rows
    const half=round(r*Math.sqrt(1-u*u))
    const left=round(x)-half
    const incline=Math.sin((rows-Math.abs(k))*2.18)
    const dx=round(incline*strength*3)
    const sy=round(205-(y+k-204)*1.3 + incline*(3+Math.abs(u)*7)*strength)
    c.drawImage(glass,left+offset+dx,sy,2*half,1,left,y+k,2*half,1)
  }
  c.globalAlpha=1
}

function wave(p:Brush,s:Room,offset:number,x:number,y:number,d:number,tint:boolean,held:boolean,scale:number,layer:number) {
  // Only a stone caught by the pedal can persist. Pressing it much later
  // cannot revive rings which have already vanished.
  const duration=held?afterglow:2
  if(d<0 || d>duration) return
  const u=d/duration
  const r=(1+(held?34:27)*Math.sqrt(d))*scale*(s.reduced?.72:1)
  const e=(held?.15:.18)+r*.00172
  const c=p.c
  const bright=tint?'#cefcff':held?'#fffccc':'#fff0c7'
  const mid=tint?'#76ceff':held?'#ffb32f':'#ffa95a'
  const faded=tint?'#605a9b':'#ad5a5a'
  const fulness=layer*(1-ease((u-.11)/.89))
  const hold=(held?1:s.sustain*.35)*(.5+s.glow*.5)*(s.reduced?.78:1)
  if(!s.reduced) refract(c,offset,x,y,r,e,d)
  if(hold>.01) p.light(x,y,r+22,10+r*e,mid,.48*hold*fulness*s.glow)
  // A held pedal lets the amber or blue reflection scatter through the wake.
  if (hold>0) {
    const shimmer=pitch(round(x*127+y*35))
    for(let i=0;i<43;i++) {
      const side=i%2 ? 1:-1
      const q=shimmer()
      const spread=Math.sqrt(1-q*q)*r
      const a=x+(shimmer()-.5)*spread*2.22
      const b=y+q*e*r*side
      const flicker=s.reduced?1:.74+.26*Math.cos(d*1.62+i*1.3)
      c.globalAlpha=clamp(hold*fulness*flicker*(.88-q*.25))
      const length=1+shimmer()*clamp(r*.42,1,10)
      p.h(a-length/2,b,length,i%3===0?bright:mid)
    }
  }
  for(let ring=0;ring<3;ring++) {
    const rr=r-4*ring
    const opacity=fulness*(1-ring*.31)*(ring===0?1:1-ease((d-1.1)/2))
    if(rr<=0 || opacity<.045) break
    for(let j=0;j<2;j++) {
      const sign=j===0?1:-1
      const n=round(rr*e+1)
      for(let k=j;k<n;k++) {
        const v=k/n
        const at=rr*Math.sqrt(1-v*v)
        const after=rr*Math.sqrt(1-((k+1)/n)**2)
        const width=round(at-after)+1
        const yy=y+k*sign
        const crest=held && ring===0
        const energy=.78+.21*Math.cos(k*.97+2.1*ring+j)
        c.globalAlpha=clamp(opacity*energy*(crest?1.32:1))
        const col=(k+ring)%3===0 || crest?bright:ring===0?mid:faded
        if(crest && k>0) {
          c.globalAlpha*=hold
          p.h(x-at-2,yy-1,width+2,k%3?mid:bright)
          p.h(x+after,yy-1,width+2,k%3?bright:mid)
          c.globalAlpha=clamp(opacity*(.74+.26*hold)*(.87+.13*Math.sin(k+j*1.3)))
        } else if(!held && ring===0 && k>0 && k%3!==2) {
          // Ordinary foam remains readable when downsampled to a phone.
          p.h(x-at,yy-1,width+1,bright)
          p.h(x+after,yy-1,width+1,bright)
        }
        p.h(x-at,yy+1,width,'#231633aa')
        p.h(x+after,yy+1,width,'#231633aa')
        p.h(x-at,yy,width,col)
        if(k!==n-1 || ring===0) p.h(x+after,yy,width,col)
      }
    }
  }
  c.globalAlpha=1
  // Crown of droplets drops back through the expanding ring.
  const a=d/.42
  if(a<1 && !s.reduced) {
    const r=pitch(round(x*153))
    for(let i=0;i<10;i++) {
      const w=(r()-.5)*30*scale, h=(7+r()*9)*scale
      const px=x+a*w, py=y-4*a*(1-a)*h
      p.fill(px,py,i%3?1:2,1+3*(1-a),i%2?bright:'#fff7dc')
      if(a<.5) p.dot(px,py+2,mid)
    }
    p.light(x,y,19,8,mid,(1-a)*.45*s.glow)
  }
}

function cast(p:Brush,s:Room,q:Ripple,offset:number,layer:number) {
  const companion=q.by==='friend'
  const born=s.t-q.at
  if (born<-.46 || born>afterglow+.7 || (!q.held && born>2.7)) return
  let oldX=companion ? 409 : 298+(s.age===0?42:54)
  let oldY=278-(companion?64:s.age===0?62:77)
  let start=-.46
  for(let i=0;i<4;i++) {
    const x=q.x+[0,38,63,80][i]*(q.x<490?1:1-(q.x-490)/175)
    const y=[249,238,230,224][i]
    const end=skips[i]
    if (born<end) {
      if (!s.reduced) {
        const u=clamp((born-start)/(end-start))
        const height=[33,18,9,4][i]
        const a=oldX+(x-oldX)*u
        const b=oldY+(y-oldY)*u-height*4*u*(1-u)
        if(q.held) {
          // Seen from above, a fast stone has a narrow racing reflection
          // which meets its own shadow at the next contact.
          const mirror=i?oldY+(y-oldY)*u:261+(y-261)*u
          p.light(a,mirror,16,5,companion?'#6dcaff':'#ffae33',.69*s.glow)
          p.h(a-7,mirror,11,companion?'#d9f9ff':'#ffe785')
          p.h(a-11,mirror+2,7,'#ffe593')
          p.light(a,b,10,7,companion?'#99ebff':'#ffc345',.48*s.glow)
        }
        p.oval(a,b,3,2,ink)
        p.h(a-1,b-1,3,companion?'#ccf7fa':'#fff2bc')
        p.h(a-5,b,3,'#ffe39c98')
      }
      return
    }
    wave(p,s,offset,x,y,born-end,companion,q.held,1-.12*i,layer)
    oldX=x
    oldY=y
    start=end
  }
}

function* boardwalk(p:Brush,age:number) {
  // Light between the slats is cooler than either bank.
  const r=pitch(7859)
  p.fill(-38,276,716,23,'#1e1327')
  p.h(-39,301,716,'#24182a')
  p.fill(-37,294,713,26,p.down(294,26,'#1b1026be','#17103200'))
  for(let i=0; i<7;i++) {
    const x=-6+i*108
    const height=315+round(r()*6)
    p.oval(x,height,23,5,'#1c123790')
    p.oval(x,height,18,3,'#161022cc')
    p.fill(x-10,281,21,height-280,coal)
    p.fill(x-8,283,17,height-283,p.across(x-8,17,'#211023','#462637','#21162e','#110e20'))
    p.v(x+7,298,14,'#80443e')
    p.h(x-8,302,17,'#1e1327')
    p.h(x-8,height-3,16,'#35203b')
    // Small dark shapes remain below the wavering surface.
    for(let y=0;y<39;y++) {
      const w=Math.sin(y*2)*2
      p.h(x-7+w,height+y,16+r()*3,`rgba(21,14,42,${.7*(1-y/39)})`)
      if(r()<.48) p.h(x+w,height+y,4+r()*6,'#92576639')
    }
    p.poly([x+10,305,x+18,297,x+36,297,x+10,319],ink)
    p.line(x+10,314,x+28,298,'#513048',2)
    p.line(x+10,315,x+32,298,'#7f4650')
    if(i>0) {
      p.poly([x-10,305,x-21,297,x-37,297,x-10,319],ink)
      p.line(x-10,312,x-30,298,'#482a42',2)
      p.line(x-10,314,x-33,298,'#653747')
    }
  }
  p.fill(-37,291,713,9,p.down(291,9,'#a95e41','#57273a','#2e1833'))
  p.h(-37,293,698,'#210e25')
  for(let i=0;i<410;i++) {
    const x=-34+695*r()
    p.h(x,294+r()*5,1+r()*15,r()>.5?'#22112998':'#ba5b4e5c')
  }
  // A few boards have been replaced. The bolt pattern stays where it was.
  yield
  let x=-39,i=0
  while(x<677) {
    const w=round(15+r()*8)
    const t=263+round(r()*1.5)
    const v=290+round(r()*2)
    const bevel=round((x-320)*.027)
    const end=bevel+x
    const a=p.down(t,v-t,'#c56a4b','#9c4545','#784043')
    const b=p.down(t,v-t,'#efa058','#ae6054','#8d4847')
    const worn=i===6 || i===15 || i===27
    const repair=age>0 && worn || age>2 && i===18
    // Draw from the same sequence even where a board was replaced. Otherwise
    // the repairs would change the width of every subsequent plank.
    const grain=r()>.52?a:b
    const wood=repair?p.down(t,v-t,'#ffbe6a','#d58456','#9b4d41'):grain
    p.poly([x,t,x+w-1,t,end+w-1,v,end,v],wood)
    p.h(x+1,t,w-2,'#ffb854')
    p.h(end+1,v-1,w-2,'#ef9860')
    p.h(end,v,w-2,'#5b2842')
    p.line(x,t,end,v,'#3c1d34')
    p.line(x+1,t+1,end+1,v-1,'#f69458')
    p.line(x+w-2,t,end+w-2,v,'#552135')
    const crack=round(3+r()*(w-7))
    const split=(r()>.72 || worn)?8+r()*5:0
    if(!repair && split) p.line(x+crack,t,x+crack+bevel*.4,t+split,'#4e2537')
    for(let k=0;k<31;k++) {
      const d=r()
      const u=round(x+2+r()*(w-6)+d*bevel)
      const h=Math.min(5+r()*5,(1-d)*(v-t)-1)
      if(h>0) p.line(u,t+d*(v-t),u+h*bevel/(v-t),t+d*(v-t)+h,r()<.58?'#4c1d3677':'#ffca704e')
    }
    for (const [u,z] of [[4,3],[w-5,3],[4,v-t-4],[w-5,v-t-4]]) {
      const ax=x+u+z*bevel/(v-t)
      p.dot(ax,t+z,'#42243b')
      p.dot(ax,t+z+1,repair?'#ffd281':'#ffa455')
    }
    if(r()>.68) {
      const ax=round(x+w*.5+bevel*.51)
      p.oval(ax,t+13,2,3,'#7d3c3e')
      p.oval(ax,t+13,1,2,'#562937')
      p.v(ax+2,t+12,4,'#d57951')
    }
    x+=w; i++
    if(i%7===0) yield
  }
  yield
  p.fill(-39,265,731,27,p.across(-39,731,'#221533ac','#2c164841','#68345322','#a9584012','#20103966'))
  p.light(415,271,112,30,'#f07833',.47)
  p.light(142,277,64,27,'#ff8734',.76)
  for(const [x,y] of [[97,266],[590,266]]) {
    p.oval(x,y,12,4,ink)
    p.fill(x-9,y-28,18,29,ink)
    p.fill(x-8,y-26,16,26,p.across(x-8,16,'#4a2634','#8c4d3f','#5c313c','#2a192d'))
    p.oval(x,y-28,10,4,ink)
    p.oval(x,y-29,9,3,'#c47b59')
    p.h(x-5,y-28,11,'#77313b')
    p.h(x-6,y-31,9,'#ffe18c')
    p.v(x-6,y-26,23,'#bd714a')
    for(let j=0;j<3;j++) {
      p.line(x-9,y-19+j*3,x+9,y-21+j*3,'#2b1830',3)
      p.line(x-9,y-19+j*3,x+9,y-21+j*3,'#d28d55',2)
      for(let i=0;i<8;i++) p.dot(x-8+2*i,y-18+j*3-i/4,'#7b413e')
    }
    p.oval(x,y,8,2,'#552438')
  }
  // The lamp bracket was moved one plank down when the edge boards were replaced.
  const a=age===3?153:144
  p.fill(a-4,233,9,33,ink)
  p.fill(a-3,234,7,31,p.across(a-3,7,'#d58841','#954a38','#3a1531'))
  p.h(a-4,238,9,'#4f2031')
  p.box(a-7,232,15,4,'#432031')
  p.h(a-7,232,15,'#ffaf42')
  p.box(a-6,216,13,16,'#c74f23')
  p.fill(a-5,216,11,15,p.down(216,15,'#f79432','#ffeb72','#f69b24'))
  p.h(a-4,230,8,'#ffe774')
  p.oval(a,224,4,6,'#fff3a8')
  p.h(a-8,214,17,'#9b462d')
  p.poly([a-10,215,a-3,208,a+3,208,a+10,215],ink)
  p.line(a-8,213,a-3,209,'#a24a33')
  p.line(a,209,a+5,213,'#da732b')
  p.h(a-7,215,14,'#ed842e')
  p.box(a-2,206,5,2,'#aa552f')
  p.path([a-7,217,a-9,207,a-7,201,a-3,199,a+4,199,a+9,203,a+10,215],ink)
  p.light(a,224,38,42,'#ff7825',.47)
}

function* shoreBank(p:Brush,age:number) {
  for(let side=0;side<2;side++) {
    p.c.save()
    if(side===1) {
      // The last skip of the longest answering cast lands at (589,224).
      // Keep it in open water, clear of the near pine and its spit of rock.
      p.c.translate(662,0)
      p.c.scale(-1,1)
    }
    const r=pitch(9781+side)
    p.poly([-111,264,-93,221,-78,207,-63,181,-41,194,-26,192,23,210,43,222,29,229,78,244,33,255,15,270,-104,270],
      p.down(181,90,'#4c3450','#293047','#1e142c'))
    for(const [x,h,w] of [[-77,103,19],[-43,189,34],[-18,117,24],[5,147,20],[20,83,11],[49,61,10]]) {
      yield* spruce(p,x+side*4,248,round(h*(side?.81:1))+age*6,w,.74)
    }
    yield
    for(let i=0;i<51;i++) {
      const x=r()*160-92
      const y=241+Math.abs(x)*.06+r()*25
      stones(p,x,y,4+r()*23,2+r()*15,.7)
      if(i%17===16) yield
    }
    for(let i=0;i<11;i++) {
      if(i===6) yield
      const x=-109+i*15
      const y=251+r()*14
      rushes(p,x,y,17+r()*18,12+r()*17,1475+side*9+i)
      if(i%2===0) lupine(p,x+7,y+2,r()*17+11,13+r()*19,149+side*125+i)
    }
    p.c.restore()
    if(side===0) yield
  }
}

function* nearBank(p:Brush,age:number) {
  for(let side=0;side<2;side++) {
    p.c.save()
    if(side===1) {
      p.c.translate(640,0)
      p.c.scale(-1,1)
    }
    const r=pitch(5408+side)
    p.poly([-71,267,-35,265,-25,272,-11,269,-25,284,-3,291,11,307,-52,309,-34,297,-46,293,-42,279],p.down(261,58,'#8f514e','#d2815d','#8d4251','#42253f'))
    for(let i=0;i<123;i++) {
      const x=-93+r()*69
      const y=265+r()*31
      p.h(x,y,1+r()*6,r()>.5?'#f9a36996':'#65304588')
    }
    p.poly([-81,360,-69,316,-54,301,-19,290,33,291,42,314,55,329,69,339,63,360],
      p.down(291,70,'#4d2a44','#231829','#171325'))
    for(let k=0; k<24; k++) {
      const x=-82+r()*144
      const y=round(352+r()*9)
      stones(p,x,y,6+r()*11,5+r()*13,.36)
    }
    for(let k=0;k<19;k++) {
      if(k===0) yield
      const x=-95+r()*156
      const y=round(303+Math.max(0,x)*.8+r()*24)
      stones(p,x,y,9+r()*14,3+r()*13,.7)
    }
    for(let j=0;j<16;j++) {
      if(j%6===0) yield
      const x=-105+r()*189
      const y=round(313+Math.max(x,0)*.56+r()*25)
      rushes(p,x,y,r()*36+13,14+r()*20,5052+j*178+age+side,.69)
    }
    lupine(p,7,342,42,58,732+side*14+age)
    rushes(p,93,361,72,49,743+side*1677,.74)
    rushes(p,131,370,34,27,744+side*851,.5)
    p.c.restore()
    if(side===0) yield
  }
}

function greenCanoe(p:Brush,s:Room) {
  const t=s.reduced?0:s.t
  const air=s.reduced?.2:s.wind
  const bob=round(Math.cos(t*1.66)*(.56+.4*air))
  const tug=round(Math.sin(t*.92)*(1+air*2))
  p.c.save()
  p.c.translate(121+tug,bob)
  p.oval(18,257,85,4,'#281136a8')
  p.oval(21,254,73,3,'#2e2540')
  p.h(48,259,23,'#fc9666')
  p.h(5,259,28,'#b05049')
  p.poly([-46,232,-34,236,70,237,86,232,91,231,85,242,70,254,-24,254,-35,245],ink)
  const dark=s.age<2?'#34616d':'#8e2d3e'
  const edge=s.age<2?'#4d9993':'#af403b'
  p.poly([-43,234,-33,237,74,238,88,233,84,241,69,253,-23,253,-34,244],p.down(235,19,edge,dark,'#2b233c'))
  p.poly([-42,234,9,238,72,237,88,233,69,241,-23,241],'#291a2b')
  p.path([-45,233,-24,239,68,240,88,232],'#dea057')
  p.path([-43,235,-25,242,67,242,86,235],'#f1a157')
  p.h(-20,250,91,'#221932')
  p.h(38,249,30,'#d26d3b')
  p.line(19,237,64,225,'#4b2230',3)
  p.line(18,237,67,224,'#c47b43',2)
  p.line(38,231,68,223,'#ffe67f')
  p.poly([57,224,64,221,74,220,80,222,67,227,56,227],'#ad5c3d')
  p.path([56,224,67,221,74,221],'#f9a253')
  p.h(67,224,6,'#d28150')
  p.h(56,257,12+3*air,'#efab668a')
  p.h(63,258,10+Math.sin(t*1.2)*5,'#ffb16d64')
  p.oval(-41,237,2,1,'#382337')
  p.c.restore()
  // The painter runs from the moving canoe to the first fixed mooring post.
  const rope=[80+tug,237+bob,83+tug,244+bob,88,248+Math.max(0,bob),97,246]
  p.path(rope,ink,2)
  p.path(rope,'#e8a361')
  p.dot(81+tug,236+bob,'#ffe185')
}

function livingSurface(p:Brush,s:Room) {
  const t=s.reduced?0:s.t
  const r=pitch(478)
  for(let i=0;i<7;i++) {
    const x=-6+i*108
    const v=t*1.35+i
    p.h(x-15+Math.sin(v)*5,321+round(Math.sin(v*2)),8,'#b67f85')
    p.h(x-6+Math.cos(v*1.3)*3,325,6+Math.cos(v)*4,'#754968')
    p.h(x+4+Math.cos(v*1.6)*4,320,7+Math.sin(v)*4,'#989ed599')
  }
  for(let i=0;i<22;i++) {
    const a=r()*tau
    const x=round(50+r()*539 + 22*Math.sin(a+t*.47))
    const y=round((i%2?319:238) + 11*Math.cos(a+t*.36)+5*Math.sin(a+t*.95))
    const f=(.5+.5*Math.sin(a+t*1.2))**3
    if(f<.04) continue
    p.c.globalAlpha=f
    p.dot(x,y,i%3?'#fff8c9':'#efc566')
    p.light(x,y,5,4,'#ffb02e',s.glow*.43)
    p.c.globalAlpha=1
  }
  // A trout returns to the shadow of the dock, never on a fixed short loop.
  const pass=(t+11.5+Math.sin(t*.16)*2.1)%53
  if(pass<7 && !s.reduced) {
    const x=round(363-28*pass)
    const y=round(329+3*Math.sin(2*pass))
    p.c.globalAlpha=.45*ease(pass)*ease(7-pass)
    p.oval(x,y,9,3,'#10122b')
    p.h(x-6,y-3,11,'#d48157')
    p.dot(x-6,y,'#f1b15a')
    p.poly([x+7,y,x+14,y-2,x+13+Math.sin(t*9)*2,y+3],'#170f24')
    p.c.globalAlpha=1
  }
}

const layers=scenery(function* (age) {
  const far=yield* shore(age)
  yield
  rakes(0,wake)
  if(!glass) {
    glass=document.createElement('canvas')
    glass.width=640
    glass.height=205
  }
  yield
  const banks=yield* bank(age)
  yield
  const pier=yield* dock(age)
  yield
  const grasses=yield* near(age)
  return {far,glass,banks,pier,grasses}
})
export const prepareLake=layers.prepare

export function lake(c:Ctx,s:Room,offset:number,valley?:HTMLCanvasElement) {
  const p=new Brush(c)
  const {far,glass,banks,pier,grasses}=layers.get(s.age)
  reservoir(p,s,round(offset),far,glass,valley)
  let overlap=0
  for(const q of s.ripples) if(q.held && q.at<s.t) overlap++
  for(const q of s.ripples) {
    if(q.held && q.at<s.t) overlap--
    // A close succession of strikes scatters rather than stacking white.
    const layer=1/(1+.15*overlap*overlap)
    if(layer>.08) cast(p,s,q,round(offset),layer)
  }
  c.drawImage(banks,west,0)
  greenCanoe(p,s)
  c.drawImage(pier,west,185)
  c.drawImage(grasses,west,253)
  if(s.night>0) {
    c.save()
    c.globalAlpha=clamp(s.night*.53)
    p.fill(-111,263,863,97,p.across(-111,863,'#15114b00','#20124e','#101141','#1f1140','#25145000'))
    c.restore()
  }
  livingSurface(p,s)
  seedheads(p,s,82,356,52)
  seedheads(p,s,542,358,48)
  const contact=.46+(s.reduced?0:.19*Math.sin(s.t*1.2))
  const x=s.age===3?153:144
  p.light(x-1,329,4,17,'#f5882c',contact*s.glow)
  p.light(x,224,44,53,'#ff8024',s.glow*(.32+s.night*.36))
  p.light(x,266,35,19,'#ff9940',s.glow*(.47+s.night*.32))
  p.light(x,321,28,17,'#ed6f2a',s.glow*.45)
}
