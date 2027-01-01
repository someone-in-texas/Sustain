/** World origin is the left edge of the opening station view. Each
 * exterior owns an interval and draws relative to its own camera zero. */
export const STAGE = {
  station: { x: 0, min: -128, max: 768 },
  motel: { x: 1024, min: 1024, max: 1664 },
  lake: { x: 2048, min: 1920, max: 2816 },
  ridge: { x: 3200, min: 3072, max: 3968 },
} as const
export const ANCHORS = {
  phone: 18, soda: 66, piano: 152, tree: 344, bench: 516,
  motel: 1024 + 280, dock: 2048 + 298, overlook: 3200 + 105, observatory: 3200 + 484,
  lamp: 200, bed: 344, ice: 449, lens: 282, besideLens: 211, door: 52, tv: 124,
} as const
// Shared edges for feet and fingers. Leave the piano seat and the actual
// reaching poses where they are, even when starting a few steps away.
export const phoneLeft=-20, phoneEdge=46, sodaEdge=123, treeReach=59
export const WIDTH = 640, HEIGHT = 360, GROUND = 278
