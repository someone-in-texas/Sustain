import type { Ctx } from '../../art/types'
import { Print, mix as tint, grain } from '../../art/valley/ink'
import { plate } from './atlas'
import { clamp, dice, mix, smooth, terrain, type Moment } from './model'
import { dot, halo, imprint, layer, light } from './paint'

const rad = Math.PI / 180
const lon0 = -98 * rad, lat0 = -4 * rad
const latSin = Math.sin(lat0), latCos = Math.cos(lat0)
const r = 454, radius = 500

/** Small, original coast silhouettes for the painted hemisphere.
 * Hand-placed harbours, glaciated inlets and island chains. */
function continents() {
  const b=layer(1440,720)
  b.scale(4,-4)
  b.translate(180,-90)
  function shore(v:number[],lake=false) {
    b.fillStyle=lake ? '#000' : '#f00'
    b.beginPath()
    for(let i=0;i<v.length;i+=2) b.lineTo(v[i],v[i+1])
    b.closePath()
    b.fill()
  }
  shore([-168,66,-162,66,-166,69,-155,71,-141,70,-132,69,-127,71,-119,68,-114,69,-110,66,-107,68,-103,67,-98,69,-91,68,
    -95,72,-87,68,-89,64,-93,63,-95,60,-94,57,-91,56,-88,55,-82,55,-80,51,-78,54,-79,57,-76,59,-78,62,-73,62,-70,58,
    -66,59,-65,61,-62,56,-60,54,-57,53,-55,51,-62,49,-68,48,-64,47,-60,46,-64,44,-66,44,-67,46,-70,43,-70,42,-72,41,
    -74,40,-75,37,-75,35,-80,32,-81,31,-80,27,-81,25,-82,25,-83,29,-84,30,-88,30,-90,29,-94,30,-97,28,-98,24,-97,21,
    -96,19,-91,18,-90,21,-87,21,-88,17,-83,15,-84,11,-81,9,-79,9,-77,8,-77,7,-82,8,-85,9,-86,12,-89,13,-93,16,-97,16,
    -101,18,-105,20,-105,22,-109,24,-111,27,-113,29,-114,32,-115,31,-111,25,-110,23,-112,24,-115,27,-115,29,-118,33,
    -122,35,-122,38,-124,40,-124,45,-125,48,-123,49,-128,52,-130,55,-135,57,-139,59,-147,61,-151,59,-154,58,-164,55,
    -158,58,-162,59,-165,62,-162,64,-165,65])
  shore([-126,48,-128,50,-126,51,-123,48])
  shore([-58,50,-55,49,-54,47,-57,47,-59,48])
  shore([-96,76,-86,76,-82,72,-89,71,-94,74])
  shore([-119,74,-111,74,-102,71,-111,70,-117,71])
  shore([-90,74,-81,78,-75,77,-75,74,-80,74,-76,72,-69,71,-64,66,-67,65,-72,68,-79,68,-86,70])
  shore([-92,47,-89,49,-86,48,-84,46,-88,47,-91,46],true)
  shore([-87,46,-86,45,-87,42,-88,42,-87,44],true)
  shore([-84,46,-81,46,-82,43,-83,43],true)
  shore([-82,42,-78,43,-81,41],true)
  shore([-78,43,-76,44,-78,44],true)
  shore([-73,79,-64,81,-50,83,-32,83,-16,81,-21,77,-18,74,-25,69,-31,67,-41,64,-44,60,-50,62,-54,67,-51,69,-56,72,-57,75,-66,76])
  shore([-85,22,-82,23,-78,22,-75,20,-77,20,-80,22])
  shore([-74,19,-72,20,-69,19,-71,18])
  shore([-76,9,-72,12,-70,11,-65,10,-62,11,-60,8,-53,6,-51,4,-49,0,-47,-1,-43,-2,-38,-4,-35,-6,-35,-9,-39,-14,-39,-18,
    -41,-22,-44,-23,-48,-25,-50,-29,-53,-32,-57,-35,-56,-37,-62,-40,-65,-41,-64,-43,-67,-47,-69,-50,-69,-53,-66,-54,-70,-56,
    -74,-54,-76,-50,-74,-48,-75,-44,-73,-39,-72,-36,-71,-31,-70,-26,-70,-23,-70,-19,-74,-17,-77,-13,-79,-9,-81,-6,-80,-3,
    -80,0,-78,2,-77,5,-78,7])
  shore([-18,16,-15,22,-10,30,-6,35,2,37,10,37,25,30,42,13,41,-15,22,-35,10,-31,5,-16,-4,4,-12,7])
  shore([-180,-74,-149,-76,-133,-75,-112,-72,-100,-74,-79,-73,-65,-62,-58,-62,-66,-70,-61,-74,-30,-76,-13,-70,40,-70,40,-90,-180,-90])
  // Keep the coast in red. The green channel is a tiny relief map of
  // the broken ridges. The one that passes through the girl's town runs
  // along the spine of the continent.
  b.globalCompositeOperation='lighter'
  b.lineCap='round'
  b.lineJoin='round'
  function divide(size:number,points:number[]) {
    b.beginPath()
    for(let i=0;i<points.length;i+=2)b.lineTo(points[i],points[i+1])
    for(const width of [8,5,3,1.5,.55]){
      b.lineWidth=width*size
      b.strokeStyle=width>3?'#001d00':width>1?'#003700':'#004500'
      b.stroke()
    }
  }
  divide(1.2,[-151,65,-143,63,-140,60,-134,59,-126,57,-124,55,-121,55,-117,52,-115,49,-114,46,
    -111,44,-109,40,-106,39,-106,35,-108,32,-107,29,-106,27,-103,24,-103,21,-97,19])
  divide(.76,[-143,61,-136,59,-129,55,-124,51,-121,48,-122,44,-122,41,-119,37,-118,36])
  divide(.53,[-116,47,-115,44,-111,40,-111,37,-113,36,-111,34])
  divide(.41,[-87,34,-83,35,-80,38,-79,40,-76,41,-74,43,-71,44,-70,46])
  divide(.77,[-79,8,-77,5,-78,-1,-78,-6,-76,-10,-72,-14,-70,-17,-68,-20,-69,-25,-70,-31,
    -70,-35,-72,-39,-72,-42,-74,-47,-72,-50,-71,-53,-68,-54])
  divide(.56,[-72,9,-74,4,-76,2,-76,-5,-74,-9,-68,-14,-66,-18,-67,-24])
  return b.getImageData(0,0,1440,720).data
}

