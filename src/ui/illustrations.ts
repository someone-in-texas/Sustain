/**
 * Postage-stamp views on the inside of the cassette case.
 * A 28 × 18 pixel grid. The label is the button's accessible name.
 */
import type { Destination } from '../game/state'

const ink='#0e0b1c', brass='#ec974a', rose='#f86b51', pearl='#ffe09a',
  sky='#6a91c0', fern='#32767d', copper='#ab5737', dusk='#553651',
  night='#292840', glass='#9adad3', oak='#703433', snow='#fff1c8'
const paint=(c:string,d:string)=>'<path fill="'+c+'" d="'+d+'"/>'
const svg=(d:string)=>'<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 28 18">'+d+'</svg>'

const art: Record<Destination,string>={
  station:svg(
    paint(ink,'M2 6h21v2h1v5h-1v5H4v-3H2Z')+
    paint(oak,'M3 7h19v10h-2v-5H6v5H4V9H3Z')+
    paint(copper,'M3 6h19v1H3z M5 8h15v4H5z M21 10h2v2h-2z')+
    paint(brass,'M4 6h10v1H4z M5 8h1v3H5z M8 9h10v1H8z M4 13h1v3H4z')+
    paint(ink,'M5 11h17v3H5z M8 15h9v2H8z')+
    paint(pearl,'M5 12h16v1H5z M19 8h1v1h-1z')+
    paint(oak,'M7 11h1v1H7z M10 11h1v1h-1z M13 11h1v1h-1z M15 11h1v1h-1z M18 11h1v1h-1z')+
    paint(brass,'M12 0h1v2h2v1h2v1H8V3h2V2h2z M7 5h1v1H7z M18 5h1v1h-1z')+
    paint(snow,'M11 4h4v1h-4z M4 6h4v1H4z')+
    paint(fern,'M21 3h2v3h-2z M21 4h-2V3h2z M23 4V3h2v1z')+
    paint(pearl,'M22 1h2v2h-2z M19 2h1v1h-1z')
  ),
  bench:svg(
    paint(ink,'M3 8h22v9h-4v-3H8v3H4v-4H2v-3h1z')+
    paint(oak,'M4 8h20v3H4z M3 12h22v2H3z M5 13h2v4H5z M21 13h2v4h-2z')+
    paint(copper,'M4 8h20v1H4z M4 10h20v1H4z M2 12h24v1H2z')+
    paint(brass,'M4 8h10v1H4z M6 10h6v1H6z M2 12h15v1H2z M21 13h1v3h-1z')+
    paint(pearl,'M5 8h2v1H5z M22 10h1v1h-1z M3 12h4v1H3z')+
    paint(sky,'M9 2h4v1h1v3h-2v1H8v1H5V7h1V6h1V4h2z')+
    paint(glass,'M9 2h4v1H9z M7 4h3v1H7z')+
    paint(ink,'M12 3h1v1h-1z M14 4h2v1h-2z M9 7h1v1H9z')+
    paint(brass,'M11 5h3v1h-1v1h-2z')
  ),
  motel:svg(
    paint(oak,'M6 7h2v11H6z M20 7h2v11h-2z')+
    paint(rose,'M1 6h26v10H1z')+
    paint(ink,'M2 7h24v8H2z')+
    paint(pearl,'M2 6h9v1H2z M12 15h12v1H12z')+
    paint(snow,'M3 9h1v1h1v1h1v-1h1V9h1v5H7v-3H6v1H5v-1H4v3H3z M9 9h3v5H9z M10 10v3h1v-3z M13 9h3v1h-1v4h-1v-4h-1z M17 9h3v1h-2v1h2v1h-2v1h2v1h-3z M21 9h1v4h3v1h-4z')+
    paint(glass,'M13 0h2v2h3v1h-2v2h1v1h-2V5h-2v1h-2V5h1V3h-2V2h3z')
  ),
  lake:svg(
    paint(fern,'M1 10h26v1H1z M4 12h16v1H4z M16 14h10v1H16z M7 15h7v1H7z')+
    paint(sky,'M4 8h6V7h2v1h2v1H4z M19 9h6v1h-6z M21 6h3v2h-3z')+
    paint(brass,'M3 8h2V6h1V4h2V3h4v1h2v2h1v2h2v1H3z M7 11h7v1H7z M9 13h3v1H9z M8 15h5v1H8z M10 17h2v1h-2z')+
    paint(pearl,'M6 8V6h1V5h5v1h1v2z M6 9h10v1H6z M8 11h4v1H8z')+
    paint(oak,'M13 12h14v2H13z M16 11h2v6h-2z M23 8h2v7h-2z')+
    paint(copper,'M13 12h14v1H13z M16 10h2v5h-2z M23 9h2v4h-2z')+
    paint(pearl,'M13 12h9v1h-9z M16 10h2v1h-2z M23 8h2v1h-2z')+
    paint(glass,'M4 13h3v1H4z M21 15h4v1h-4z M13 16h3v1h-3z')
  ),
  ridge:svg(
    paint(dusk,'M1 14h2v-2h2v-2h2V8h2V6h2V4h2V2h2v2h2v2h2v3h3V7h2v3h2v2h1v4H1z')+
    paint(sky,'M1 14h2v-2h2v-2h2V8h2V6h2V4h2V2h2v5h-2v4h-2v2H8v1z M18 10h2V9h2V7h2v3h-2v2h-4z')+
    paint(snow,'M9 6h2V4h2V2h2v2h2v2h2v2h-3V7h-2v1h-2v1h-2V8H9z M22 7h2v2h-2z')+
    paint(brass,'M3 5h1V4h1v1h1v1H5v1H4V6H3z M11 13h5v1h-5z M15 14h7v1h-7z M17 15h3v1h-3z M13 16h5v1h-5z')+
    paint(fern,'M1 15h1v-2H1v-1h1v-2h1v2h1v1H3v1h2v3H1z M7 14h1v-2h1v2h1v1h1v2H6v-2h1z M22 13h2v-2h1V9h1v3h1v5h-5z')
  ),
  dome:svg(
    paint(dusk,'M4 10h20v7H4z')+
    paint(night,'M6 9h16v8H6z')+
    paint(fern,'M5 8h1V6h1V5h2V3h3V2h4v1h3v2h2v2h1v3H5z')+
    paint(sky,'M5 8h1V6h1V5h2V3h3V2h3v2h-3v2h-2v2H9v2H5z')+
    paint(glass,'M7 5h2V4h1V3h3v1h-2v1h-1v1H7z M5 8h1v2H5z')+
    paint(ink,'M14 2h2v1h1v2h1v5h-3V6h-1z M10 12h7v5h-7z')+
    paint(brass,'M3 10h21v1H3z M6 13h2v2H6z M19 13h2v2h-2z M12 13h3v4h-3z')+
    paint(pearl,'M3 10h7v1H3z M11 12h5v1h-5z M23 1h1v2h2v1h-2v2h-1V4h-2V3h2z')
  ),
}

