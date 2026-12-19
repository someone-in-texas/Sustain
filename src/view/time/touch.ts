import type { Point } from './model'

/** The same gold line passes through four hands. At a distance it's
 * possible to hear each in turn by following that one line. */
export type Part = number | 'gold'
type Person = { voice:number, shoulder:Point, hip:Point, hand:Point }
type Strand = { voice:Part, points:Point[] }

function gap(a:Point,b:Point,x:number,y:number){
  const dx=b.x-a.x,dy=b.y-a.y
  const f=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
  return (x-a.x-f*dx)**2+(y-a.y-f*dy)**2
}

/** Keep only what was painted, in the coordinates seen by the player.
 * A pull begins over exactly the same pixels as a single tap. */
export class ListeningMap {
  people:Person[]=[]
  threads:Strand[]=[]
  clear(){
    this.people.length=this.threads.length=0
  }
  body(voice:number,shoulder:Point,hip:Point,hand:Point){
    this.people.push({voice,shoulder,hip,hand})
  }
  project(map:(p:Point)=>Point){
    for(const person of this.people){
      person.shoulder=map(person.shoulder)
      person.hip=map(person.hip)
      person.hand=map(person.hand)
    }
  }
  at(x:number,y:number,padding=15):Part|undefined {
    let best=Infinity,part:Part|undefined
    for(const {voice,shoulder:a,hip:b,hand} of this.people){
      const room=Math.max(6,Math.min(24,Math.abs(a.y-b.y)*.6))
      const axis=gap({x:a.x,y:a.y-room}, {x:b.x,y:b.y+room},x,y)
      const arm=gap(a,hand,x,y)+20
      const d=Math.min(axis,arm)
      if(d<=(room*.64+padding)**2 && d<=best){part=voice;best=d}
    }
    if(part!==undefined)return part
    best=padding**2
    for(const {voice,points} of this.threads){
      for(let j=1;j<points.length;j++){
        const d=gap(points[j-1],points[j],x,y)
        if(d<=best){part=voice;best=d}
      }
    }
    return part
  }
}
