import { cap, outside } from '../game/state'
import { atTape, canFinish, tapping } from '../game/tape'
import { backLabel } from '../game/story'
import { pedalHit, walkingHit } from './pick'
import { still } from '../game/game'
import type { Axes } from '../game/state'
import type { Game } from '../game/game'
import type { Renderer } from '../view/render'
import type { Device } from './menu'

export interface Host {
  game:Game
  renderer:Renderer
  surface:{wake():void}
  dialog:HTMLDialogElement
  device:Device
  sync(now:number):void
  start():void
  run(cmd:string):void
  flush():void
  started:boolean
  restored:boolean
  guest:boolean
}
const keyMap:Record<string,string>={
  ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',KeyA:'walkLeft',KeyD:'walkRight',
  KeyW:'auto',KeyE:'act',Enter:'act',NumpadEnter:'act',Space:'pedal',KeyQ:'back',Escape:'pause',
  BracketLeft:'earlier',BracketRight:'later',KeyC:'cassette',KeyT:'take',KeyH:'hint',KeyM:'mute',KeyR:'home',KeyF:'assist',
}
const direction=new Set(['left','right','turnLeft','turnRight','walkLeft','walkRight','up','down'])
const mapStick=(v=0)=>Math.abs(v)<.22?0:Math.sign(v)*cap((Math.abs(v)-.22)/.78)
const padCommands:Record<number,string>={0:'act',2:'cassette',3:'auto',4:'pedal',5:'pedal',6:'pedal',7:'pedal',8:'home',9:'pause',10:'hint'}
function buttons(p:Gamepad){return p.buttons.map(b=>b.value>.54||b.pressed)}
const fields='button:enabled,input:enabled'
const arrows:Record<string,number>={ArrowUp:-1,ArrowDown:1,ArrowLeft:-2,ArrowRight:2}

// The hosting page can put keyboard-accessible controls next to <main>.
// Leave those events alone, including keys retargeted at a shadow host.
export function gameEvent(e:Event){
  const target=e.target
  return !(target instanceof Element)||target===document.body||
    target===document.documentElement||!!target.closest('#game')
}

