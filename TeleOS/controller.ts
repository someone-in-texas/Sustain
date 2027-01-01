import type { Host } from '../src/ui/input'
import type { Page } from '../src/ui/menu'
import type { Cue, SoundState } from '../src/game/sound'
import { ContactTrack, type Range } from './rumble'

interface ConsolePad extends Gamepad { readonly switchLayout?:boolean }
interface Bridge {
  readonly suspended:boolean
  readonly fullscreen?:boolean
  readonly saves?:unknown
  pollGamepads?():readonly (ConsolePad|null)[]
  getRumbleCapabilities?(seat:number):Range|null
  showControllers?():void
}
declare global { interface Window { TeleOS?:Bridge } }

const track=new ContactTrack()
const key='sustain.controller.rumble'
let preference:boolean|undefined
const guestRumble=new WeakMap<Host['game'],boolean>()
let pad:ConsolePad|null=null

function forget() {
  track.clear()
  pad=null
}

if(typeof window!=='undefined' && window.TeleOS){
  try {
    const p=localStorage.getItem(key)
    if(p==='on'||p==='off')preference=p==='on'
  } catch { /* This session still has a working switch. */ }
  for(const event of ['gamepaddisconnected','teleos:close','pagehide'])window.addEventListener(event,forget)
  // Managed suspension freezes the game clock. Do not drop the next
  // scheduled tap, which still belongs to the same tape on resume.
  window.addEventListener('teleos:suspend',()=>track.pause())
}

// Our controls are named after the letters on the buttons. Swap both
// pairs on Switch layouts, including for the cassette and pause menus.
// Keep the immutable host snapshot intact and poll only once per frame.
export function byLetter(p:ConsolePad):Gamepad {
  if(!p.switchLayout)return p
  const [b,a,y,x,...rest]=p.buttons
  return {...p,buttons:[a,b,x,y,...rest]}
}

export function player(host:Host):readonly (Gamepad|null)[] {
  const bridge=window.TeleOS
  if(!bridge)return navigator.getGamepads()
  const sample=bridge.pollGamepads?.()??navigator.getGamepads()
  const current=sample[0]
  if(!current?.connected){
    if(pad)forget()
    return []
  }
  if(!pad)host.device='pad'
  pad=current
  return [byLetter(current)]
}

export const shoulder=()=>pad?.switchLayout?'L':'LB'
const rumble=(host:Host)=>guestRumble.get(host.game)??preference
const enabled=(host:Host)=>rumble(host)??!host.game.settings.reduced

export function contacts(host:Host,frame:SoundState,cues:Cue[]) {
  const bridge=window.TeleOS
  if(!bridge)return
  if(!pad?.vibrationActuator||bridge.suspended||host.device!=='pad'||!enabled(host)){
    track.clear()
    return
  }
  track.step(frame,cues,pad.vibrationActuator,bridge.getRumbleCapabilities?.(0))
}

export function menuExtras(host:Host,page:Page) {
  const bridge=window.TeleOS
  if(!bridge)return
  track.pause(host.game.s.t)
  if(page==='confirm'){
    const text=host.dialog.querySelector('p')
    if(text){
      text.textContent='A new walk replaces this one. Your first finished walk stays on this device.'
    }
  }
  if(page==='settings'){
    const label=document.createElement('label')
    label.className='check'
    label.innerHTML='<input type="checkbox" id="rumble"><span>Controller rumble</span>'
    const input=label.querySelector('input')!
    input.checked=enabled(host)
    input.addEventListener('input',()=>{
      if(host.guest){guestRumble.set(host.game,input.checked);return}
      preference=input.checked
      if(!preference)track.clear()
      try { localStorage.setItem(key,preference?'on':'off') } catch { /* session only */ }
    })
    // Until explicitly set, follow the player's motion preference,
    // including a change made in this very dialog.
    const reduce=host.dialog.querySelector<HTMLInputElement>('[data-setting="reduced"]')
    reduce?.addEventListener('input',()=>{
      if(rumble(host)===undefined)input.checked=!reduce.checked
    })
    host.dialog.querySelector('.pairs')?.append(label)
  }
  if(page==='pause'&&bridge.showControllers){
    const button=document.createElement('button')
    button.type='button'
    button.textContent='Controllers in TeleOS'
    button.addEventListener('click',()=>bridge.showControllers?.())
    host.dialog.querySelector('[data-cmd="controls"]')?.after(button)
  }
}
