import { completed, witnessedStone, type State } from './state'

/** One place worth a little more of this particular visit. There's no
 * queue. Once you've been, the cassette doesn't produce a second errand. */
export interface Outing {
  where:'motel'|'ridge'|'lake'
  before:string
  line:string
  action:string
}
export function outing(s:State):Outing|undefined {
  if(s.part>=4||!completed(s)||s.retaking||!['piano','walk','scope','duet'].includes(s.mode))return
  const inside=s.inside==='motel'
  const valley=(age:number)=>s.history.traces.some(q=>q.house&&q.age===age)
  const bed=inside?'Walk over to the bed':'Go to the motel'
  switch(s.age){
    case 0:
      if(!s.bounceCount)return {
        where:'motel',before:'Before the train',
        line:inside?'“Can I try the springs?”':s.askedToJump?'“We’ve still got the room key.”':'“Can I jump on the motel bed? Just once?”',
        action:bed
      }
      break
    case 1:
      if(!valley(1))return {
        where:'ridge',before:'Before supper',
        line:'There’s a viewer just downhill from the dome.',action:'Stop at the overlook'
      }
      break
    case 2:
      if(!witnessedStone(s))return {
        where:'lake',before:'On the way home',
        line:s.history.exchange==='joined'?'A small hand winds up to throw.':'“Hang on. I found a flat one.”',
        action:s.mode==='duet'?'Wait for the stone':'Go back to the dock'
      }
      break
    case 3:
      // Offer a return only to a place the player knew before.
      if(valley(0)||valley(1)||valley(2)){
        if(!valley(3))return {
          where:'ridge',before:'Before you go',
          line:'A light’s on across the river.',action:'Look across the river'
        }
      } else if(s.history.bounces&&!s.bounceCount)return {
        where:'motel',before:'Before you go',
        line:'“I wonder if they’ve changed those beds.”',action:bed
      }
  }
}

export function checkDeparture(s:State){
  return s.mode==='wide'?s.reached:!!outing(s)
}