// Dialogs can switch between two and three columns when a phone turns.
// Read the actual rows on a key edge. Tab still follows document order.
function selectNeighbor(dialog:HTMLDialogElement,v:number){
  const rows:{el:HTMLElement,x:number,y:number}[][]=[]
  for(const el of dialog.querySelectorAll<HTMLElement>(fields)){
    const r=(el.closest('label')??el).getBoundingClientRect()
    if(!r.width||!r.height)continue
    const spot={el,x:r.x+r.width/2,y:r.y+r.height/2}
    const row=rows.find(a=>Math.abs(a[0].y-spot.y)<1)
    if(row)row.push(spot)
    else rows.push([spot])
  }
  // Two tracks of a tape may be printed side by side, each with its
  // own column of buttons. Arrow keys follow ink, Tab follows the page.
  rows.sort((a,b)=>a[0].y-b[0].y)
  for(const r of rows)r.sort((a,b)=>a.x-b.x)
  const i=rows.findIndex(row=>row.some(a=>a.el===document.activeElement))
  if(i<0){rows[0]?.[0].el.focus();return}
  const row=rows[i],j=row.findIndex(a=>a.el===document.activeElement)
  if(Math.abs(v)===2){
    row[(j+Math.sign(v)+row.length)%row.length].el.focus()
  }else{
    const x=row[j].x,next=rows[(i+v+rows.length)%rows.length]
    next.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b).el.focus()
  }
}
type Contact={x:number;y:number;last:number;moved:boolean;at:number;star?:boolean;inward?:number;part?:number|'gold'}
export class Input {
  private held=new Map<string,string>()
  private touches=new Map<number,Contact>()
  private padKeys:boolean[]=[]
  private analog={x:0,y:0}
  private padLock=false
  private padIndex=-1
  private leaving?:{action:string;since:number}
  get backFill(){return this.leaving?cap((performance.now()-this.leaving.since)/2000):0}
  // Off the ends of the eight keys, A carries on with the tune.
  // This is a cursor, not a note or part of a saved performance.
  padNote=-1
  private noteStick=0
  private menuVector=0
  private serial=0
  private host:Host
  private get game(){return this.host.game}
  constructor(host:Host){
    this.host=host
    this.serial=this.game.serial
    document.addEventListener('keydown',this.keydown)
    document.addEventListener('keyup',this.keyup)
    document.addEventListener('pointerdown',this.pointerdown)
    document.addEventListener('pointermove',this.pointermove)
    document.addEventListener('pointerup',this.pointerup)
    document.addEventListener('pointercancel',this.pointerup)
    document.addEventListener('contextmenu',ev=>{if(ev.target===host.renderer.canvas)ev.preventDefault()})
    document.addEventListener('click',event=>{
      // Screen reader activation and native button keyboard activation.
      if(!gameEvent(event))return
      const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-cmd]')
      if(!button||button.ariaDisabled==='true')return
      if(host.dialog.contains(button)) {
        host.run(button.dataset.cmd!)
      }else if(event.detail===0){
        const cmd=button.dataset.cmd!
        this.begin('keyboard',cmd)
        if(direction.has(cmd)){
          if(cmd.startsWith('turn'))this.game.rotate(cmd==='turnRight'?.16:-.16)
          else this.game.walkTo(this.game.x+(cmd==='left'?-100:100))
        }else{
          host.run(cmd)
          if(cmd==='pedal'&&!this.game.settings.toggle)host.run('lift')
        }
      }
    })
    document.addEventListener('change',event=>{
      const el=event.target
      if(el instanceof HTMLInputElement&&el.id==='timeline'&&gameEvent(event)){
        host.sync(performance.now())
        host.run('seek/'+el.value)
      }
    })
    window.addEventListener('gamepaddisconnected',e=>{
      if(e.gamepad.index===this.padIndex){this.padIndex=-1;this.releasePad();this.host.device='keyboard'}
    })
  }
  private begin(device:Device,cmd?:string){
    this.host.sync(performance.now())
    this.leaving=undefined
    if(device!=='pad')this.padNote=-1
    this.host.device=device
    if(!this.atTitle&&cmd!=='guest'&&cmd!=='pause'&&cmd!=='mute')this.host.start()
  }
  private get atTitle(){return this.host.restored&&!this.host.started}
  private chooseTitle(){
    const selected=document.activeElement?.closest<HTMLButtonElement>('#hud .actions button')
    const cmd=selected?.dataset.cmd??(this.atTitle?'begin':'act')
    if(cmd==='act')this.host.start()
    this.host.run(cmd)
  }
  private titleDirection(v:number){
    const choices=Array.from(document.querySelectorAll<HTMLButtonElement>('#hud .actions button'))
    const index=choices.findIndex(button=>button===document.activeElement)
    const next=(Math.max(0,index)+Math.sign(v)+choices.length)%choices.length
    choices[next]?.focus({preventScroll:true})
  }
  reset(preservePedal=false){
    this.leaving=undefined
    const pedal=[...this.held.values()].includes('pedal')
    this.held.clear()
    this.touches.clear()
    this.analog={x:0,y:0}
    this.padLock=true
    this.menuVector=0
    if(!preservePedal&&pedal)this.game.action('lift')
  }
  boundary(){
    const g=this.game
    if(g.serial===this.serial)return
    this.leaving=undefined
    this.padNote=-1
    this.serial=g.serial
    if(g.busy||outside(g.s)||g.s.mode==='echo'||g.s.mode==='coda')this.reset()
    else if(g.s.mode==='scope')this.reset(true)
  }
  /** Down is also the alternate leave button before the sky turn. */
  private press(src:string,cmd:string) {
    const g=this.game
    if(this.held.has(src))return
    const otherPedal=[...this.held.values()].includes('pedal')
    this.held.set(src,cmd)
    if(cmd==='pedal'&&otherPedal)return
    if(direction.has(cmd)) {
      if(cmd==='down'&&!outside(g.s))this.host.run('back')
      else if(cmd==='up'&&!outside(g.s))this.host.run('act')
      else if((cmd==='turnLeft'||cmd==='turnRight'||((cmd==='left'||cmd==='right')&&this.host.device!=='touch')||
        (g.s.mode==='scope'&&(cmd==='walkLeft'||cmd==='walkRight'))) && (outside(g.s)||g.s.mode==='scope')){
        // WebKit can deliver key down/up inside the same clock sample.
        // Give every edge one control step even when no frame elapses.
        g.firstTurn((cmd==='left'||cmd==='turnLeft'||cmd==='walkLeft')?-1:1,src.startsWith('p')&&cmd.startsWith('turn'))
        this.host.flush()
      } else {
        g.stopAuto()
        if(!this.host.dialog.open&&g.s.mode==='piano'){
          if(g.s.retaking)this.host.run('take')
          else g.action('back')
        }
      }
      return
    }
    this.host.run(cmd)
  }
  private release(src:string){
    const cmd=this.held.get(src)
    this.held.delete(src)
    if(cmd==='pedal'&&![...this.held.values()].includes('pedal')&&!this.host.dialog.open)this.host.run('lift')
  }
  private keydown=(e:KeyboardEvent)=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||!gameEvent(e))return
    const h=this.host
    // Some desktop WebKit settings skip buttons in sequential navigation.
    // Keep the whole menu reachable while the native modal owns focus.
    if(h.dialog.open&&e.code==='Tab') {
      const controls=Array.from(h.dialog.querySelectorAll<HTMLElement>(fields))
      if(!controls.length)return
      const i=controls.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus()
      return
    }
    if(e.code==='Tab') {
      // Even where Tab skips native buttons, let visitors move from the
      // canvas through every control. At either end the browser takes over.
      const row=[h.renderer.canvas,...document.querySelectorAll<HTMLElement>('#hud button:enabled,#hud input:enabled')]
        .filter(el=>el.getClientRects().length!==0)
      const current=row.findIndex(el=>el===document.activeElement)
      if(current>=0){
        const step=e.shiftKey?-1:1
        let to=current+step
        while(row[to]?.getAttribute('aria-disabled')==='true')to+=step
        if(row[to]){
          e.preventDefault()
          row[to].focus({preventScroll:true})
        }
      }
      return
    }
    if(e.shiftKey||e.target instanceof HTMLInputElement&&e.target.id==='timeline'&&arrows[e.code])return
    const cmd=e.code==='KeyS'&&canFinish(h.game.s)&&!h.dialog.open?'finishPhrase':
      keyMap[e.code]??(/^Digit[1-8]$/.test(e.code)?'key/'+(Number(e.code.at(-1))-1):'')
    if(!cmd||cmd==='take'&&!atTape(h.game.s))return
    if(h.dialog.open) {
      if(document.activeElement?.ariaDisabled==='true'&&(cmd==='act'||cmd==='pedal')){
        e.preventDefault()
        return
      }
      if(e.repeat&&(cmd==='act'||cmd==='pedal')){e.preventDefault();return}
      if(arrows[e.code]){
        if((document.activeElement as HTMLInputElement)?.type==='range')return
        e.preventDefault()
        selectNeighbor(h.dialog,arrows[e.code])
      }else if(cmd==='take'){
        e.preventDefault()
        if(!e.repeat)h.run('take')
      }else if(cmd==='pause'||cmd==='cassette'||cmd==='back'){
        e.preventDefault()
        if(!e.repeat)h.run('dismiss')
      }else if(e.code==='KeyE'&&document.activeElement instanceof HTMLButtonElement){
        e.preventDefault()
        if(!e.repeat)document.activeElement.click()
      }else if(cmd==='home'&&h.dialog.querySelector('[data-cmd="go/station"]')){
        e.preventDefault()
        if(!e.repeat)h.run('home')
      }
      return
    }
    if((e.target as HTMLElement)?.closest('button,input,select,textarea,[contenteditable=true]') && ['Space','Enter','NumpadEnter'].includes(e.code))return
    e.preventDefault()
    if(e.repeat)return
    if(!h.started&&(e.code==='ArrowUp'||e.code==='ArrowDown'||document.activeElement?.closest('#hud .actions button'))){
      if(arrows[e.code]){this.titleDirection(arrows[e.code]);return}
      if(cmd==='act'){this.chooseTitle();return}
    }
    this.begin('keyboard',cmd)
    if(this.atTitle){
      if(arrows[e.code])this.titleDirection(arrows[e.code])
      else if(cmd==='act')this.chooseTitle()
      else if(cmd==='pause'||cmd==='mute')h.run(cmd)
      return
    }
    this.press('k'+e.code,cmd)
  }
  private keyup=(e:KeyboardEvent)=>{
    if(!this.held.has('k'+e.code))return
    this.host.sync(performance.now())
    this.release('k'+e.code)
  }
  private pointerdown=(e:PointerEvent)=>{
    const h=this.host
    if(e.button!==0||h.dialog.open||!gameEvent(e))return
    const el=e.target as HTMLElement
    if(el.id==='timeline')return
    const cmd=el.closest<HTMLButtonElement>('button')?.dataset.cmd
    const canvas=h.renderer.canvas
    if(!cmd&&el!==canvas)return
    e.preventDefault()
    const began=h.started
    this.begin(e.pointerType==='mouse'?'mouse':'touch',cmd)
    // Capturing on a stable element also survives the controls changing over.
    canvas.focus({preventScroll:true})
    try{canvas.setPointerCapture(e.pointerId)}catch{}
    // The visible star is also a keyboard button. Treat a real drag
    // starting on the star just like one starting anywhere in the sky.
    if(el.closest('button[aria-disabled="true"]'))return
    if(cmd&&cmd!=='turnForward'){this.press('p'+e.pointerId,cmd);return}
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)*640/rect.width
    const y=(e.clientY-rect.top)*360/rect.height
    if(!began){
      // Let a first touch on the recorder or keyboard mean the same as E.
      // A returning player chooses a walk explicitly.
      if(!h.restored && h.game.s.mode==='piano' && x>=138&&x<=268&&y>=120&&y<=230)h.game.action('act')
      h.flush()
      return
    }
    if(h.game.s.mode==='foot'){
      const spot=h.renderer.stagePoint(x,y)
      if(pedalHit(spot.x,spot.y))h.run('pedal')
      return
    }
    // Save the person or line beneath the fingertip while it is still
    // there, even when a hands-free walk continues under a held touch.
    const part=h.game.browsing&&h.game.s.angle>=.5?
      h.renderer.listeners.at(x,y,e.pointerType==='mouse'?10:cap(18*640/rect.width,15,32)):undefined
    this.touches.set(e.pointerId,{x,y,last:x,moved:false,at:performance.now(),star:cmd==='turnForward',part})
    if(h.game.s.mode==='piano'){
      this.touches.delete(e.pointerId)
      const p=h.renderer.stagePoint(x,y)
      if(atTape(h.game.s)&&!h.game.autoPattern&&p.x>=180&&p.x<=232&&p.y>=131&&p.y<=168&&
        h.game.s.t-h.game.s.tapeAt>.96)h.run('take')
      else if(p.y>195&&p.y<230&&p.x>=165&&p.x<219)h.run('key/'+cap(Math.floor((p.x-170)/4),0,7))
      else h.run('act')
      h.flush()
    }
  }
  private pointermove=(e:PointerEvent)=>{
    const p=this.touches.get(e.pointerId),h=this.host
    if(!p && !this.atTitle && e.pointerType==='mouse' && e.target===h.renderer.canvas){
      const r=h.renderer.canvas.getBoundingClientRect()
      const x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*360/r.height
      const s=h.game.s
      if(outside(s)){
        const part=!h.game.browsing||s.angle<.5?undefined:h.renderer.listeners.at(x,y,10)
        h.renderer.canvas.classList.toggle('on-part',part!==undefined)
      }else if(s.mode==='walk'||s.mode==='foot'){
        const a=h.renderer.stagePoint(x,y)
        const over=s.mode==='walk'?walkingHit(s,a.x,a.y,h.renderer.onSpiral(x,y,h.game.settings.reduced)):pedalHit(a.x,a.y)
        h.renderer.canvas.classList.toggle('over-object',!!over)
      }
    }
    if(!p||h.dialog.open)return
    const bounds=h.renderer.canvas.getBoundingClientRect()
    const x=(e.clientX-bounds.left)*640/bounds.width
    if(Math.abs(x-p.x)>3)p.moved=true
    if(p.moved&&(h.game.s.mode==='scope'||outside(h.game.s))){
      // The first turn starts at the end stop. A leftward pull (as if
      // rewinding) is just as deliberate as following the arc rightward.
      // Lock that direction only for this continuous initial contact.
      if(p.inward===undefined)p.inward=h.game.titleQuiet&&x<p.x?-1:1
      let accepted=x
      if(outside(h.game.s)&&!h.game.settings.reduced){
        // WebKit can alternate adjacent whole CSS pixels for a stationary
        // pointer. Leave just under one pixel of play in either direction.
        // Keep the excess so a slow deliberate drag never loses distance.
        const slack=.8*640/bounds.width
        if(Math.abs(x-p.last)<=slack)return
        accepted=x-Math.sign(x-p.last)*slack
      }
      const delta=(accepted-p.last)*p.inward/295
      if(h.game.settings.reduced){
        if(Math.abs(delta)<.12)return
        h.game.rotate(Math.sign(delta)*.2)
      }else h.game.rotate(delta)
      p.last=accepted
      h.flush()
    }else p.last=x
  }
  private pointerup=(e:PointerEvent)=>{
    const h=this.host,name='p'+e.pointerId,p=this.touches.get(e.pointerId)
    if(!p&&!this.held.has(name))return
    h.sync(performance.now())
    // With one mouse pointer, keep the damper raised while it goes over
    // to the keys. A second click lifts the foot. A cancelled press still
    // goes through the ordinary release path.
    if(e.type==='pointerup' && e.pointerType==='mouse' && this.held.get(name)==='pedal')this.held.delete(name)
    this.release(name)
    this.touches.delete(e.pointerId)
    if(!p||e.type==='pointercancel'||p.moved||h.dialog.open)return
    const g=h.game
    if(g.sequencing){h.run('pause');return}
    if(p.star&&g.titleQuiet){h.run('turnForward');return}
    const {x,y}=h.renderer.stagePoint(p.x,p.y)
    if(g.s.mode==='walk'){
      const near=walkingHit(g.s,x,y,h.renderer.onSpiral(p.x,p.y,g.settings.reduced))
      if(near==='cassette'){h.run('cassette');return}
      if(near?.id==='animal'){g.walkTo(near.x,undefined,near.face);return}
      if(near&&near.id===g.target)g.action('act')
      else if(near)g.walkTo(near.x,near.id)
      else g.walkTo(g.s.inside?cap(x,24,601):x)
    }else if(g.s.mode==='wide' && p.part!==undefined && !g.busy){
      g.listen(p.part==='gold'?(g.s.voice<4?(g.s.voice+1)%4:0):p.part)
    }else if(g.s.mode==='turn' && typeof p.part==='number')g.remember(p.part)
    else if(g.s.mode==='foot')return
    else if(g.s.mode!=='credits')g.action('act')
    h.flush()
  }
  get axes():Axes{
    const {s}=this.game
    if(this.host.dialog.open||this.game.sequencing)return still()
    const keys=new Set(this.held.values())
    const axis=(a:string,b:string)=>Number(keys.has(b))-Number(keys.has(a))
    const turn=axis('turnLeft','turnRight')
    const move=axis('left','right')
    const walking=axis('walkLeft','walkRight')
    const vertical=axis('down','up')
    const late=outside(s)
    const arrows=this.host.device==='touch'&&late
    const scope=s.mode==='scope'
    // The action button can sit her down during the very same poll.
    const padX=s.mode==='piano'?0:this.analog.x
    return {
      horizontal:cap(turn+(arrows?0:move)+(scope?walking:0)+padX,-1,1),
      travel:scope?0:cap(walking+(arrows?move:0),-1,1),
      vertical:late?cap(vertical-this.analog.y,-1,1):0,
    }
  }
  private releasePad(){
    this.leaving=undefined
    for(const k of [...this.held.keys()])if(k.startsWith('g'))this.release(k)
    this.padKeys=[]
    this.padNote=-1
    this.noteStick=0
    this.analog={x:0,y:0}
  }
  // An exit belongs to the interaction where B went down. Neither a
  // short tap nor carrying the button into a different room can leave it.
  private holdBack(){
    const h=this.host,action=backLabel(this.game.s)
    if(!this.padKeys[1]&&action&&!this.game.busy){
      this.leaving={action,since:performance.now()}
      h.surface.wake()
    }
    if(this.leaving?.action!==action)this.leaving=undefined
    if(this.backFill<1)return
    this.leaving=undefined
    h.start()
    h.run('back')
    this.reset(true)
  }
  poll(){
    if(!navigator.getGamepads)return
    let p:Gamepad|undefined
    try {p=Array.from(navigator.getGamepads()).find((p):p is Gamepad=>p!==null&&p.connected)}catch{return}
    if(!p){if(this.padIndex>=0){this.padIndex=-1;this.releasePad()}return}
    const h=this.host
    const down=buttons(p)
    if(!down[1])this.leaving=undefined
    const x=down[14]?-1:down[15]?1:mapStick(p.axes[0])
    const y=down[12]?-1:down[13]?1:mapStick(p.axes[1])
    if(p.index!==this.padIndex){this.releasePad();this.padLock=true;this.padIndex=p.index}
    // Keep a held stick from changing the selection on opening, on
    // reconnect, or as the last tap exposes the keys. Require a clear
    // return toward center before another step in the same direction.
    const horizontal=p.mapping==='standard'?(p.axes[2]??0):0
    const side=Math.abs(horizontal)>.58?Math.sign(horizontal):Math.abs(horizontal)<.29?0:this.noteStick
    const step=this.noteStick===side?0:side
    this.noteStick=side
    if(this.padLock){
      if(x===0&&y===0&&!down.some(Boolean))this.padLock=false
      this.padKeys=down;return
    }
    const press=(i:number)=>down[i]&&!this.padKeys[i]
    if(h.dialog.open) {
      if(x||y||down.some(Boolean))h.device='pad'
      if(press(1)||press(9)||press(2))h.run('dismiss')
      else if(press(0))(document.activeElement as HTMLElement)?.click()
      else {
        const v=y<-.45?-1:y>.45?1:x<-.45?-2:x>.45?2:0
        if(v&&v!==this.menuVector){
          const current=document.activeElement as HTMLInputElement
          if(Math.abs(v)===2 && current?.type==='range'){
            v>0?current.stepUp():current.stepDown()
            current.dispatchEvent(new Event('input',{bubbles:true}))
          }else selectNeighbor(h.dialog,v)
        }
        this.menuVector=v
      }
    } else if(this.atTitle||h.game.s.mode==='credits'||!h.started&&(x||y||press(0)||down[1])){
      if(x||y||down.some(Boolean))h.device='pad'
      const v=y<-.45?-1:y>.45?1:x<-.45?-2:x>.45?2:0
      if(press(9))h.run('pause')
      else if(press(0)){this.chooseTitle();this.reset(true)}
      else if(down[1]&&!h.started&&!this.atTitle)this.holdBack()
      else if(v&&v!==this.menuVector)this.titleDirection(v)
      this.menuVector=v
    } else {
      if(x||y||down.some(Boolean)){h.device='pad';if(!press(9))h.start()}
      const {s}=h.game
      // A direction held through the fifth knock stays on the piano.
      const seated=s.mode==='piano'
      const serial=h.game.serial
      this.analog={x:h.game.browsing?mapStick(p.axes[0]):x,y}
      if(h.game.browsing&&(press(14)||press(15)))h.run(press(14)?'earlier':'later')
      const playable=h.started&&seated&&!tapping(s)
      if(!playable)this.padNote=-1
      else {
        const change=Number(press(15))-Number(press(14))||Number(press(12))-Number(press(13))||step
        if(change||press(11)){
          h.device='pad'
          this.padNote=press(11)?-1:(this.padNote+1+change+9)%9-1
          h.surface.wake()
        }
      }
      for(const [key,cmd] of Object.entries(padCommands)){
        const i=Number(key)
        if(seated&&cmd==='auto'){
          if(press(i)&&canFinish(s))h.run('finishPhrase')
          continue
        }
        if(press(i))this.press('g'+i,i===0&&playable&&this.padNote>=0?'key/'+this.padNote:cmd)
        else if(!down[i]&&this.padKeys[i])this.release('g'+i)
      }
      if(down[1]&&!h.dialog.open&&h.game.serial===serial)this.holdBack()
    }
    this.padKeys=down
  }
}