/** Rigid spherical coordinate transform also used for the little light
 * that the player just left on the western slope of the Rockies. */
function project(lon:number,lat:number) {
  const a=lat*rad, b=lon*rad-lon0
  const x=Math.cos(a)*Math.sin(b)
  const y=latCos*Math.sin(a)-latSin*Math.cos(a)*Math.cos(b)
  return {x,y}
}

const gold = project(-106.63,39.13)
const towns = [
  [-123,48,16],[-123,45,10],[-122,38,29],[-119,34,46],[-116,32,12],
  [-112,34,16],[-107,35,7],[-105,39,19],[-111,41,9],[-96,32,30],
  [-95,30,19],[-99,29,20],[-104,21,13],[-99,19,38],[-94,38,16],[-92,35,13],
  [-89,30,17],[-87,42,39],[-88,44,15],[-84,34,42],[-82,28,26],[-80,26,23],
  [-81,34,18],[-83,43,28],[-79,44,21],[-76,45,16],[-73,46,27],[-76,39,25],
  [-74,41,48],[-71,42,39],[-87,14,11],[-84,10,7],[-80,9,6],[-75,5,17],
  [-71,10,14],[-66,10,17],[-79,-1,16],[-77,-12,24],[-69,-17,8],[-70,-33,27],
  [-58,-35,32],[-49,-26,12],[-46,-24,39],[-43,-23,32],[-44,-20,14],[-49,-16,14],
  [-38,-12,16],[-35,-8,9],[-60,-3,10],[-51,-29,11],[-57,-30,6],[-63,-32,6],
].map(([lon,lat,n])=>{
  const {x,y}=project(lon,lat)
  return {x,y,n,dusk:smooth(.52,-.12,-x*.78+y*.57-.4)}
})

