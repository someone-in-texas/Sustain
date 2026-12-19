import type { Paint } from './paint'
import { cross, type Ink, type Point } from './raster'
import { sipFingers } from './sip'
import { keyAndTag } from './lock'
import { onGlass } from './viewer'
import type { Figure, Arm } from './rig'

const offset = (a: Point, dx: number, dy: number): Point => [a[0]+dx,a[1]+dy]

function fingers(b: Ink, p: Paint, f: Figure, arm: Arm, near: boolean) {
  const { face:s, ink:k } = p
  const { wrist, tip, fingers } = arm
  const [x,y] = wrist, [u,v] = tip
  const n = near ? 1 : 0
  if(near && f.viewer?.face===1 && f.viewer.reach>.77) {
    onGlass(b,p,f.viewer,wrist,tip)
    return
  }
  if(arm.roomKey && arm.roomKey.show>.03) {
    keyAndTag(b,p,arm.roomKey)
    return
  }
  if (f.sip && (fingers==='can'||fingers==='palm')) {
    sipFingers(b,p,arm,f.sip)
    return
  }
  if(fingers==='pinch') {
    // Curve the thumb and forefinger around a single brass bead.
    b.band(k[0],wrist,[u-2,v+1],3,3)
    b.band(s[3],wrist,[u-2,v+1],2,2)
    b.fill(k[0],u-4,v-2,u+1,v-2,u+2,v,u+2,v+3,u-2,v+4,u-4,v+2)
    b.fill(s[4],u-3,v-1,u+1,v-1,u+1,v+2,u-2,v+3,u-3,v+2)
    b.line(s[1],u-2,v+1,u+1,v+1)
    b.line(s[5],u-3,v-1,u,v-1)
    b.dot(s[6],u,v,u-2,v-1)
    b.dot(p.brass[5],u+1,v+2)
    return
  }
  if(fingers==='index') {
    // Draw from the fingertip so the lit pixel lands on the rim.
    b.at(u,v,Math.atan2(v-y,u-x))
    b.fill(k[0],-9,-2,-6,-3,-4,-2,0,-1,0,1,-3,1,-4,4,-7,4,-9,2)
    b.fill(s[3],-8,-1,-6,-2,-3,-1,-1,0,-4,0,-4,2,-7,3,-8,2)
    b.line(s[5],-7,-2,-5,-2,-3,-1,0,0)
    b.line(s[1],-6,1,-4,1)
    b.dot(s[6],0,0,-5,-2)
    b.at()
    return
  }
  if (fingers === 'phone') {
    b.band(k[0],wrist,tip,3,3)
    b.band(s[3],wrist,tip,2,2)
    b.at(u,v,f.phone?.angle??0)
    b.fill(k[0],-2,-3,2,-3,4,-1,4,3,1,4,-2,2)
    b.fill(s[3],-2,-2,2,-2,3,0,3,2,1,3,-2,1)
    b.line(s[5],-1,-2,2,-2,3,-1)
    b.line(s[1],1,0,3,0)
    b.line(s[2],1,2,3,2)
    b.dot(s[6],2,-2,2,1)
    b.at()
    return
  }
  if (fingers === 'key' || fingers === 'button' || fingers === 'hold' && f.seated) {
    // The wrist lifts before release. One individual fingertip lands on
    // the active key, with the nearer fingers curved clear of the ivory.
    const arch = Math.min(y, v-2) - 1
    b.fill(k[0],x-1,y-3,u-4,arch-1,u-2,arch,u+1,v-2,u+1,v,u-2,v,u-4,v-1,x,y+2)
    b.fill(s[2+n],x-1,y-2,u-4,arch,u-2,arch+1,u,v-2,u,v,u-2,v-1,u-5,v-2,x,y+1)
    b.line(s[4+n],x,y-2,u-4,arch,u-2,arch+1,u,v-1)
    b.line(s[3+n],u-5,arch+2,u-3,v-2,u-3,v-1)
    b.line(s[1+n],u-5,arch+3,u-4,v-2)
    b.dot(s[5+n],u-3,arch,u,v-1)
    b.dot(s[4+n],u,v)
    if (arm.note!==undefined) {
      // The unused finger curls just clear of the ivory. Its silhouette
      // changes sides as the active finger passes under the knuckles.
      const index=arm.note%4
      const rise=1+f.play*(index===0||index===3?2.2:1.2)
      if (index<2) {
        const d=index===0 ? 3 : 2
        b.line(k[0],u-3,arch-1,u+d,arch+1,u+d,v-rise)
        b.line(s[3+n],u-3,arch,u+d-1,arch+1,u+d-1,v-rise)
        b.line(s[5+n],u-3,arch,u+d-1,arch+1)
        b.line(s[1+n],u-2,arch+1,u+1,v-2)
        b.dot(s[5+n],u,v)
      } else {
        const d=index===2 ? 2 : 4
        b.line(s[1],u-d-2,arch+2,u-d,v-rise)
        b.line(s[4+n],u-d-2,arch+1,u-d+1,v-rise)
        b.dot(s[5+n],u-d+1,v-rise)
      }
    }
    if (f.elder) b.dot(s[2],u-5,arch+1,u-8,arch+2)
    return
  }
  if (fingers === 'point') {
    // Keep the knuckles below the line of the index. Its last warm
    // pixel is the same point touched by the thread during the turn.
    const reach=Math.round(Math.hypot(u-x,v-y))
    const aim=Math.atan2(v-y,u-x)
    b.at(u-Math.round(reach*Math.cos(aim)),v-Math.round(reach*Math.sin(aim)),aim)
    b.fill(k[0],-2,-3,2,-3,4,-2,reach-1,-2,reach+1,0,reach,1,6,1,5,3,2,3,-2,2)
    b.fill(s[3],-2,-2,2,-2,4,0,5,1,4,2,2,2,-2,1)
    b.line(s[2],1,1,5,1)
    b.line(s[4],1,0,reach,0)
    b.line(s[5],-1,-2,2,-2,3,-1,reach-1,-1)
    b.dot(s[5],4,2,4,0)
    b.at()
    b.dot(s[6],u,v)
    return
  }
  if (fingers === 'wood') {
    b.fill(k[0],x-2,y-2,u-6,v-4,u-2,v-4,u+1,v-1,u,v+1,u-3,v+1,x,y+3)
    b.fill(s[2+n],x-1,y-2,u-5,v-3,u-2,v-3,u,v,u-4,v,x,y+2)
    b.line(s[4+n],x,y-2,u-5,v-3,u-2,v-3,u,v)
    b.line(s[1+n],u-5,v-1,u-4,v,u-2,v)
    b.dot(s[5+n],u-3,v-3,u,v)
    return
  }
  if (fingers === 'offer' || fingers === 'take') {
    const passing = fingers === 'offer'
    if (passing) {
      b.fill(k[0],x-2,y-2,x+2,y-3,u-4,v,u+1,v-2,u+1,v+1,u-4,v+4,x-1,y+2)
      b.fill(s[2+n],x-1,y-2,x+2,y-2,u-3,v+1,u,v,u-3,v+3,x,y+1)
      b.line(s[4+n],x,y-2,u-4,v+1,u,v)
    } else {
      b.band(k[0],arm.wrist,[u-2,v-1],3,3)
      b.band(s[3],arm.wrist,[u-2,v-1],2,2)
      b.line(k[0],u-3,v-4,u+1,v-4,u+3,v-2,u+3,v)
      b.line(s[5],u-3,v-3,u+1,v-3,u+2,v-2,u+2,v)
    }
    // The object changes hands on a single shared frame. At that moment the
    // two origins are 66px apart and both hold the pixel at (32,-71).
    if (passing ? f.phase < .46 : f.phase >= .46 && f.phase < .91) {
      const sx = passing ? u-4 : u, sy = passing ? v-1 : v
      b.spot(k[1],sx,sy,3,1.8)
      b.spot(p.teal[3],sx,sy,2.3,1.1)
      b.line(p.teal[6],sx-1,sy-1,sx+1,sy-1)
      b.dot(p.brass[6],sx+(passing?1:-1),sy-1)
    }
    if (!passing) {
      b.line(s[2],u-3,v-1,u-2,v+1,u,v+1)
      b.dot(s[5],u-1,v+1)
    }
    return
  }
  const direction = Math.atan2(v-y,u-x)
  b.at(x,y,direction-Math.PI/2)
  const grip = fingers === 'grasp' || fingers === 'hold' || (fingers === 'toss' && f.phase <= .4)
  b.fill(k[0], -3,-2,2,-2,4,3,3,5,2,5,2,7,0,8,-2,6,-3,3)
  b.fill(s[2+n],-2,-2,1,-2,3,3,2,4,1,3,1,6,0,7,-1,6,-2,3)
  b.line(s[4+n],1,-1,3,3)
  b.line(s[3+n],-1,1,0,5,1,6)
  b.line(s[1+n],1,3,1,5)
  b.dot(s[5+n],2,2)
  if (grip) {
    b.fill(s[2+n],-2,3,2,3,2,6,-1,6)
    b.line(s[1],1,3,0,4,2,5)
    b.dot(s[5],0,6,1,5)
  }
  if ((fingers === 'toss' && f.phase <= .4) || (near && f.pose==='stoop' && f.phase>.34)) {
    b.line(k[0],-2,7,3,6)
    b.line(p.teal[5],-1,6,2,6)
  }
  b.at()
}

