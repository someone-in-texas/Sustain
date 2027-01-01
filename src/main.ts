import './ui/style.css'
import './ui/recordings.css'
import './ui/timeline.css'
import './ui/title.css'
import { createAudio } from './audio'
import { Game } from './game/game'
import { fresh } from './game/state'
import type { Action, Destination } from './game/state'
import { Book, SAVE } from './game/storage'
import { threads } from './game/timeline'
import { checkDeparture } from './game/outings'
import { atTape, canFinish, canKeep } from './game/tape'
import { Renderer } from './view/render'
import { warmTime } from './view/time'
import { menu } from './ui/menu'
import type { Device, Page } from './ui/menu'
import { Surface } from './ui/surface'
import { describePicture } from './ui/descriptions'
import { gameEvent, Input } from './ui/input'
import { portraitMatte } from './ui/matte'
const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]

export class Application {
  readonly book=new Book()
  game:Game
  readonly renderer:Renderer
  readonly dialog=document.querySelector<HTMLDialogElement>('#menu')!
  readonly surface=new Surface()
  readonly input:Input
  device:Device=matchMedia('(pointer:coarse)').matches?'touch':'keyboard'
  started=false
  restored=false
  guest=false
  // Keep a moving station on the title without advancing a single
  // frame of the saved walk or showing its last picture to a new player.
  private title?:Game
  // When the first cassette is playing, put the latest one aside.
  // Only the current walk can replace the bookmark, even on pagehide.
  private latest?:Game
  private warmed=false
  private sound=createAudio()
  private now=0
  private menuPage?:Page
  private menuMusic=false
  private choiceUntil=0
  private restartAt=0
  private controllerRestart=false
  private menuFade?:Animation
  private lastSave=-1
  private lastTime=-1
  private idlePhase=0
  private lastPaint=0
  private blockedAt?:number
  constructor(){
    // Leave room for the floating Sites toolbar before the first paint.
    if(location.hostname.endsWith('.chatgpt.site'))document.body.classList.add('site')
    portraitMatte(document.querySelector('#game')!)
    const previous=this.book.readStory()
    this.restored=!!previous
    this.game=new Game(previous??fresh(newSeed()),this.book.settings(matchMedia('(prefers-reduced-motion:reduce)').matches))
    if(previous)this.title=new Game(fresh(previous.seed),this.game.settings)
    this.renderer=new Renderer(document.querySelector('#picture')!,true)
    // The title or a controller might be waiting for browser audio
    // permission. Retry within a real input event.
    const retry=(e:Event)=>{
      if(e.isTrusted && (this.started||this.title) && !this.dialog.open && !this.game.settings.mute && this.sound.blocked() && gameEvent(e)) {
        void this.sound.unlock()
      }
    }
    for(const kind of ['keydown','pointerdown','pointerup','click'])document.addEventListener(kind,retry,true)
    this.input=new Input(this)
    this.dialog.addEventListener('cancel',event=>{event.preventDefault();this.run('dismiss')})
    // A touch that opens the dialog can send a delayed click to a different
    // control under the finger. Accept only contacts begun in the open menu.
    let menuContact=false
    document.addEventListener('pointerdown',event=>{
      if(this.dialog.open)this.device=event.pointerType==='mouse'?'mouse':'touch'
      menuContact=this.dialog.open&&!this.choiceUntil&&!(event.target instanceof Element&&event.target.closest('[aria-disabled=true]'))
    },true)
    this.dialog.addEventListener('click',event=>{
      if(!menuContact && event.detail!==0){
        event.stopImmediatePropagation()
        event.preventDefault()
      }
    },true)
    this.dialog.addEventListener('click',event=>{
      if(event.target!==this.dialog)return
      const r=this.dialog.getBoundingClientRect()
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)this.run('dismiss')
    })
    this.dialog.addEventListener('input',event=>{
      const el=event.target as HTMLInputElement
      const key=el.dataset.setting
      if(!key||!(key in this.game.settings))return
      Object.assign(this.game.settings,{[key]:el.type==='checkbox'?el.checked:el.valueAsNumber})
      if(el.type==='range')el.parentElement!.querySelector('output')!.textContent=Math.round(el.valueAsNumber*100)+'%'
      if(!this.guest)this.book.preferences(this.game.settings)
      this.draw()
    })
    const hide=()=>{
      this.input.reset(true)
      if(this.started && !this.dialog.open && this.game.s.mode!=='credits')this.open('resume')
      if(this.menuMusic||this.title){
        this.menuMusic=false
        this.sound.pause()
      }
      if(this.started)this.save()
    }
    const checkTab=()=>{
      if(this.guest||document.hidden||this.menuPage==='elsewhere'||!this.book.changed())return
      // A tab waiting at Continue can simply show the latest frame.
      // If someone was playing, offer to keep their own walk as well.
      if(!this.started&&!this.dialog.open)this.follow(false)
      else this.open('elsewhere')
    }
    document.addEventListener('visibilitychange',()=>document.hidden?hide():checkTab())
    window.addEventListener('storage',event=>{if(event.key===SAVE)checkTab()})
    window.addEventListener('pageshow',checkTab)
    window.addEventListener('focus',checkTab)
    const returnToTitle=()=>this.titleAudio()
    window.addEventListener('focus',returnToTitle)
    document.addEventListener('visibilitychange',returnToTitle)
    window.addEventListener('pagehide',hide)
    window.addEventListener('blur',hide)
    window.addEventListener('resize',()=>{this.draw()})
    this.draw()
    document.getElementById('dawn')?.remove()
    returnToTitle()
    this.now=performance.now()
    requestAnimationFrame(this.loop)
  }
  private titleAudio(){
    if(!this.title||document.hidden||!document.hasFocus())return
    const s=this.title.sound
    this.sound.update({...s,title:true})
    if(!s.mute&&s.effects>0){
      this.sound.resume()
      void this.sound.unlock()
    }
  }
  start(){
    if(this.dialog.open)return
    if(!this.started){
      this.started=true
      this.now=performance.now()
      this.sound.update(this.game.sound)
      if(this.title)this.sound.resume()
      this.title=undefined
      void this.sound.unlock()
    }
  }
  private open(page:Page){
    const first=!this.dialog.open
    if(first) {
      this.input.reset(true)
      const soft=page!=='resume'&&page!=='elsewhere'
      this.menuMusic=!!this.title||soft&&this.started&&this.game.canPlayUnderMenu
      if(!this.menuMusic)this.sound.pause()
      if(this.started&&page!=='elsewhere'&&!this.save())page='elsewhere'
    }
    this.menuPage=page
    this.dialog.dataset.page=page
    const scene=this.title??this.game
    this.dialog.innerHTML=menu(page,scene,this.device,this.book.available,this.first,this.started,this.restored,this.latest?.s,this.guest)
    const choice=page==='bench'||page==='leave'
    this.choiceUntil=choice?performance.now()+1000:0
    if(choice)for(const button of this.dialog.querySelectorAll('button'))button.ariaDisabled='true'
    this.controllerRestart=page==='confirm'&&this.device==='pad'
    this.restartAt=page==='confirm'?performance.now()+3000:0
    if(page==='replace')this.input.reset(true)
    this.updateMenu(performance.now())
    if(page==='pause') {
      // A request for a still picture. Leave live announcements for the
      // player’s actions and the words at the foot of the screen.
      const picture=document.createElement('p')
      picture.id='paused-scene'
      picture.hidden=true
      picture.textContent=describePicture(scene.s,scene.resonance,!!scene.preview,scene.look)
      this.dialog.append(picture)
      this.dialog.setAttribute('aria-describedby',picture.id)
    } else this.dialog.removeAttribute('aria-describedby')
    this.menuFade?.cancel()
    this.dialog.inert=false
    this.dialog.classList.remove('fading')
    if(first)this.dialog.showModal()
    if(!scene.settings.reduced&&!scene.settings.contrast){
      const duration=choice?620:first&&(page==='pause'||page==='cassette')?900:280
      this.menuFade=this.dialog.animate({opacity:[first||choice?0:.55,1]},
        {duration,easing:'cubic-bezier(.2,.66,.3,1)'})
    }
    this.dialog.scrollTop=0
    this.dialog.querySelector<HTMLElement>('button:not(.close-settings),input')?.focus({preventScroll:true})
  }
  private updateMenu(now:number){
    if(this.choiceUntil&&now>=this.choiceUntil){
      this.choiceUntil=0
      for(const button of this.dialog.querySelectorAll('button'))button.removeAttribute('aria-disabled')
    }
    if(!this.restartAt)return
    // A player can pick up a controller after opening the warning with
    // a mouse. Keep the safe default and require two separate decisions.
    if(this.device==='pad')this.controllerRestart=true
    const left=Math.ceil((this.restartAt-now)/1000)
    if(this.controllerRestart){
      const button=this.dialog.querySelector<HTMLButtonElement>('[data-cmd=reset]')!
      const label=left>0?'Start a new walk · Wait '+left+'s':'Start a new walk'
      if(button.textContent!==label){
        button.textContent=label
        if(left>0)button.ariaDisabled='true'
        else button.removeAttribute('aria-disabled')
      }
    }
    if(left<=0)this.restartAt=0
  }
  private close() {
    const fade=this.dialog.open&&!this.game.settings.reduced&&!this.game.settings.contrast
    const opacity=fade?getComputedStyle(this.dialog).opacity:'0'
    this.menuFade?.cancel()
    this.dialog.close()
    // Hand focus and sound back immediately. Fade the same, now inert,
    // window on engines that drop a closed dialog from the top layer.
    if(fade){
      const dialog=this.dialog
      dialog.inert=true
      dialog.classList.add('fading')
      const finish=this.menuFade=dialog.animate({opacity:[opacity,'0']},{duration:260,easing:'ease-out'})
      finish.onfinish=()=>{
        if(this.menuFade===finish)dialog.classList.remove('fading')
      }
    }
    this.menuMusic=false
    this.menuPage=undefined
    this.choiceUntil=this.restartAt=0
    this.game.dismissChoice()
    this.input.reset(true)
    this.renderer.canvas.focus({preventScroll:true})
    this.now=performance.now()
    if(this.started)this.sound.resume()
    else this.titleAudio()
    this.flush()
    this.draw()
  }
  // All checkpoints, including a host suspension, use this same boundary.
  private get first(){return this.guest?null:this.book.readStory(true)}
  private capture(){
    return this.guest||!!this.latest||this.book.save(this.game.s)
  }
  private save(){
    this.lastSave=this.game.checkpoint
    this.lastTime=this.game.s.t
    return this.capture()
  }
  private follow(play:boolean){
    const walk=this.book.readStory()
    if(!walk){this.close();return}
    this.latest=undefined
    this.load(new Game(walk,this.book.settings(this.game.settings.reduced)),play)
  }
  private load(game:Game,play=true,restored=!play){
    this.sound.dispose()
    this.sound=createAudio()
    this.game=game
    this.restored=restored
    this.title=restored?new Game(fresh(game.s.seed),game.settings):undefined
    this.started=false
    this.idlePhase=0
    this.lastSave=-1
    this.input.reset(true)
    this.input.padNote=-1
    if(this.dialog.open)this.close()
    else this.draw()
    if(!play){this.titleAudio();return}
    this.start()
    this.flush()
    this.draw()
  }
  private refresh() {
    // Device construction can occupy the first touch for a few hundred
    // milliseconds. Only count time actually waiting for permission.
    const t=performance.now()/1000
    if(this.started&&!this.game.settings.mute&&!this.dialog.open&&this.sound.blocked())this.blockedAt??=t
    else this.blockedAt=undefined
    const delayed=this.title&&this.sound.blocked()&&!this.game.settings.mute?1:
      this.blockedAt===undefined?0:Math.max(0,t-this.blockedAt-.33)
    const scene=this.title??this.game
    scene.refreshHint(this.device)
    this.surface.paint(scene,this.device,this.started,this.restored,delayed,this.input.padNote,this.guest,this.input.backFill)
  }
  private draw(){
    this.renderer.draw(this.title??this.game)
    this.refresh()
  }
  run(cmd:string) {
    const g=this.game
    if(this.choiceUntil)return
    this.surface.wake()
    if(this.menuPage==='elsewhere'){
      if(cmd==='temporary'){this.book.stayHere();this.close()}
      else if(cmd==='follow'||cmd==='dismiss')this.follow(cmd==='follow')
      return
    }
    if(g.titleQuiet&&!this.dialog.open&&(cmd==='pedal'||cmd==='cassette'||cmd.startsWith('key/')))
      this.surface.tryKeys()
    if(cmd==='dismiss'||cmd==='closeSettings'){this.close();return}
    const s=g.s
    if(cmd==='guest'){
      if(this.started||this.dialog.open)return
      this.guest=true
      const visit=new Game(fresh(newSeed()),{...g.settings})
      visit.say('Guest walk · Progress won’t be saved.')
      this.load(visit)
      return
    }
    if(cmd==='title'&&this.guest){
      if(this.menuPage!=='endGuest'&&s.mode!=='credits'){this.open('endGuest');return}
      const saved=this.book.readStory()
      this.guest=false
      this.load(new Game(saved??fresh(newSeed()),this.book.settings(matchMedia('(prefers-reduced-motion:reduce)').matches)),false,!!saved)
      return
    }
    if(this.guest&&(cmd==='confirm'||cmd==='reset'||cmd==='replace'))return
    if(this.title&&!this.dialog.open&&!['begin','confirm','pause','mute','enableSound'].includes(cmd))return
    if(this.started&&g.sequencing&&!this.dialog.open&&!['pause','mute','enableSound'].includes(cmd))return
    if(!g.browsing&&(cmd==='traces'||cmd.startsWith('trace/')||cmd.startsWith('seek/')||
      cmd==='earlier'||cmd==='later'||cmd==='replayTurn'||cmd==='cassette'&&s.mode==='turn'))return
    if(s.mode==='credits'&&this.started&&(cmd==='act'||cmd==='again')){
      const first=this.first
      if(first?.mode==='credits'&&first.seed!==(this.latest??g).s.seed){
        this.open('replay')
        return
      }
    }
    if(cmd==='credits'&&this.latest&&this.menuPage==='pause'){
      const current=this.latest
      this.latest=undefined
      this.load(current)
      return
    }
    if(this.menuPage==='replay'&&s.mode==='credits'&&(cmd==='original'||cmd==='recent')){
      const first=cmd==='original'?this.first:null
      if(cmd==='original'&&first?.mode!=='credits'){this.close();return}
      const current=this.latest??g
      this.latest=first?current:undefined
      const visit=first?new Game(first,g.settings):current
      visit.action('again')
      this.load(visit)
      return
    }
    if(cmd==='leave'){
      if(this.menuPage!=='leave'||!checkDeparture(s))return
      cmd='next'
    }else if(cmd==='next'&&this.menuPage!=='bench'&&checkDeparture(s)){
      this.open('leave')
      return
    }else if(cmd==='linger'){
      if(this.menuPage!=='bench'&&this.menuPage!=='leave')return
      this.close()
      g.linger()
      this.flush()
      this.draw()
      return
    }
    if(cmd==='finishPhrase'&&!this.dialog.open){
      if(!this.started||!canFinish(s)||g.preview)return
      if(s.retaking)cmd='take'
      else {g.finishPhrase();this.flush();this.refresh();return}
    }
    if(cmd==='take'||s.retaking&&(
      ['back','home','auto','cassette','next'].includes(cmd)||
      s.retaking==='knock'&&canKeep(s)&&(cmd==='act'||cmd==='assist'||cmd.startsWith('key/'))
    )){
      if(!atTape(s)||!this.started)return
      if(this.menuPage==='take'){this.close();return}
      if(g.autoPattern)return
      if(g.preview){
        g.stopPreview()
        this.sound.update(g.sound)
      }
      this.open('take')
      return
    }
    if(this.menuPage==='take'&&atTape(s)){
      if(cmd==='retake/play'||cmd==='retake/knock')g.retake(cmd==='retake/play'?'play':'knock')
      else if(cmd==='hear/play'||cmd==='hear/knock')g.playTape(cmd==='hear/play'?'play':'knock')
      else if(cmd==='compare'&&s.retaking)g.playTape(s.retaking,true)
      else if(cmd==='keep')g.keepTake()
      else if(cmd==='discard')g.retake('')
      else if(cmd==='finishPhrase')g.finishPhrase()
      else return
      this.close()
      return
    }
    if(['cassette','pause','settings','controls','confirm','traces'].includes(cmd)){
      if(cmd==='cassette'&&(g.busy||g.titleQuiet))return
      if(cmd==='pause'&&this.dialog.open)this.close()
      else this.open(cmd as Page)
      return
    }
    if(cmd==='reset'||cmd==='replace'){
      if(this.menuPage!==(cmd==='reset'?'confirm':'replace'))return
      if(cmd==='reset'&&(this.controllerRestart||this.device==='pad')){
        if(performance.now()>=this.restartAt)this.open('replace')
        return
      }
      if(this.book.changed()){this.open('elsewhere');return}
      this.latest=undefined
      this.load(new Game(fresh(newSeed()),g.settings))
      return
    }
    if(this.dialog.open)this.close()
    if(cmd==='begin'){this.start();this.flush();this.draw();return}
    if(cmd==='enableSound'){
      // A tap can already have unlocked the device on pointerdown.
      if(this.sound.blocked())void this.sound.unlock()
    } else if(cmd==='hint')g.showHint(this.device)
    else if(cmd==='mute'){
      g.settings.mute=!g.settings.mute
      if(!this.guest)this.book.preferences(g.settings)
      if(this.started&&!g.settings.mute)void this.sound.unlock()
      if(this.title)this.titleAudio()
    } else if(cmd.startsWith('go/')) {
      g.visit(cmd.slice(3) as Destination)
    } else if(cmd.startsWith('key/')){
      g.key(Number(cmd.slice(4)))
    } else if(cmd==='earlier'||cmd==='later')g.seek(g.currentStop+(cmd==='earlier'?-1:1))
    else if(cmd==='replayTurn')g.replayTurn()
    else if(cmd.startsWith('seek/'))g.seek(Number(cmd.slice(5)))
    else if(cmd.startsWith('trace/')){
      const item=threads(g.s.history)[Number(cmd.slice(6))]
      if(item)g.seek(g.stops.findIndex(q=>q.mark===item.mark))
    } else if(cmd.startsWith('voice/')){
      g.listen(Number(cmd.slice(6)))
    } else if(cmd==='turnForward')g.action('act')
    else if(cmd==='pedal' && this.game.pedal && !this.game.settings.toggle) {
      // A paused pedal is latched until the player deliberately lifts it.
      g.action('lift')
    } else g.action(cmd as Action)
    this.flush()
    this.refresh()
  }
  flush() {
    this.input.boundary()
    if(this.started && !this.dialog.open){
      this.sound.update(this.game.sound)
      for(const cue of this.game.drain())this.sound.cue(cue)
      if(this.game.checkpoint!==this.lastSave||this.game.s.t-this.lastTime>=5){
        if(!this.save()){this.open('elsewhere');return}
      }
      if(this.game.shouldConfirm){
        this.draw()
        this.open('bench')
      }
    }
  }
  sync(now:number) {
    if(now<=this.now)return
    const seconds=(now-this.now)/1000
    this.now=now
    if(!this.started||this.dialog.open||document.hidden)return
    // A suspended device must not fast-forward while its tab wakes up.
    if(seconds>1.25) {
      this.open('resume')
      return
    }
    this.game.advance(seconds,this.input.axes)
    this.flush()
  }
  private loop=()=>{
    if(this.dialog.open)this.updateMenu(performance.now())
    this.input.poll()
    const now=performance.now()
    if(!this.dialog.open && !document.hidden){
      if(!this.started){
        this.idlePhase+=Math.min((now-this.now)/1000,.06)
        // Let the valley breathe before input without recording an invented wait.
        const scene=this.title??this.game
        scene.s.t=this.idlePhase
      }
      this.sync(now)
      if(now-this.lastPaint>1000/75) {
        this.draw()
        this.lastPaint=now
      }
      // A bookmark can resume beyond the evening that usually gives us
      // time to paint the sky. Start on the Continue screen in that case.
      if(!this.warmed && this.game.s.part>=3)this.warmed=warmTime(!this.started?7:this.restored?3:1.4)
    }else if(this.menuMusic&&!this.title&&!document.hidden){
      // Keep just the device clock going. The walk, saved time and
      // animations wait for Resume, even during a long read.
      this.sound.update({...this.game.sound,walking:false,underMenu:true})
    }
    if(this.title&&!document.hidden)this.sound.update({...this.title.sound,title:true})
    requestAnimationFrame(this.loop)
  }
}
new Application()
