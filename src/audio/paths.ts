import type { Age } from '../art/types'
import { dice } from './instruments'
import type { Bar, Piece, Timbre } from './score'

// Written as little two-bar breaths. The last note in each is a common tone,
// or an open fifth, so only the environment is needed between variations.
const cells: Bar[] = [
  [[.22,62,44,3.3],[3.27,67,42,2.52],[6.17,66,38,3.84]],
  [[.91,69,42,2.21],[3.3,71,47,2.51],[5.04,66,41,1.7],[7.36,62,38,3.61]],
  [[.04,64,39,4.61],[4.3,66,37,1.41],[6.21,69,43,2.84],[9.72,62,36,2.08]],
  [[1.05,57,42,3.74],[4.57,62,43,2.71],[6.69,64,44,3.1],[9.05,66,36,2.49]],
  [[.33,71,43,3.25],[3.86,69,37,1.7],[5.02,66,34,1.61],[7.02,64,34,3.79]],
  [[.05,62,41,4.32],[4.39,59,43,1.81],[6.84,57,35,3.54]],
  [[1.49,66,43,2.46],[2.98,69,38,2.27],[5.26,74,41,3.12],[9.02,71,35,2.32]],
  [[0,67,43,2.7],[2.79,66,39,3.16],[6.22,62,41,3.92]],
  [[.14,64,47,3.58],[3.17,69,41,3.29],[7.65,66,39,3.39]],
  [[.55,62,39,4.23],[4.31,71,42,2.47],[6.89,69,39,3.04]],
  [[2.02,59,41,4.64],[8.14,62,38,3.07]],
  [[.24,69,38,2.84],[3.54,74,42,2.69],[7.22,76,39,2.29],[9.54,71,35,2.38]],
]
const family: Timbre[] = ['keys','silver','wood','keys']
const registers = [0,0,-12,-12]
const barLengths = [2.62,2.157,2.71,2.86]

/** A small shuffled deck without replacement. Reproducible per save and
 * movement, with the previous two ideas excluded across the shuffle. */
export class Paths {
  private readonly random: () => number
  private bag: number[]=[]
  private recent: number[]=[]
  constructor(seed:number) { this.random=dice(seed ^ 0x70696e65) }

  draw() {
    if (!this.bag.length) {
      this.bag=cells.map((_,i)=>i)
      for(let i=this.bag.length-1;i>0;i--) {
        const j=Math.floor(this.random()*(i+1))
        const v=this.bag[i]
        this.bag[i]=this.bag[j]
        this.bag[j]=v
      }
    }
    let index=this.bag.length-1
    while(index>0 && this.recent.includes(this.bag[index])) index--
    const n = this.bag.splice(index,1)[0]
    this.recent=[n,...this.recent.slice(0,1)]
    return n
  }
  wait(walking:boolean, later:boolean) {
    return Math.floor((walking?6:9)+this.random()*(later?8:13))*2.38
  }
  phrase(age:Age, walking:boolean, held:boolean): Piece {
    const cell=cells[this.draw()]
    const octave = registers[age] + (age===1 && this.random()<.35 ? 12 : 0)
    const measure = barLengths[age]*(walking ? .94 : 1.11)*(.95+this.random()*.095)
    const level = (walking ? .97 : .85)*(.83+this.random()*.21)
    const slow = age===2
    const notes = cell.map(([eighth,key,v,len],i)=>{
      const inflection = age===1 && i%2===1 ? .44 : 0
      const at = (eighth+inflection)*measure/6 + .063
      const pitch = key+octave
      return { at, pitch, velocity:v*level,
        hold:len*measure/6*(held ? 1.36 : 1), voice:age, family:family[age] }
    })
    if(this.random()<.47 || held) {
      const t=notes[0].at
      notes.push({at:t+.114,pitch:slow?69:(age===3?38:50),velocity:held ? 33 : 25,
        hold:2.91,voice:age,family:slow ? 'glass' : 'air'})
    }
    notes.sort((a,b)=>a.at-b.at)
    return {notes,bars:[.06,measure+.06,2*measure+.06],duration:2*measure+1.67}
  }
}
