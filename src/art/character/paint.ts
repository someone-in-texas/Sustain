import type { Actor } from '../types'
import { mix, sat } from './raster'

const ink = '1b1024 2a1529 442036 662941 985745 d48655'
const childHair = '170f24 241126 39172b 582235 8c3737 cc5a3f ff9d47 ffd76c'
const blackHair = '171027 23152d 382037 532638 803841 b95948 f69251 ffd375'
const chestnut = '261326 341a31 59263b 813944 ae5143 de7749 ffab56 ffe18b'
const silver = '483248 765265 a8787d d69e8c eeb59e fbd2af ffe8cd fff6da'
const brass = '522434 8e4336 c66d38 e69a43 ffbd51 ffe48b fff4cb'
const skin = '532136 8f383b be5743 e47a52 fa9966 ffb576 ffd78a fff0b3'
const copper = '451d31 72283b 9d413a bf5b3f e38354 f69965 ffbb71 ffe395'
const olive = '462135 6b313c 98493b c36b4e e78e56 fda96d ffc27b ffe8a1'
const leather = '231322 351827 552333 723335 974631 bd6c3c e29c54 ffd982'
const wool = '573044 935363 bf7871 e7a282 f7c496 ffe1b9 fff7d0'
const teal = '15142c 1b2840 21405a 255e70 308782 59b58e 9ed599 dfeeb6'
// The same worn cream plush and red ribbon as the toy beside the stool.
const plush = '612439 7b363c a55842 e98551 f39c57 ffd083 ffe2a1 fff1b4 a32931 d93932'
const phone = '0e0c1b 170f24 2c1727 50384c 493349 686077 a9674f d58b59 f2b476 ffe2a0'
const coat = [
  '3d1421 73192b a8282b cd3425 e54823 fa6b25 ff9c34 ffe081',
  '2c1127 50172f 801c33 a82b30 c83628 e94b26 ff8233 ffd975',
  '301327 581631 7e1e35 a42a32 c13931 e7592e ff8d3d ffd263',
  '2b1026 49132f 6b1733 921f30 b5322d d74526 f47c32 ffc45e',
  '391931 69303a 974230 b05b30 d67b31 f19f38 ffc35b ffe28f',
  '15142f 212444 273859 354f73 4b7691 7da59f acc79d f6db91',
]
const trousers = [
  '221329 351a39 552848 76344e 9c4d4e be6b57 eb9955',
  '1d152b 2e1a31 432539 602e3c 7e4141 9d5747 dc8152',
  '18132e 242340 38354e 514561 705565 966d66 ca8963',
  '20152c 321c32 46273b 623342 834341 a7654e d48957',
  '17172d 212743 303856 435578 5b7186 879187 d7a76e',
  '15122b 241f3b 302f50 474564 666280 988485 d6a170'
]

/** Program colors as distinct ramps. Keep the darkest values purple and
 * preserve a few gold lights in the eyes and hair at night. */
function palette(id: number, dusk: number) {
  const colors = (list: string) => list.split(' ').map(hex => {
    const src = parseInt(hex, 16)
    const r = src >>> 16, g = (src >>> 8) & 255, b = src & 255
    const d = dusk * mix(1, 0.36, sat((g - 130) / 100))
    const R = Math.round(mix(r, r * .75, d))
    const G = Math.round(mix(g, g * .83 + 3, d))
    const B = Math.round(mix(b, b + 23, d))
    return (255 << 24 | B << 16 | G << 8 | R) >>> 0
  })
  return {
    ink: colors(ink), hair: colors([childHair, blackHair, blackHair, silver, chestnut, blackHair][id]),
    salt: colors(silver), brass: colors(brass), face: colors(id === 4 ? copper : id === 5 ? olive : skin),
    hide: colors(leather), wool: colors(wool), teal: colors(teal), plush: colors(plush),
    coat: colors(coat[id]), trousers: colors(trousers[id]), phone: colors(phone)
  }
}
export type Paint = ReturnType<typeof palette>
const light: Paint[] = []
export function paintFor(a: Actor) {
  const i = a.role === 'companion' ? 4 : a.role === 'observer' ? 5 : a.age
  const night = Math.round(sat(a.night) * 12)
  const key = night * 6 + i
  return light[key] ??= palette(i, night / 12)
}
