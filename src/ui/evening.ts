import { themes } from '../audio/score'
import { ease } from '../game/state'

/** A caption for the lower part. Each little reflection sits below the
 * string that's sounding. The keys are drawn at their real intervals,
 * independent of the eight notes the player can reach. */
const evening = themes[3]
const steps=[0,.5,1,1.5,2,3,3.5,4,4.5,5,5.5,6]
const left=14, pitchX=(pitch:number)=>left+9*(Math.floor((pitch-36)/12)*7+steps[pitch%12])
const sharp=(n:number)=>!Number.isInteger(steps[n%12])
export const lowNotes=[...new Set(evening.notes.map(n=>n.pitch))] as const
const slots=new Map(lowNotes.map((p,i)=>[p,i]))
const start=36

// Actual attacks, lengths and rests. Two A3s share a sounding string.
export function keyLevels(t:number,out=new Float32Array(lowNotes.length)) {
  out.fill(0)
  for(const note of evening.notes){
    const age=t-note.at
    if(age<0)break
    if(age>note.hold+1.05)continue
    const i=slots.get(note.pitch)!
    const tail=1-ease((age-note.hold)/1.05)
    out[i]=Math.max(out[i],tail*(.46+.54*(1-ease(age/.66)))*Math.min(1,.74+note.velocity/202))
  }
  return out
}

function paper(){
  let ivories='',ebony=''
  for(let i=start;i<start+36;i++){
    const x=pitchX(i)
    if(sharp(i))ebony+='<path d="M'+Math.floor(x+2)+' 16v11h5V16z"/>'
    else ivories+='<path d="M'+x+' 16v18h8V16z"/>'
  }
  let lights=''
  for(const note of lowNotes){
    const x=pitchX(note)+4
    const y=sharp(note)?25:32
    lights+='<g data-note="'+note+'" transform="translate('+Math.floor(x)+' 0)" opacity="0">'+
      '<path fill="#ff9e3e" d="M-3 '+(y-7)+'h7v9h-7z"/>'+
      '<path fill="#fff3b9" d="M-2 '+(y-6)+'h5v6h-5z M0 '+(y-11)+'h1v5H0z"/>'+
      '<path fill="#ffb54e" d="M-5 36H5v1H-5z M-1 38h5v1h-5z M-5 40h8v1h-8z M-2 44h4v1h-4z M-4 49h4v1h-4z"/>'+
      '<path fill="#fff6cf" d="M-3 36h6v1h-6z M-1 40h2v1h-2z M0 46h2v1H0z"/>'+
      '<path fill="#fa7a58" d="M0 43h6v1H0z M-1 52h4v1h-4z"/></g>'
  }
  return '<svg viewBox="0 0 216 58" shape-rendering="crispEdges" aria-hidden="true">'+
    '<path fill="#170e22" d="M8 13h200v22H8z"/>'+
    '<path fill="#a36a5b" d="M9 13h198v1H9z M8 17h4v16H8z M204 17h4v16h-4z"/>'+
    '<path fill="#fac980" d="M8 16h3v1H8z M205 16h3v1h-3z M16 14h184v1H16z"/>'+
    '<g class="ivory" fill="#806079">'+ivories+'</g><g fill="#1d1225">'+ebony+'</g>'+
    '<path fill="#745067" d="M38 38h66v1H38z M114 38h72v1h-72z M34 42h16v1H34z M76 43h21v1H76z M139 40h34v1h-34z"/>'+
    lights+'</svg>'
}

export class Evening {
  private art?:HTMLDivElement
  private keys:SVGElement[]=[]
  private levels=new Float32Array(lowNotes.length)
  private before=new Int8Array(lowNotes.length).fill(-1)
  paint(host:HTMLElement,visible:boolean,t:number) {
    if(!visible) {
      if(this.art&&!this.art.hidden)this.art.hidden=true
      return
    }
    if(!this.art){
      this.art=document.createElement('div')
      this.art.id='low-keys'
      this.art.innerHTML=paper()
      this.keys=Array.from(this.art.querySelectorAll<SVGElement>('[data-note]'))
      host.append(this.art)
    }
    if(this.art.hidden)this.art.hidden=false
    keyLevels(t,this.levels)
    for(let i=0;i<this.keys.length;i++){
      const step=Math.round(this.levels[i]*24)
      if(step!==this.before[i]){
        this.keys[i].setAttribute('opacity',String(step/24))
        this.before[i]=step
      }
    }
  }
}
