import { atTape, canFinish, notesLeft, tapping as takingKnocks } from '../game/tape'
import { tapeLabel } from './recordings'
import { btn, icon, keytag } from './menu'
import { notation } from './illustrations'
import { Evening } from './evening'
import type { Device } from './menu'
import type { Game } from '../game/game'
import { canShorten, ease, outside, completed, inFocus, starTravel, witnessedStone } from '../game/state'
import { backLabel, intent, nextLabel, pitches, voiceName } from '../game/story'

const button=(id:string,label:string,svg:Parameters<typeof icon>[0],extra='',classes='',pressed?:boolean)=>
  btn(id,icon(svg)+extra,'symbol '+classes,'aria-label="'+label+'" title="'+label+'"'+(pressed===undefined?'':' aria-pressed="'+pressed+'"'))
const printed=(k:string,value:string)=>keytag(k)+'<span>'+value+'</span>'
const locations={
  station:'Station platform',motel:'Mountain motel',lake:'Dock by the lake',
  ridge:'Observatory ridge',observatory:'Observatory',trail:'Footpath',
}

export class Surface {
  private signature=''
  private lastNotice=''
  private lastCaption=''
  private lastLabel=''
  private lastLocation=''
  private lastIdentity=''
  private lastPhase=''
  private surface:HTMLElement
  private speech:HTMLElement
  private cues:HTMLElement
  private readout:HTMLElement
  private sounds:HTMLElement
  private title:HTMLElement
  private picture:HTMLElement
  private lastInput=0
  private walkAction=''
  private turnUntil=0
  private turnVisible=false
  private turnKey:HTMLElement
  private idle=false
  private tipEnd=0
  private lastLimit=2
  private rim=false
  private starX=-1
  private evening=new Evening()
  private lastTape=''
  private slider:HTMLInputElement|null=null
  private stop=-1
  private moveSlider(g:Game){
    this.stop=g.currentStop
    this.slider!.value=String(this.stop)
    this.nameStop(g)
  }
  private nameStop(g:Game){
    const el=this.slider!,n=el.valueAsNumber
    const name=g.stops[n].title
    el.setAttribute('aria-valuetext',name)
    el.style.setProperty('--played',(n/(g.stops.length-1)*100)+'%')
    el.previousElementSibling!.querySelector('span')!.textContent=name
    const row=el.closest('.scrub')!
    row.querySelector('[data-cmd=earlier]')!.setAttribute('aria-disabled',String(n===0))
    row.querySelector('[data-cmd=later]')!.setAttribute('aria-disabled',String(n===g.stops.length-1))
  }
  private watching=false
  private revealUntil=0
  private game?:Game
  private fades=new Map<HTMLElement,{at:number;from:number;to:number;duration:number}>()
  private line(node:HTMLElement,text:string,sign=''){
    // Keep an outgoing line until the last frame. Never delay the live
    // announcement or blink between two fast piano captions.
    const visible=node.hasChildNodes()
    let from=visible?Number(node.style.opacity||1):0
    if(text){
      node.textContent=text
      if(sign)node.insertAdjacentHTML('afterbegin',sign)
      if(node===this.speech)from=Math.min(from,.72)
    }
    const duration=!text ? .225 : node===this.speech ? .30 : .17
    this.fades.set(node,{at:this.game!.s.t,from,to:text?1:0,duration})
  }
  private fadeLines(t:number,instant:boolean){
    for(const [node,f] of this.fades){
      const u=instant||f.from===f.to?1:ease((t-f.at)/f.duration)
      if(u===1){
        this.fades.delete(node)
        if(!f.to){
          node.replaceChildren()
          if(node===this.cues)this.sounds.textContent=''
        }
        node.style.removeProperty('opacity')
      }else node.style.opacity=String(f.from+(f.to-f.from)*u)
    }
  }
  wake(){
    this.lastInput=this.game?.s.t??0
    if(this.revealUntil){
      document.body.classList.remove('returning')
      this.revealUntil=0
    }
  }
  tryKeys(){
    if(this.game?.titleQuiet)this.turnUntil=this.game.s.t+4
  }
  constructor(){
    this.title=document.querySelector('#wordmark')!
    this.picture=document.querySelector('#picture')!
    this.surface=document.querySelector('#surface')!
    this.readout=document.querySelector('#readout')!
    this.sounds=document.querySelector('#sounds')!
    this.surface.innerHTML='<div id="hud"></div><div id="words" aria-hidden="true"><div id="speech"></div><div id="captions"></div></div>'+
      '<div id="turn-key" aria-hidden="true">'+printed('→','Turn')+'</div>'
    this.turnKey=document.querySelector('#turn-key')!
    this.speech=document.querySelector('#speech')!
    this.cues=document.querySelector('#captions')!
    const wake=()=>this.wake()
    for(const kind of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(kind,wake,{passive:true})
  }
  paint(g:Game,device:Device,started:boolean,restored:boolean,soundDelay=0,padNote=-1,guest=false,backFill=0) {
    const {s,settings:st}=g
    if(g!==this.game){
      // Remove the title immediately when switching to a saved picture.
      this.title.hidden=started
      this.signature=''
      this.fades.clear()
      for(const line of [this.speech,this.cues]){
        line.style.removeProperty('opacity')
        line.replaceChildren()
      }
      this.lastCaption=this.lastNotice=this.sounds.textContent=''
      this.game=g
      this.lastInput=s.t
      this.turnUntil=0
      this.walkAction=''
      this.tipEnd=restored?-1:0
    }
    const key=device==='keyboard'||device==='mouse'
    const pad=device==='pad'
    const touch=!key&&!pad || st.touch
    const late=outside(s)
    const stage=s.mode
    const opening=!started
    const welcome=opening&&restored
    const watching=started&&g.sequencing
    const hidden=watching||started&&g.guiding
    const silent=started&&(stage==='exit'||stage==='chord'||g.titleQuiet||hidden)
    const atKeys=stage==='piano'
    const tapping=atKeys&&s.tape&&takingKnocks(s)
    const close=atKeys||stage==='scope'||stage==='duet'||late
    const final=stage==='foot'||stage==='chord'
    const earliest=stage==='turn'&&!s.movedStar
    const invitation='A star moves over the ridge. '+(pad?'Move the stick right.':touch||device==='mouse'?'Use Turn the sky or drag sideways.':'Turn the sky with the right arrow.')
    const arriving=!!g.arrivedFrom&&stage==='walk'&&s.chapterT<(st.reduced?.16:1.5)
    const manual=pad&&padNote>=0&&atKeys&&!tapping
    const act=hidden||arriving?'':manual?'Play '+pitches[padNote]:intent(s)
    // The player may not have touched a control for miles. Let an
    // approaching door be as legible as it was at the start of the walk.
    const walkAction=stage==='walk'?act:''
    if(walkAction&&walkAction!==this.walkAction)this.lastInput=s.t
    this.walkAction=walkAction
    const recorder=started&&atTape(s)&&!g.autoPattern
    const finish=recorder&&canFinish(s)&&!g.preview
    const instructions=stage==='scope'?(inFocus(s)?'In focus':'Focus for me'):tapping&&g.contacts.length<g.patternSize?'Tap for me':''
    if(this.tipEnd===0&&stage==='walk')this.tipEnd=s.t+8
    const intro=this.tipEnd>s.t&&stage==='walk'
    const blocked=soundDelay>0
    const listening=stage==='scope' && inFocus(s) && s.t-s.wheelAt>3 ||
      stage==='duet' && (s.age!==2 || s.history.exchange!=='none') && s.t-Math.max(s.thrown,s.returned,s.offered)>3.8
    // Listening to her play shouldn't count as time idle on the keyboard
    // she hands back afterwards.
    if(this.watching&&!watching){
      if(g.browsing&&!st.reduced&&!st.contrast){
        this.revealUntil=s.t+1.55
        document.body.classList.add('returning')
      }
      this.lastInput=s.t
    }
    if(this.revealUntil&&s.t>=this.revealUntil){
      document.body.classList.remove('returning')
      this.revealUntil=0
    }
    if(stage==='coda')this.lastInput=s.t
    this.watching=watching
    const idle=!st.contrast&&started&&!intro&&(stage==='walk'||stage==='piano'&&!tapping||late||listening)&&s.t-this.lastInput>6.5
    if(idle!==this.idle){
      this.idle=idle
      document.body.classList.toggle('resting',idle)
    }
    const describe=st.captions||st.mute||blocked
    const describing=describe&&s.caption.until>s.t
    let words=s.notice.at<=s.t&&s.notice.until>s.t?s.notice.text:''
    if(!words&&recorder&&g.justFilled)words=s.history.keys.length+' notes on tape. You can keep playing.'
    if(!words&&!describing&&recorder&&!tapping&&!g.preview&&notesLeft(s)&&s.t-g.played>1.5)
      words=notesLeft(s)+(s.retaking?' to keep this take.':' before the train.')
    if(final)words=(stage==='foot'?s.modeT>.92:s.t<s.questionUntil)?'“Will you do the foot part?”':''
    // In the sky, the speaker itself offers recovery. A line of text
    // across the gold trail would hide the visual equivalent of a voice.
    if(started&&blocked&&soundDelay<6.4&&!words&&!late&&!silent&&!final&&stage!=='credits'){
      words=device==='touch'?'Tap the speaker for sound.':
        device==='mouse'?'Click the speaker for sound.':
        device==='keyboard'?'Press a key for sound.':'Tap the speaker or press a key for sound.'
    }
    this.evening.paint(this.surface,started&&stage==='coda'&&(describe||st.music===0),s.modeT)
    const call=!watching&&stage==='wide' && s.inspect<2.2
    const caption=describing?s.caption.text:call?voiceName(s,s.voice):''
    const sign=call && (!describing||Math.abs(s.t-s.inspect-s.caption.at)<.001)
      ? notation(s.voice,witnessedStone(s)==='offer'):''
    const phase=[stage,device,st.mute,blocked,st.contrast,st.reduced,touch,st.toggle,s.inside,s.part,s.age,late,atKeys,close,final,silent,earliest,hidden,act,instructions,opening,intro,arriving,
      g.contacts.length,tapping?g.tapsShown:-1,g.patternSize,s.retaking,finish,padNote,g.auto,g.autoPattern,s.focused,s.opened,s.reached,s.voice,s.selected,completed(s),restored,started,canShorten(s),
      stage==='echo'&&(describe||st.effects===0)?s.echoCount:-1].join('|')
    if(this.signature!==phase) {
      this.signature=phase
      const body=document.body
      body.classList.toggle('touch',touch)
      body.classList.toggle('pad',pad)
      body.classList.toggle('high',st.contrast)
      body.classList.toggle('calm',st.reduced)
      body.classList.toggle('opening',opening)
      body.classList.toggle('welcome',welcome)
      body.classList.toggle('late',late)
      body.classList.toggle('together',stage==='duet'&&s.age===2)
      body.classList.toggle('following',hidden)
      body.classList.toggle('browsing',g.browsing&&started)
      body.classList.toggle('objects',stage==='walk'||stage==='foot')
      body.classList.toggle('arriving',arriving)
      body.classList.toggle('quiet',silent)
      body.classList.toggle('asking',final)
      body.classList.toggle('piano',atKeys && !opening && (s.tape||s.age!==0))
      body.classList.toggle('listening',stage==='echo'||stage==='coda')
      body.classList.toggle('credits',stage==='credits')
      this.title.classList.toggle('gone',!opening)
      const icons=button('cassette',s.retaking?'Cassette · check take':late?'Cassette · listen again':'Cassette · places and choices','cassette',keytag(pad?'X':key?'C':'')+(intro?'<span class="tip">Places<span> &amp; choices</span></span>':''),'cass')+
        (s.mode==='walk'||late?button('auto',g.auto?'Stop walking':'Walk hands-free','walk',keytag(pad?'Y':key?'W':'')+(g.auto||intro?'<span class="tip">'+(g.auto?'Stop':'Hands-free')+'</span>':''),g.auto?'walker engaged':'walker',!!g.auto):'')
      const sound=blocked?button('enableSound','Enable sound','mute','',late?'engaged':''):button('mute',st.mute?'Turn sound on':'Mute',st.mute?'mute':'sound')
      const roll=recorder?btn('take',keytag(key?'T':'')+'<span><strong>My tape</strong><small></small></span>','my-tape'):''
      const stop=finish?btn('finishPhrase',printed(pad?'Y':key?'S':'','Stop recording'),'stop-take'):''
      const leftTop=opening||silent||final||stage==='credits'||late&&!g.browsing?'':icons+roll+stop
      const find=g.browsing&&started?button('traces','Find a moment','list'):''
      const rightTop=find+(silent||final?'':sound)+(stage==='credits'||opening||final||stage==='exit'?'':button('hint','Hint','help'))+button('pause','Pause and settings','pause')
      const top='<div class="top"><div>'+leftTop+'</div><div>'+rightTop+'</div></div>'
      const E=pad?'A':key?'E':''
      const Q=pad?'Hold B':key?'Q':''
      // Keep the footprint constant. A quick tap and a held thumb have
      // very different results, particularly beside the eight keys.
      const click=device==='mouse'&&!final
      const explain=touch && !final && (stage==='scope'||stage==='duet'||atKeys&&!tapping&&(s.tape||s.age>0))
      const gesture=click?'<small class="mouse-pedal">Click to hold</small> ':explain?'<small>'+(st.toggle?'Tap':'Hold')+'</small> ':''
      const pedalButton=btn('pedal',icon('sustain')+printed(pad?'LB':key&&!click?'Space':'',gesture+'Sustain'),'pedal','aria-pressed="false"')
      const go=btn('act',printed(E,act),'gold')
      const flip=(id:string,svg:'left'|'right',label:string)=>button(id,label,svg,'','dir')
      const walkPanel=touch?'<div class="dirs">'+flip('left','left','Walk left')+flip('right','right','Walk right')+'</div>':
        '<span class="walkkey">'+printed(pad?'Stick':'← →','Walk')+'</span>'
      let main='', directions='', extra=''
      if(opening) {
        const choose=touch&&!pad?'':E
        if(!welcome)directions=pad?btn('back',printed('Hold B','Stand up'),'back-btn'):touch?'':walkPanel
        main=(welcome?btn('begin',printed(choose,'Continue'))+btn('confirm',printed(choose,'New playthrough')):go)+
          btn('guest',printed(choose,'Play as guest'),'','aria-description="Start a fresh walk without saving progress."')
      } else if(stage==='credits'){
        main='<div class="credit-text"><img src="./title.svg" alt="Sustain"><p>Made with GPT-6.3 Astra</p><p>Acoustic instruments from Versilian Studios<br>Additional music and sound by ElevenLabs</p><div>'+btn('again','Visit again','gold')+(guest?btn('title','Back to title'):btn('confirm','Start over'))+'</div></div>'
      } else if(final)main=stage==='foot'?pedalButton:''
      else if(silent){
        if(earliest)extra=btn('turnForward',icon('compass'),'star-gesture','aria-label="Turn the sky"')
      }else if(stage==='echo'||stage==='coda'){
        if(stage==='echo'&&(describe||st.effects===0))directions=this.knocks(s.echoCount,s.tapCount)
        if(canShorten(s))extra=btn('next',nextLabel(s))
      }else if(late){
        const turns=stage==='turn'
          ? button('turnLeft','Turn back','ccw','','dir')+button('turnRight','Turn farther','cw','','dir')
          : button('turnLeft','Zoom in','narrow','','dir')+button('turnRight','Zoom out','widen','','dir')
        const motion=stage==='turn'?device==='mouse'?printed('↔','Drag to turn'):printed('← →','Turn'):
          device==='mouse'?printed('→','Drag right to zoom out'):printed('→','Zoom out')
        directions=touch?'<div class="late-dirs"><div class="dirs">'+turns+'</div>'+(g.browsing?walkPanel:'')+'</div>':
          '<span class="walkkey">'+motion+(g.browsing?printed(pad?'↑ ↓':'A D','Walk'):'')+'</span>'
        main=go+(g.browsing?pedalButton:'')
        if(g.browsing){
          const back=backLabel(s)?btn('back',printed(Q,backLabel(s)),'secondary'):''
          const label=pad?'D-pad ← →':device==='keyboard'?'[ ]':''
          extra=back+'<div class="scrub">'+button('earlier','Previous moment','left')+
            '<div><div class="moment">'+keytag(label)+'<span></span></div>'+
            '<input type="range" id="timeline" min="0" max="'+(g.stops.length-1)+'" step="1" title="Slide to an age, moment or view" aria-label="Ages, moments and views"></div>'+
            button('later','Next moment or view','right')+'</div>'+btn('next',nextLabel(s),'advance')
        }
      }else{
        if(stage==='scope')directions=touch?'<div class="dirs">'+button('turnLeft','Turn left','ccw','','dir')+button('turnRight','Turn right','cw','','dir')+'</div>':
          '<span class="walkkey">'+(device==='mouse'?printed('↔','Drag to turn'):printed(pad?'Stick':'← →','Turn'))+'</span>'
        else if(backLabel(s)&&(act!==backLabel(s)||pad))directions=btn('back',printed(Q,backLabel(s)),'back-btn')
        if(!close)directions=walkPanel+directions
        if(instructions){
          const hotkey=device==='keyboard'?'F':''
          // Keep the width of the assist so Step back never slides under a thumb.
          extra=stage==='scope'&&inFocus(s)
            ? '<button type="button" class="lens-reading" disabled aria-label="'+instructions+'">'+printed(hotkey,'Focus for me')+'</button>'
            : btn('assist',printed(hotkey,instructions),'assist')
        }
        if(stage==='piano'&&!tapping&&(s.age!==0||s.tape)){
          extra=this.keys(key,pad,padNote)
          if(pad)directions+='<span class="walkkey note-choice">'+printed('D-pad','← → Notes')+'</span>'
        }
        if(tapping)extra=this.knocks(g.tapsShown,g.patternSize)+extra
        if(stage==='scope')extra=btn('back',printed(Q,backLabel(s)),'step-back')+extra
        main=(act&&!(pad&&s.onBench)?go:'')+pedalButton
      }
      const hud=this.surface.querySelector('#hud')!
      const focus=(document.activeElement as HTMLElement)?.dataset.cmd
      const sliding=document.activeElement?.id==='timeline'
      hud.innerHTML=hidden?'':top+'<div class="strip"><div class="start">'+directions+'</div><div class="extras">'+extra+'</div><div class="actions">'+main+'</div></div>'
      this.slider=hud.querySelector<HTMLInputElement>('#timeline')
      if(this.slider){
        this.slider.oninput=()=>this.nameStop(g)
        this.slider.onpointercancel=()=>this.moveSlider(g)
        this.moveSlider(g)
        if(sliding)this.slider.focus({preventScroll:true})
      }
      if(focus&&document.activeElement===document.body){
        const el=hud.querySelector<HTMLButtonElement>('button[data-cmd="'+focus+'"]')
        ;(el||this.picture).focus({preventScroll:true})
      }
      this.lastPhase=''
      this.lastTape=''
      this.lastLocation=''
      this.lastLimit=2
    }
    if(backFill)this.surface.style.setProperty('--back-fill',String(backFill))
    else if(this.surface.style.getPropertyValue('--back-fill'))this.surface.style.removeProperty('--back-fill')
    if(recorder){
      const label=tapeLabel(g)
      if(this.lastTape!==label.a11y){
        this.lastTape=label.a11y
        const el=this.surface.querySelector<HTMLButtonElement>('.my-tape')!
        el.setAttribute('aria-label',label.a11y)
        el.title=label.a11y
        el.dataset.mode=label.mode
        el.querySelector('strong')!.textContent=label.title
        el.querySelector('small')!.textContent=label.count
      }
    }
    if(this.slider&&this.stop!==g.currentStop)this.moveSlider(g)
    if(late&&!silent&&started){
      const amount=stage==='turn'?s.angle:s.scale
      const limit=amount<.00001?-1:amount>.99999?1:0
      if(this.lastLimit!==limit){
        this.lastLimit=limit
        for(const button of this.surface.querySelectorAll<HTMLButtonElement>('.late-dirs .dirs:first-child button')){
          const off=limit===(button.dataset.cmd==='turnLeft'?-1:1)
          if(off)button.setAttribute('aria-disabled','true')
          else button.removeAttribute('aria-disabled')
        }
        if(!touch){
          const note=this.surface.querySelector('.walkkey span')
          const key=this.surface.querySelector('.walkkey kbd')
          if(note&&stage==='wide')note.textContent=device==='mouse'?limit>0?'Drag left to zoom in':limit<0?'Drag right to zoom out':'Drag to zoom':
            limit>0?'Zoom in':limit<0?'Zoom out':'Zoom'
          if(note&&stage==='turn'&&device==='mouse')note.textContent=limit>0?'Drag left to turn':limit<0?'Drag right to turn':'Drag to turn'
          if(key)key.textContent=pad?'Stick':limit>0?'←':limit<0?'→':'← →'
        }
      }
    }
    // Crossing a boundary can change the picture with no change in
    // the available actions. Leave any held button under the finger.
    const place=g.place
    if(this.lastLocation!==place){
      this.lastLocation=place
      const scene=late?'Sky':s.inside==='motel'?'Motel room':locations[place]
      const lab=welcome?'Sustain. Continue your walk, choose New playthrough or play as guest without saving.':
        opening?'Mountain station, summer 1997. '+(pad?'Press A to start the tape or hold B to stand up.':touch?'Start the tape, or tap the platform and choose Stand up.':'Press E to start the tape or use the arrows to walk.')+' Play as guest to start without saving.':
        watching?'Your memories are playing. Tap the picture or press Escape to pause.':stage==='exit'?'Evening at the station.':earliest?invitation:
        stage==='chord'?'The brass pedal is down.':stage==='coda'?'Her hands settle on the low keys.':
        stage==='echo'?'The woman at the piano raises her hand to knock.':scene+'.'+(act?' '+act:'')
      if(lab&&lab!==this.lastLabel){
        this.picture.setAttribute('aria-label',lab)
        this.lastLabel=lab
      }
    }
    // Only answer a deliberate attempt to play. Waiting by itself can
    // never bring up a key, a word or a time limit.
    if(!earliest||words)this.turnUntil=0
    const playing=this.turnUntil>s.t
    if(this.turnVisible!==playing){
      this.turnVisible=playing
      this.turnKey.classList.toggle('show',playing)
    }
    const rim=earliest&&s.modeT>7.9&&started
    if(rim!==this.rim){
      this.rim=rim
      document.body.classList.toggle('rim',rim)
    }
    if(earliest){
      const shift=Math.round(35*starTravel(s.modeT,st.reduced))
      if(shift!==this.starX){
        this.starX=shift
        this.surface.style.setProperty('--star-x',(499+shift)/6.4+'%')
        const y=72-Math.round(.56*shift-.0093*shift*shift)
        this.surface.style.setProperty('--star-y',y/3.6+'%')
        this.surface.style.setProperty('--star-rise',y/6.4+'vw')
      }
    }
    if(words!==this.lastNotice){
      this.lastNotice=words
      this.line(this.speech,words)
    }
    if(caption+sign!==this.lastCaption){
      this.lastCaption=caption+sign
      this.line(this.cues,caption,sign)
      if(caption)this.sounds.textContent=caption
    }
    // The walk's clock is stopped in Settings. Retire invalidated hints
    // there, before the player sees the new controls.
    if(this.fades.size)this.fadeLines(s.t,st.reduced||st.contrast||stage==='credits'||!!document.querySelector('dialog[open]'))
    // A pending audio permission can share these seconds with the
    // knocks. A player in silence still gets the changing count.
    const prompt=words||this.speech.textContent||(!started||final?'':earliest?invitation:silent?'':act)
    const count=tapping?g.tapsShown:stage==='echo'?s.echoCount:-1
    const announcement=started&&count>=0?prompt+(words?' ':prompt?'. ':'')+count+' of '+g.patternSize+' knocks.':prompt
    if(announcement!==this.lastIdentity) {
      this.lastIdentity=announcement
      this.readout.textContent=announcement
    }
    const lit=s.t-g.played<.36?g.pressed:-1
    const pressed=g.pedal || (stage==='foot'&&s.earlyPedal)
    let amber=0
    if(atKeys&&!tapping){
      const ringing=g.ringing
      for(let i=0;i<ringing.length;i++)
        amber|=Math.round(6*ringing[i])<<(i*3)
    }
    const active=lit+'/'+pressed+'/'+amber
    if(this.lastPhase!==active) {
      this.lastPhase=active
      for(const el of this.surface.querySelectorAll<HTMLElement>('.notes button')){
        const i=Number(el.dataset.cmd!.slice(4))
        const level=(amber>>>(i*3))&7
        el.classList.toggle('lit',i===lit)
        if(level){
          el.dataset.ring=String(level)
          el.style.setProperty('--heat',String(level/6))
        }else if(el.hasAttribute('data-ring')){
          delete el.dataset.ring
          el.style.removeProperty('--heat')
        }
      }
      this.surface.querySelector('.pedal')?.setAttribute('aria-pressed',String(pressed))
      const switchLabel=this.surface.querySelector('.mouse-pedal')
      if(switchLabel)switchLabel.textContent=pressed?'Click to lift':'Click to hold'
    }
  }
  private knocks(count:number,total:number) {
    return '<span class="dots" role="img" aria-label="'+count+' of '+total+' knocks">'+Array.from({length:total},(_,i)=>'<i class="'+(i<count?'filled':'')+'"></i>').join('')+'</span>'
  }
  private keys(labels:boolean,pad:boolean,selection:number){
    const keys=pitches.map((v,i)=>{
      const name=(i>=6?'High ':'')+v.replace('♯',' sharp')
      const selected=pad&&selection===i
      return btn('key/'+i,labels?String(i+1):pad?v:'',selected?'aimed':'','aria-label="'+name+'" data-pitch="'+v+'"'+(selected?' aria-current="true"':''))
    })
    return '<div class="notes'+(pad?' controller':'')+'" role="group" aria-label="Play keys">'+keys.join('')+'</div>'
  }
}
