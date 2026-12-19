import type { Paint } from './paint'
import { cross, type Ink, type Point } from './raster'
import type { Figure, Leg } from './rig'

/** Shape the folds over the actual knee rather than repainting a moving
 * silhouette over a single pair of boots. */
export function drawLeg(b: Ink, p: Paint, f: Figure, leg: Leg, near: boolean) {
  const { hip, knee, ankle, angle } = leg
  const { ink:k, hide:h, face:s, wool:w, trousers:d, brass:g } = p
  const { kid, small, seated, id } = f
  const side = near ? 1 : 0
  const a:Point = [hip[0],hip[1]], u:Point = [knee[0],knee[1]], v:Point = [ankle[0],ankle[1]]
  const move = (x: Point, dx: number, dy = 0): Point => [x[0]+dx,x[1]+dy]
  if (kid) {
    b.band(k[0],a,u,6,4.5)
    b.band(k[0],u,v,4.5,3.3)
    b.band(s[1+side],a,u,5,3.5)
    b.band(s[1+side],u,v,3.6,2.6)
    b.band(s[2+side],move(u,1),move(v,1),2.5,1.5)
    b.band(s[3+side],move(a,1,-1),move(u,1,-1),3,2)
    b.line(s[4+side], u[0]+2,u[1]-2,u[0]+3,u[1]+1,...move(cross(u,v,.35),3))
    b.line(s[1+side], u[0]-2,u[1],u[0],u[1]+1)
    const rib = cross(u,v,.48)
    b.band(k[1],rib,v,3.6,3.2)
    b.band(w[1+side],rib,v,3,2.4)
    b.band(w[2+side],move(rib,1),move(v,1),2,1.5)
    b.line(w[3+side],...move(rib,2),...move(v,2))
    b.at(...rib, Math.atan2(rib[0]-v[0],v[1]-rib[1]))
    b.fill(w[0],-4,-2,4,-2,4,0,3,1,-3,1,-4,0)
    b.line(w[3+side],-3,-2,3,-2)
    b.line(w[2+side],-2,-1,3,-1)
    b.dot(w[4+side], -1,-2,2,-2,3,-1,1,0)
    b.dot(w[1+side],-2,0,0,0,-1,2,-1,4)
    b.at()
    // A sliver of mulberry shorts below the coat.
    const seam = cross(a,u,.58)
    b.band(k[1],a,seam,6.4,5.5)
    b.band(d[1+side],a,seam,5.5,4.5)
    b.line(d[3+side],seam[0]+3,seam[1]-3,seam[0]+4,seam[1])
  } else {
    const radius = small ? 5.7 : id === 2 ? 6.9 : 6.5
    const cuff = cross(u,v,id===1?.72:.81)
    b.band(k[0],a,u,radius+1.5,radius+.6)
    b.band(k[0],u,cuff,radius+.6,radius+.3)
    b.band(d[side],a,u,radius+.5,radius-.5)
    b.band(d[side],u,cuff,radius-.5,radius-.7)
    b.band(d[side+1],move(a,2,-1),move(u,1,-1),radius-2.5,radius-2)
    b.band(d[side+1],move(u,1),move(cuff,1),radius-2,radius-2)
    b.line(d[side+2],...move(a,3,-3),...move(u,4,-3),...move(cuff,4))
    b.line(d[side+3],...move(u,3,-4),...move(u,5,-1),...move(cross(u,cuff,.4),5))
    b.line(d[side], ...move(u,-4,3), ...move(u,2,0), ...move(u,-1,3), ...move(u,0,4))
    b.line(d[side+2],...move(u,-2,4),...move(u,2,2))
    b.line(d[side],...move(cuff,-4,-3),...move(cuff,2,-5))
    b.line(d[side+2],...move(cuff,-1,-3),...move(cuff,3,-4))
    if (seated) b.line(d[side+3], ...move(a,5,-4),...move(u,-3,-5),...move(u,2,-5))
    b.band(k[1],cuff,v,4.5,3.5)
    b.band(id===1?w[side]:h[side+1],cuff,v,3.5,2.5)
    b.line(id===1?w[side+2]:h[side+3], ...move(cuff,3), ...move(v,2))
    b.at(...cuff, Math.atan2(u[0]-v[0],v[1]-u[1]))
    b.fill(k[0],-6,-2,6,-2,6,1,4,2,-5,1)
    b.fill(d[1+side],-5,-3,5,-3,5,0,-5,0)
    b.line(d[side+2], -4,-2,5,-2)
    b.dot(d[side+4], 4,-2,4,-1)
    b.at()
  }
  b.at(...v, angle)
  if (f.elder && f.look > .62) {
    b.fill(k[0],-6,-3,-4,-5,4,-5,6,-2,7,5,5,8,-5,8,-7,5)
    b.fill(h[side+1],-5,-3,4,-4,5,-1,6,5,4,6,-5,6,-6,3)
    b.fill(h[side+2],-3,2,3,2,5,4,3,5,-4,5,-5,4)
    b.line(h[side+3],-3,2,1,2,4,3)
    b.line(h[side+3],-2,-2,2,0)
    b.line(h[side+3],-2,0,2,-2)
    b.dot(g[side+3],2,-2,-3,0)
    b.at()
    return
  }
  if (kid) {
    // Patent-leather Mary Janes, buckles and a pale crescent of sock.
    b.fill(k[0],-4,-1,-2,-2,2,0,3,-1,5,1,9,2,11,4,10,6,2,6,1,5,0,6,-3,6,-4,4)
    b.fill(h[side],-3,0,0,2,4,3,7,2,10,4,9,5,2,5,-3,4)
    b.fill(w[side+2],-1,-1,2,-2,6,2,2,2)
    b.line(k[0],2,-1,1,3)
    b.line(h[2+side],-3,1,-2,3,0,3)
    b.dot(g[side+3],1,1)
    b.line(h[side+3], 5,2,8,2,9,3)
    b.dot(w[side+4],7,2)
    b.line(h[side+2], 3,5,9,5)
  } else {
    b.fill(k[0],-5,-3,-3,-4,3,-4,5,0,7,2,12,3,14,5,13,7,10,8,2,8,1,7,-1,8,-5,8,-5,5,-4,2)
    b.fill(h[side],-4,-2,2,-3,5,1,8,3,11,3,13,5,11,7,3,7,-3,5)
    b.fill(h[side+1],-3,0,1,-2,4,1,5,4,2,5,-3,4)
    b.line(h[side+2],-3,-1,1,-2,5,2,10,3)
    b.line(h[side+2], -3,5,2,6,10,6,12,5)
    b.line(h[side+3],6,3,10,3,12,4)
    b.line(k[0],-1,5,3,1,6,2)
    b.line(h[side+3],0,1,3,0)
    b.line(h[side+3],2,2,5,1)
    b.dot(g[side+3],1,0,3,2,10,3)
    if (near) b.dot(g[5],9,3)
  }
  b.at()
}
