import type {State} from './state'

// All four ages use the same button. Time zero is the switch underneath
// her finger. The machine, the two sets of hands and the sound share it.
export const pushTime=.276, reachTime=1.2, flapTime=3.65
export const traySpot=110, sipStart=1.15, pickUp=1.65, tabTime=2.47
export const tasteTime=3.36, setDown=4.32, sipEnd=4.8
export const drinkCues=[['tab',tabTime],['sip',tasteTime],['tray',setDown]] as const

export function sharing(s:State) {
  const t=s.t-s.sodaAt
  return s.sharingDrink && s.age===2 && !s.inside && t>=sipStart && t<sipEnd
}