export function drawArm(b: Ink, p: Paint, f: Figure, arm: Arm, near: boolean) {
  const { coat:r, ink:k, brass:g, face:s } = p
  const { shoulder:a, elbow:u, wrist:v } = arm
  const n = near ? 1 : 0, rolled = f.id === 2
  const d = f.small ? 4.9 : 5.6
  const cuff = cross(u,v,rolled ? .38 : .79)
  const angle = Math.atan2(v[1]-u[1], v[0]-u[0])
  if(near && f.pose==='stoop' && f.phase<=.34){
    b.line(k[0],24,-1,30,-1)
    b.line(p.teal[3],25,-2,29,-2)
    b.dot(p.teal[6],27,-2,28,-2)
  }
  b.band(k[0],a,u,d+1,d+.6)
  b.band(k[0],u,cuff,d+.6,d)
  if (rolled) {
    b.band(k[0],cuff,v,3.9,2.9)
    b.band(s[n+1],cuff,v,3,2)
    b.line(s[3+n],...offset(cuff,1,-1),...offset(v,0,-1))
  }
  fingers(b,p,f,arm,near)
  if(rolled&&arm.roomKey&&arm.roomKey.show>.03) {
    const [x,y]=cross(u,v,.67)
    b.band(s[3],[x,y],cross(v,arm.tip,.37),1.6,1.65)
    b.line(s[4],x,y-1,v[0]+1,v[1]-1)
  }
  b.band(r[n],a,u,d,d-.4)
  b.band(r[n],u,cuff,d-.4,d-1)
  b.band(r[1+n],offset(a,1,0),offset(u,1,-1),d-1,d-1.4)
  b.band(r[1+n],offset(u,1,-1),offset(cuff,1,-1),d-1.4,d-2)
  b.band(r[2+n],offset(a,1,-1),offset(cross(a,u,.7),2,-1),d-2,d-2.8)
  b.band(r[2+n],offset(u,1,-2),offset(cuff,1,-1),d-2.6,d-3)
  // Bent elbow and sleeve creases. Keep them local to the joint.
  b.line(r[n],...offset(u,-4,-3),...offset(u,-1,-1),...offset(u,-2,1))
  b.line(r[3+n],...offset(u,-3,-5),...offset(u,0,-2),...offset(u,2,-2))
  b.line(r[3+n],...offset(a,1,-3),...offset(a,4,0),...offset(cross(a,u,.6),4,0))
  b.line(r[4+n],...offset(a,1,-4),...offset(a,4,-1))
  b.line(r[4+n],...offset(u,2,-4),...offset(cuff,1,-3))
  b.dot(r[5+n],...offset(a,3,-3),...offset(cuff,2,-3))
  b.at(...cuff,angle)
  const trim = rolled ? p.wool : r
  b.fill(k[0],-1,-4,3,-4,4,3,0,4,-2,2)
  b.fill(trim[1+n],-1,-3,2,-3,3,2,0,3,-1,2)
  b.line(trim[2+n],0,-3,1,2)
  b.line(trim[3+n],0,-3,2,-3)
  b.dot(g[n+3],1,1)
  if (f.kid) {
    b.line(r[2],0,-3,0,3)
    b.line(r[4],1,-3,1,2)
    b.line(r[1],2,-2,2,2)
    b.dot(g[3],2,-2,2,2)
    b.dot(g[5],2,0)
    b.dot(r[7],1,-3)
  }
  if (rolled) {
    b.line(p.hide[0],4,-2,4,2)
    b.dot(g[4],4,0,5,0)
  }
  b.at()
  if (near && (f.kid || f.id === 1 || f.id === 2)) {
    // Five stitches of the same flower as the walnut cheek.
    const [x,y] = cross(a,u,.25)
    b.dot(g[1],x-2,y+1,x-1,y+2,x+1,y+1)
    b.dot(g[3],x-1,y-1,x+1,y-1,x-2,y,x+1,y+1,x-1,y+1)
    b.dot(g[5],x,y-1,x-1,y)
  }
}

