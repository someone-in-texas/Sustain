export interface Settings {
  music: number
  effects: number
  mute: boolean
  captions: boolean
  contrast: boolean
  reduced: boolean
  dim: boolean
  toggle: boolean
  speed: number
  touch: boolean
}
export function defaults(reduced=false):Settings {
  return { music:.84, effects:.82, mute:false, captions:false, contrast:false, reduced, dim:false, toggle:false, speed:1, touch:false }
}
export function sanitizeSettings(raw:unknown, reduced=false):Settings {
  const out=defaults(reduced)
  if(!raw || typeof raw!=='object') return out
  const rows=raw as Record<string,unknown>
  for(const k of ['music','effects','speed'] as const) {
    const v = rows[k]
    if(typeof v==='number' && Number.isFinite(v)) out[k]=Math.max(k==='speed'?.5:0,Math.min(k==='speed'?1.5:1,v))
  }
  for(const k of ['mute','captions','contrast','reduced','dim','toggle','touch'] as const) {
    const v=rows[k]
    if(typeof v==='boolean') out[k]=v
  }
  return out
}