export const miniature=(n:Destination)=>art[n]

// The marks over the gold, blue and rose lines are the shapes a listener
// will see here. Keep the breaks in the plucked string and the low keys
// broad enough to tell one part from another with the colors turned off.
const lines=[
  'M2 12L9 6L17 4L29 10',
  'M2 3L11 5L28 12 M2 3V14 M11 5V14 M28 12V14',
  'M2 8Q16 18 29 5 M3 9Q16 19 29 6',
  'M3 13L10 8L18 3L28 5',
  'M5 5Q14 1 26 11',
  'M2 12Q7-6 14 12Q18 0 23 12Q26 5 30 12',
  '',
]
const marks=[
  'M0 11h5v3H0z M7 5h5v3H7z M15 3h5v3h-5z M27 9h5v3h-5z',
  'M1 2h3v4H1z M10 4h3v4h-3z M27 11h3v4h-3z',
  'M0 6h4v4H0z M27 3h4v4h-4z',
  'M0 11h7v4H0z M7 6h7v4H7z M15 1h7v4h-7z M25 3h7v4h-7z',
  'M4 1h2v3h3v2H6v3H4V6H1V4h3z M25 7h2v3h3v2h-3v3h-2v-3h-3v-2h3z',
  'M0 12h5v2H0z M11 12h6v2h-6z M21 12h4v2h-4z M28 12h4v2h-4z',
  'M8 7h2V5h3V4h7v1h3v2h2v4h-3v1H10v-1H8z',
]
const phrases=marks.map((d,i)=>{
  const color=i===4?'#97eaff':i>4?'#ffafbd':'#ffd68b'
  return '<svg class="phrase" aria-hidden="true" viewBox="0 0 32 16" fill="none"><path stroke="'+color+'" d="'+lines[i]+'"/>'+paint(color,d)+'</svg>'
})
export const notation=(voice:number,offer:boolean)=>phrases[voice===5&&offer?6:voice]