export function shawl(b: Ink, p: Paint, f: Figure) {
  const { coat:r, ink:k, brass:g } = p
  const [x,y] = f.shoulder, [u,v] = f.hip
  const e = f.nearArm.elbow
  const l = u-14+f.wind*2 - (f.walk ? 2 : 0), j = v + (f.seated ? 8 : 14)
  const t = e[0]+4+f.look*18, z = e[1]-2+f.look*4
  b.fill(k[0],x-4,y-4,x+3,y-3,x+7,y+5,t+2,z,t,z+5,l+8,j+5,l-2,j+1,
    u-13,v-6,x-11,y+8)
  b.fill(r[2],x-4,y-3,x+3,y-2,x+6,y+5,t+1,z-1,t-1,z+4,l+8,j+4,l-1,j,
    u-12,v-6,x-10,y+8)
  b.fill(r[3],x-4,y-2,x+2,y-2,x+5,y+5,t,z-2,l+2,j-5,l+3,j-13,x-9,y+9)
  b.line(r[1],x-9,y+14,x-8,y+17,x-2,y+14,x+1,y+11)
  b.line(r[4],x-7,y+14,x-4,y+12,x+1,y+7)
  b.line(r[5],x+2,y-2,x+6,y+4,t,z-2)
  b.line(r[6],x+3,y-2,x+5,y+1)
  b.line(r[0],l,j-3,t-1,z-5,t+2,z,t,z+3,l+6,j+5)
  b.line(g[2],l+1,j-3,t-2,z-5)
  b.line(g[3],l+4,j+2,t+1,z)
  b.line(g[1],l+5,j+3,t+2,z+1)
  // Woven diamonds run along the edge. Each fringe follows gravity, even
  // while the cloth pulls diagonally from the bent arm.
  const count = f.walk ? 6 : Math.max(4,Math.round(Math.hypot(t-l,z-j)/6))
  for (let i=0;i<count;i++) {
    const [a,c] = cross([l+3,j-1],[t,z-3],(i+.5)/count)
    b.line(g[2],a-2,c,a-1,c-2,a+2,c-1,a+1,c+1,a-2,c)
    b.dot(g[4],a-1,c-2,a+1,c)
    const [m,n] = cross([l+6,j+4],[t,z+3],i/count)
    const drift = f.wind * 2 + (f.walk ? 1.45*Math.sin(f.phase*Math.PI*2-.72-i*.13) : f.pass)
    b.line(k[0],m,n,m+drift,n+7)
    b.line(r[3],m+1,n,m+drift+1,n+6)
    b.line(g[2],m+2,n,m+drift+2,n+4)
  }
}
