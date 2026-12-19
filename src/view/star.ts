import type { Ctx } from '../art/types'
import { cap, ease } from '../game/state'
import { rhythm } from '../game/timeline'

/** Return along the trail with the timing of the player's hand. No extra
 * knocks, background blink timer or forward motion of the camera here.
 * The glints merge into one slow sweep for a very close pair. */
export function lastStar(ctx:Ctx,t:number,knocks:readonly number[],reduced:boolean,glow:number) {
  if(t<5.45||!knocks.length)return
  const beats=rhythm(knocks)
  const span=beats.at(-1)!
  const phase=(t-5.45)%(10.6+span)
  const star=534
  const height=(x:number)=>{
    const i=x-499
    return 72-Math.round(.56*i-.0093*i*i)
  }
  const born=reduced?1:ease((t-5.45)/.72)
  const quiet=reduced?.72:Math.min(born, .82+.18*Math.sin(t*1.19))
  const light=(d:number)=>reduced?.29:ease(d/.32)*ease((1.65-d)/1.33)
  const a=light(phase), c=light(phase-span)
  const b=beats.slice(1,-1).reduce((v,t)=>Math.max(v,light(phase-t)),0)
  const cy=height(star)
  const strength=cap(.17*quiet+.42*a+.47*b+.72*c)
  ctx.save()
  if(t>7.9)rim(ctx,t-7.9,reduced)
  // A very thin extension on the other side. Two tiny teeth catch the
  // light just as they did on the brass rim in the observatory.
  for(let dx=-36;dx<=28;dx++) {
    const x=star+dx
    const y=height(x)
    const lit=Math.max(0,1-Math.abs((x-499)/61-ease(phase/(.92+span)))*6)
    if(dx>0) {
      ctx.globalAlpha=born*(.21+.23*c)*ease((29-dx)/16)
      ctx.fillStyle='#f6be89'
      ctx.fillRect(x,y,1,1)
    }
    if(!reduced&&lit>.01) {
      ctx.globalAlpha=born*lit*.76
      ctx.fillStyle='#fff7d5'
      ctx.fillRect(x,y,1,1)
    }
    if(Math.abs(dx)===23||Math.abs(dx)===18) {
      ctx.globalAlpha=quiet*(.32+.38*strength)
      ctx.fillStyle='#ffcb88'
      ctx.fillRect(x,y-1,1,3)
    }
  }
  const tip=(x:number,y:number,amount:number,r:number)=>{
    if(amount<.01)return
    if(glow>.05) {
      const fog=ctx.createRadialGradient(x+.5,y+.5,.2,x+.5,y+.5,r*1.78)
      fog.addColorStop(0,'#fff8c5')
      fog.addColorStop(.2,'#ffc487a1')
      fog.addColorStop(.55,'#fa969344')
      fog.addColorStop(1,'#f19bab00')
      ctx.globalAlpha=amount*glow*.92
      ctx.fillStyle=fog
      ctx.fillRect(x-2*r,y-2*r,4*r+1,4*r+1)
    }
    ctx.fillStyle='#ffe0a3'
    for(let i=r;i>0;i--){
      ctx.globalAlpha=amount*(1-i/(r+1))**1.5
      ctx.fillRect(x,y-i,1,1)
      ctx.fillRect(x,y+i,1,1)
      if(i<r*.78) {
        ctx.fillRect(x-i,y,1,1)
        ctx.fillRect(x+i,y,1,1)
      }
    }
    ctx.globalAlpha=amount
    ctx.fillStyle='#fffeed'
    ctx.fillRect(x,y,1,1)
  }
  tip(499,72,a*.93,6)
  for(let i=1;i<beats.length-1;i++){
    const u=beats[i]/Math.max(.001,span)
    const x=499+Math.round(18*i/(beats.length-1)+17*u)
    tip(x,height(x),light(phase-beats[i])*.97,beats.length===3?7:5)
  }
  tip(star,cy,strength,12)
  ctx.restore()
}

/** Someone who waits through both motions can see the scale they used to
 * find the spiral. Two parts of the brass circle, lit along one edge. */
function rim(ctx:Ctx,elapsed:number,reduced:boolean) {
  const visible=reduced?1:ease(elapsed/1.68)
  const front=reduced?0:1.85*ease(elapsed/2.42)-.925
  for(let dx=-49;dx<=49;dx++){
    const x=529+dx
    const y=64+Math.round(dx*dx*.0093)
    const shine=reduced?0:1-ease(Math.abs(front-dx/54)*4.8)
    const alpha=visible*ease((Math.abs(dx)-10)/12)*ease((50-Math.abs(dx))/17)
    if(alpha<.002)continue
    ctx.fillStyle='#ffa150'
    ctx.globalAlpha=alpha*(.34+.38*shine)
    ctx.fillRect(x,y,1,1)
    ctx.fillStyle='#e2824c'
    ctx.globalAlpha=alpha*(.33+.19*shine)
    ctx.fillRect(x,y+4,1,1)
    if(dx%3===0){
      const long=dx%12===0
      ctx.globalAlpha=alpha*((long?.78:.44)+.22*shine)
      ctx.fillStyle=long?'#ffe698':'#ffbe75'
      ctx.fillRect(x,y+1,1,long?3:1)
      if(long)ctx.fillRect(x-Math.sign(dx),y+3,1,2)
    }
  }
}
