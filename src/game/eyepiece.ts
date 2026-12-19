// Vertical offset from the original head of the brass instrument.
export const headHeight=[11,-18,-17,-6] as const

// The view through the glass, her hand and the telescoping eye cup
// follow the same half-second movement in either direction. A second
// look during the release can pick it up exactly where it is.
export const viewerHold=4.95
export const viewerEnd=5.4
export function viewerPhase(t:number){
  if(t<=viewerHold)return Math.min(.5,Math.max(0,t))
  return Math.max(0,(viewerEnd-t)*.5/(viewerEnd-viewerHold))
}