function air(x:number,y:number,polar:number) {
  // Cloud bands, an arcing front and two weak cyclonic eddies. Avoid
  // tying the ridged cloud texture to the coast.
  const m=grain(x*8+3.2,y*8-7.7)-.5
  const u=x+Math.sin(y*9)*.034+.07*m
  const v=y+.06*Math.sin(x*5+y*6)+.064*m
  const mass = grain(17*u,19*v)*.46 + grain(u*38,v*41)*.31 + grain(u*104,v*126)*.16 + grain(x*240,y*220)*.07
  const front = smooth(.09,0,Math.abs(v-.21+u*.27+Math.sin(x*5)*.08))*.11
  return smooth(.52,.76,mass+front+polar*.13)
}

const globe=plate(function* () {
  const earth=new Print(2*radius,2*radius,-radius,-radius)
  const random=dice(3139)
  const land=continents()
  yield
  for(let py=-radius;py<radius;py++) {
    if(py%2===0) yield
    for(let px=-radius;px<radius;px++) {
      const x=(px+.5)/r,y=-(py+.5)/r
      const d2=x*x+y*y
      if(d2>1.21)continue
      const sun=-x*.78+y*.57
      if(d2>1){
        const halo=Math.exp((1-d2)*26)
        const c=tint(0x3884fd,0xff9050,smooth(.34,.96,sun))
        const rgb=tint(c,0xe4fbff,halo*halo*.67)
        earth.dot(px,py,rgb,halo*(.38+.49*smooth(-.77,.37,sun)))
        continue
      }
      const z=Math.sqrt(1-d2)
      const lat=Math.asin(y*latCos+z*latSin)
      const lon=lon0+Math.atan2(x,z*latCos-y*latSin)
      const u=(lon/rad+540)%360,v=90-lat/rad
      const warp=grain(u*.57,v*.61)-.5
      const k=4*(clamp(Math.floor((u+warp*.7)*4),0,1439)+1440*clamp(Math.floor((v+warp)*4),0,719))
      const coast=land[k]
      const fine=grain(u*1.8,v*1.5)
      const noise=grain(u*.12,v*.13)*.61 + (warp+.5)*.26 + fine*.13
      const polar=smooth(1.02,1.47,Math.abs(lat))
      const day=smooth(-.27,.5,sun-z*.47)
      const dusk=clamp(1-3*Math.abs(sun-z*.47))
      let c
      if(coast>55){
        const prairie=smooth(.25,.84,noise)
        c=tint(tint(0x171336,0x432c4c,prairie),tint(0x285066,0xa28d6c,prairie),day)
        const mountains=land[k+1]
        if(mountains>0) {
          const crest=mountains/255+(fine-.5)*.62+warp*.37
          const slope=land[k+17]-land[k-15]+242*(fine-.5)-86*warp
          const snow=crest>.94 && Math.abs(lat)>.47
          const lee=tint(0x1c1536,0x403956,day)
          const rock=tint(0x352549,0xb58267,day)
          const ice=tint(0x5a547e,0xffeaca,day)
          const facet=slope<37?lee:snow?ice:rock
          c=tint(c,facet,smooth(.06,.89,crest)*(.34+.54*day))
        }
      } else {
        c=tint(tint(0x0a0d2d,0x1c2157,noise),tint(0x12398c,0x2d88bb,noise),day)
        if(land[k-4]>55||land[k+4]>55||land[k-5760]>55||land[k+5760]>55)
          c=tint(c,0x78e0ef,.08+.48*day)
      }
      const mass=air(x,y,polar)
      const cloud=Math.round(mass*5)/5
      c=tint(c,0xc73549,dusk*(.05+.12*noise))
      const ice=tint(0x687dbe,0xffe9cc,day)
      c=tint(c,ice,Math.max(cloud*.84,polar*.74))
      c=tint(c,0xff9a61,dusk*cloud*.63)
      const rim=Math.pow(1-z,2.6)
      const atmosphere=tint(0x579eff,0xffb05c,smooth(.48,.93,sun))
      c=tint(c,atmosphere,rim*.82)
      c=tint(c,0xfffadc,smooth(.992,1,d2)*.65)
      if(coast>55 && cloud<.5 && day<.7 && Math.abs(lat)<.89 && random()>.996)
        c=tint(c,0xffbd74,.23+random()*.54)
      earth.dot(px,py,c)
    }
  }
  const b=earth.bake().getContext('2d')!
  b.translate(radius,radius)
  for(const site of towns) {
    const {dusk,n}=site
    const x=r*site.x,y=-r*site.y
    halo(b,x,y,6+Math.sqrt(n),4+Math.sqrt(n),'#fc8529',.29*dusk)
    for(let j=0;j<n;j++) {
      const a=random()*6.283
      const spread=Math.sqrt(n)*1.34*random()**1.65
      const dx=spread*Math.cos(a),dy=spread*Math.sin(a)*.54
      if((x+dx)**2+(y+dy)**2 > r*r)continue
      b.globalAlpha=(.21+random()*.72)*(.22+.78*dusk)
      dot(b,x+dx,y+dy-dx*.45,j%5 ? '#ff9444' : '#fff197')
    }
    b.globalAlpha=1
  }
  // Smaller impressions stop a row of windows from blinking out at
  // every change of scale. The final composite keeps a crisp pixel grid.
  const sizes=[b.canvas]
  for(const w of [500,250,125,63]){
    yield
    const mini=layer(w,w,true)
    mini.imageSmoothingEnabled=true
    mini.drawImage(sizes[sizes.length-1],0,0,w,w)
    sizes.push(mini.canvas)
  }
  return sizes
})

