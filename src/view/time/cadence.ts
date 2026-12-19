import type {Moment} from './model'

export type Pass = 'both'|'room'|'sky'|'far'

/**
 * Only the wide view has two large, independently moving backdrops.
 * When painting the pair overruns a frame, alternate their detail passes
 * for a short time. The camera transform, audio, foreground, trajectories
 * and hit projection stay on the live clock.
 *
 * An input that changes the subject or scale abruptly calls for both.
 * No time is borrowed from an edit, a different walk or an old frame.
 */
export class Cadence {
  constructor(private now=()=>performance.now()){}
  private last?:Moment
  private start=0
  private skips=0
  private slow=0
  private side=false
  begin(s:Moment):Pass {
    const old=this.last
    this.last=s
    this.start=this.now()
    if(!old||!this.skips||s.t<=old.t||s.t-old.t>.065||s.history!==old.history||
      s.angle!==old.angle||s.voice!==old.voice||s.inspect<old.inspect||
      s.glow!==old.glow||s.reduced!==old.reduced||Math.abs(s.sustain-old.sustain)>.11||
      Math.abs(s.distance-old.distance)>5||s.scale>=.235||old.scale>=.235||
      Math.abs(s.distance)>450||Math.abs(old.distance)>450) {
      this.side=false
      return 'both'
    }
    // The seated child now stands under four pixels tall. Her wrist
    // would move by less than a tenth of a pixel. Keep that impression
    // while the lights, landscape and walking angle continue to move.
    if(s.scale>.145&&old.scale>.145){
      this.side=false
      return 'far'
    }
    if(Math.abs(s.scale-old.scale)>.008){
      this.side=false
      return 'both'
    }
    this.skips--
    this.side=!this.side
    return this.side?'sky':'room'
  }
  end(both:boolean){
    if(!both)return
    const ms=this.now()-this.start
    this.slow=ms>18?Math.min(3,this.slow+1):Math.max(0,this.slow-1)
    this.skips=this.slow>=2?44:0
  }
  reset(){
    this.last=undefined
    this.slow=this.skips=0
  }
}