export function world(s:Moment) {
  const z=s.scale
  // Ease out of the valley with the western slope still in view.
  // Smoothly join the exponential flight at the same speed.
  const extent=z<.287 ? .287-.055*Math.tanh((.287-z)/.055) : z
  const r=192*Math.exp((.33-extent)*12.15)
  const reveal=smooth(.275,.417,z)
  const top=mix(26,20,smooth(.2,.32,z))
  const drift=s.reduced ? 0 : (terrain(s.seed+102,s.distance,1700)-.5)*54
  const x=mix(328,237,smooth(.28,.56,z)) + drift
  const y=mix(r+top,177,reveal) + smooth(.40,.55,z)*35
  return { x, y, r, anchor: {x:x+r*gold.x,y:y-r*gold.y} }
}

export function drawEarth(c:Ctx,s:Moment) {
  const e=world(s)
  const a=smooth(.15,.245,s.scale)*(1-smooth(.528,.611,s.scale))
  if(a<=0)return
  const size=radius/r * e.r
  const sunX=e.x-.78*e.r, sunY=e.y-.626*e.r
  c.save()
  c.globalAlpha*=a
  halo(c,e.x,e.y,1.47*e.r,1.46*e.r,'#363eab',s.glow*.36)
  const sheets=globe()
  const stop=Math.log2(r/e.r)
  const level=clamp(Math.round(stop),0,sheets.length-1)
  if(level===0)imprint(c,sheets[0],e.x-size,e.y-size,2*size,2*size,smooth(.78,.71,e.r/r))
  else imprint(c,sheets[level-1],e.x-size,e.y-size,2*size,2*size,smooth(level-.1,level+.1,stop),sheets[level])
  const lamps=smooth(530,218,e.r)*smooth(25,71,e.r)
  if(lamps>0){
    const power=c.globalAlpha
    for(const site of towns) {
      c.globalAlpha=power*lamps*site.dusk*smooth(6,41,site.n)*.9
      dot(c,e.x+e.r*site.x,e.y-e.r*site.y,'#ffcc79')
    }
    c.globalAlpha=power
  }
  if(sunX>-254 && e.r>41) {
    c.globalAlpha*=smooth(41,112,e.r)*smooth(-254,-96,sunX)
    halo(c,sunX,sunY,.55*e.r,.51*e.r,'#f87141',s.glow*.28)
    halo(c,sunX,sunY,.26*e.r,.23*e.r,'#ffae58',s.glow*.46)
    light(c,sunX,sunY,1.34*smooth(82,130,e.r),s.glow,'#ffc865')
  }
  c.restore()
}
