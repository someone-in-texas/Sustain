import { miniature, notation } from './illustrations'
import type { Destination, State } from '../game/state'
import type { Game } from '../game/game'
import type { Settings } from '../game/settings'
import { canShorten, completed, currentTarget, inFocus, outside, voiceIds, witnessedStone } from '../game/state'
import { type Device, backLabel, nextLabel, intent, voiceName } from '../game/story'
import { threads } from '../game/timeline'
import { atTape, canFinish, notesLeft, tapping } from '../game/tape'
import { sleeve, takePanel } from './recordings'
import { outing } from '../game/outings'
export type Page = 'cassette' | 'pause' | 'settings' | 'confirm' | 'replace' | 'endGuest' | 'controls' | 'bench' | 'traces' | 'resume' | 'take' | 'leave' | 'replay' | 'elsewhere'
export type { Device }
const glyph = {
  list:'<path d="M8 5h13M8 12h13M8 19h13"/><path stroke-width="3" d="M3 5h.1M3 12h.1M3 19h.1"/>',
  cassette:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 19l2-4h10l2 4M9 10h6"/><circle cx="8" cy="10" r="2"/><circle cx="16" cy="10" r="2"/>',
  pause:'<path stroke-width="3" d="M8 5v14m8-14v14"/>',
  help:'<path d="M7.5 8a4.5 4.5 0 1 1 7.1 3.6C13 12.7 12 13.6 12 15"/><path stroke-width="3" d="M12 19h.01"/>',
  walk:'<path d="m4 21 5-6 2-7 3-1 3 5 4 1M7 12l1-4 4-1m-2 7 5 2 1 5"/><circle cx="15" cy="3.5" r="1.6"/>',
  back:'<path d="M11 6 5 12l6 6M6 12h12c3 0 3 6 0 6"/>',
  left:'<path d="M14 5 7 12l7 7"/>',right:'<path d="m10 5 7 7-7 7"/>',
  ccw:'<path d="M4 4v6h6M4 10a8.2 8.2 0 1 1 2 8"/>',
  cw:'<path d="M20 4v6h-6m6 0a8.2 8.2 0 1 0-2 8"/>',
  widen:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M7 10h6"/>',
  narrow:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
  sustain:'<path d="M3 16h6L6 7h4l4 9h6v3H3zM15 6c3 1 4 3 4 5m-4-8c4 1 7 4 7 8"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  compass:'<path d="m3 12 6-2 3-7 3 7 6 2-6 2-3 7-3-7z"/>',
}
export const icon=(n:keyof typeof glyph)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+glyph[n]+'</svg>'
export const btn=(id:string,label:string,cls='',extra='')=>'<button type="button" data-cmd="'+id+'" class="'+cls+'" '+extra+'>'+label+'</button>'
export const keytag=(key:string)=>key?'<kbd aria-hidden="true">'+key+'</kbd>':''
export function controlGuide(device:Device,g:Game) {
  const {s,settings}=g, mode=s.mode, late=outside(s)
  const pad=device==='pad', touch=device==='touch', mouse=device==='mouse'
  const pointer=touch||mouse
  const play=mode==='piano' && !tapping(s)
  const tap=mouse?'Click':'Tap'
  const rows:string[]=[]
  const add=(key:string,action:string)=>rows.push('<div><dt>'+key+'</dt><dd>'+action+'</dd></div>')
  const pedal=pointer?(mouse||settings.toggle?tap:'Hold')+' Sustain':pad?'Shoulder':'Space'
  const symbol=(name:keyof typeof glyph,label:string)=>icon(name)+'<span>'+label+'</span>'
  if(mode==='foot')add(pointer?'Sustain':pedal,'Press the pedal')
  if(!g.busy&&mode!=='echo'&&mode!=='coda'){
    if(mode==='scope'||late){
      add(pointer?'Drag sideways':pad?'Stick left or right':'← →',
        mode==='scope'?'Turn the wheel':mode==='turn'?'Turn the sky':'Zoom in or out')
    }
    if(g.browsing)add(pointer?'Time slider':pad?'D-pad ← →':'[ and ]','Revisit moments')
    if(!late||g.browsing){
      if(mode==='walk'||late){
        const walk=late?(pad?'Stick up or down':touch?'‹ ›':'A D or ↑ ↓')
          :pad?'Stick or D-pad':touch?'Tap a spot or ‹ ›':mouse?'Click a spot or use ← →':'← → or A D'
        add(walk,'Walk')
      }
      if(play){
        add(pointer?(mouse?'Click a key or use 1–8':'Tap a key'):pad?'D-pad ← → or right stick':'1–8',pad?'Choose a note':'Play your own notes')
        if(pad)add('Press right stick','Return to the tune')
        add(pointer?'Next note':pad?'A':'E or Enter',pad?'Play a note':'Follow the tune')
      }
      else if(intent(s))add(pointer?'Gold button':pad?'A':'E or Enter',intent(s))
      const assist=mode==='scope'&&!(pad?s.focused:inFocus(s))?'Focus for me':mode==='piano'&&s.age===0&&!play&&g.contacts.length<g.patternSize?'Tap for me':''
      if(canFinish(s)&&!g.preview)add(pointer?'Stop recording':pad?'Y':'S',s.retaking?'Check this take':pointer?'Keep this tune':'Stop recording')
      if(atTape(s)&&!g.autoPattern&&!s.retaking)add(pointer?'My tape':pad?'X · My tape':'T','Listen or record again')
      if(assist&&!pointer&&!(pad&&s.retaking))add(pad?'X then A':'F',assist)
      const back=g.guiding?'':backLabel(s)
      if(back){
        const effect=s.retaking?'Listen to this take':mode==='piano'||s.onBench?'Explore when you like':mode==='scope'?'Leave the eyepiece':
          mode==='duet'?'Walk along the shore':mode==='wide'?'To the platform':
          late?'Stop replaying':'Leave the room'
        if(s.retaking)add(pointer?back:pad?'Hold B or press X':'T, Q or C',pointer?effect:back)
        else add(pointer?back:pad?'Hold B for 2 seconds':late?'Q':'Q or ↓',pad&&mode==='piano'?'Stand up, then use the stick to walk':pointer?effect:back)
      }
      const sound=mode==='piano'?'Let the notes ring':mode==='duet'?'Keep the ripples bright':
        mode==='scope'?'Draw star trails':s.inside==='motel'?'Let the ice ring':
        late?'Let the music ring':currentTarget(s)==='overlook'?'Keep the viewer open':'Hold a note or a ripple'
      add(pedal,pointer?sound:'Sustain · '+sound)
      if(!s.retaking)add(pointer?symbol('cassette','Cassette'):pad?'X':'C',late?(mode==='wide'?'Choose a voice':'Find a moment'):'Places and choices')
      if(mode==='walk'||late)add(pointer?symbol('walk','Walk'):pad?'Y':'W',g.auto?'Stop walking':'Walk hands-free')
    }
  }
  if(!g.busy)add(pointer?symbol('help','Hint'):pad?'Press left stick':'H','What to try')
  if(!pointer&&!pad&&!late&&!g.busy){
    if(mode==='walk'||mode==='scope'||mode==='duet')add('R','Return to the station')
    add('M','Mute')
  }
  add(pointer?symbol('pause','Pause'):pad?'Menu':'Esc',pointer?'Change settings':'Pause and settings')
  return '<dl>'+rows.join('')+'</dl>'
}
function adjustment(k:keyof Settings,label:string,s:Settings,min=0,max=1,step=.01) {
  const v=Number(s[k])
  return '<label class="adjust"><span>'+label+'</span><input type="range" data-setting="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><output>'+Math.round(v*100)+'%</output></label>'
}
function check(k:keyof Settings,label:string,s:Settings) {
  return '<label class="check"><input type="checkbox" data-setting="'+k+'" '+(s[k]?'checked':'')+'><span>'+label+'</span></label>'
}
const title=(t:string)=>'<h2 id="heading">'+t+'</h2>'
function openingGuide(device:Device,restored:boolean){
  const touch=device==='touch', mouse=device==='mouse'
  const press=touch?'Tap':mouse?'Click':'Press'
  const action=touch||mouse?'Continue':device==='pad'?'A':'Enter'
  const guest='<p>Play as guest starts a walk without saving it.</p>'
  if(restored)return '<p>'+press+' '+action+' to pick up where you left off. Choose New playthrough to start again. You’ll be asked before your walk is replaced.</p>'+guest
  const walk=touch||mouse?press+' the platform, then choose Stand up.':device==='pad'?'Hold B for 2 seconds to stand up.':'Press Q to stand up.'
  const tape=touch||mouse?press+' the recorder on the piano.':press+(device==='pad'?' A':' E')+' to start the tape.'
  return '<p class="recorder">'+tape+' Knock five times on the wood. My tape lets you listen back or try again.</p>'+
    '<p>Want to walk first? '+walk+'</p>'+guest+'<p>You won’t miss the train.</p>'
}
export function menu(page:Page,g:Game,device:Device,storage:boolean,first:State|false|null,started=true,restored=false,latest?:State,guest=false) {
  const s=g.s,st=g.settings
  const close=btn('dismiss',!started&&restored?'Back to title':'Resume','primary')
  const safe=guest?'<p>Guest walk · Progress won’t be saved.</p>':storage?'':'<p>Saving is unavailable. Keep this tab open to continue playing.</p>'
  const trip=outing(s)
  const leaving=outside(s)?s.mode==='wide'&&s.reached:completed(s)
  const spread=s.mode==='turn'&&s.opened
  const explore=spread&&s.heardMoments.length<2
  const proceed=btn('next',nextLabel(s),leaving?'departure':spread?explore?'':'beckon':'primary',
    spread?'aria-description="Listen to the other voices. You can come back."':'')
  const help=btn('controls','How to play')
  const config=btn('settings','Settings')
  switch(page){
    case 'elsewhere':return title('Another tab saved your walk.')+
      btn('follow','Continue from that save','primary')+btn('temporary','Play here without saving')
    case 'replay':return first?'<h2 class="j-card" id="heading"><span>Visit again</span></h2>'+
      btn('recent',sleeve(latest??s,'Latest walk'),'sleeve')+
      btn('original',sleeve(first,'First walk'),'sleeve')+btn('dismiss','Back to credits','bare'):close
    case 'pause':case 'resume': return title(page==='resume'?'Ready?':latest?'First walk':'Paused')+safe+
      close+config+help+(guest?btn('title','Back to title','bare'):latest?btn('credits','Back to credits','bare'):btn('confirm','Start over','bare'))
    case 'endGuest':return title('End this guest walk?')+'<p>You won’t be able to return to it.</p>'+
      btn('dismiss','Keep playing','primary')+btn('title','Back to title')
    case 'confirm':return title('Start over?')+'<p>This replaces your current walk.'+
      (first?' Your first finished visit stays in this '+(storage?'browser':'tab')+
        '. Choose <em>Visit again</em> at the credits to hear it.':'')+'</p>'+
      btn('dismiss','Keep this walk','primary')+btn('reset','Start a new walk')
    case 'replace':return title('Replace this walk?')+'<p>Your new walk will start at the station. You can’t undo this.</p>'+
      btn('dismiss','Keep this walk','primary')+btn('replace','Replace this walk')
    case 'controls':
      if(g.sequencing)return title('How to play')+'<p>'+g.helpText(device)+'</p>'+close+config
      if(!started)return title('How to play')+openingGuide(device,restored)+close+config
      if(s.mode==='credits')return title('How to play')+'<p>Choose Visit again to turn the sky and listen to this walk. '+(guest?'Back to title ends your guest walk.':'Start over takes you back to the first afternoon.')+'</p>'+close+config
      if(s.mode==='chord')return title('How to play')+'<p>Let the chord ring. The tape will stop on its own.</p>'+close+config
      return title('How to play')+'<p>'+g.helpText(device)+'</p>'+controlGuide(device,g)+
      (s.part===0?'<p class="assurance">You won’t miss the train.</p>':'')+close+config
    case 'settings':return '<div class="settings-heading">'+title('Settings')+
      btn('closeSettings','<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 4 16 16M16 4 4 16" fill="none" stroke="currentColor" stroke-width="1.75"/></svg>',
        'close-settings','aria-label="Close settings"')+'</div>'+
      adjustment('music','Music',st)+adjustment('effects','Sounds',st)+adjustment('speed','Walking speed',st,.5,1.5,.1)+
      '<div class="pairs">'+check('mute','Mute all audio',st)+check('captions','Sound captions',st)+check('toggle','Toggle sustain',st)+check('contrast','Higher contrast',st)+check('reduced','Reduce motion',st)+check('dim','Less glow',st)+check('touch','Show touch controls',st)+'</div>'+close+help
    case 'take':return '<h2 id="heading" class="j-card"><span>My tape</span></h2>'+safe+takePanel(g,btn)
    case 'bench':case 'leave':{
      if(s.mode==='wide')return title('Join her at the piano?')+
        btn('dismiss','Keep listening','primary')+btn('leave','Play the ending')+btn('back','See the years','bare')
      const bench=page==='bench'
      const stay=bench?'Stay on the bench':'Stay here'
      if(!trip)return title('On the platform')+btn('dismiss',stay,'primary')+proceed
      return title(trip.before)+'<p class="before-train">'+trip.line+'</p>'+
        btn('linger',trip.action,'beckon')+btn(bench?'next':'leave',nextLabel(s))+
        (s.mode==='duet'&&trip.where==='lake'?'':btn('dismiss',stay,'bare'))
    }
    case 'traces':{
      const list=threads(s.history)
      const seen=list.map(q=>s.history.traces.indexOf(q.mark))
      const light=seen.find(n=>n!==s.selected&&!s.heardMoments.includes(n))
      return title('Listen again')+'<div class="grid moments">'+list.map((entry,i)=>{
        const active=seen[i]===s.selected,fresh=seen[i]===light
        return btn('trace/'+i,entry.title,active?'current':fresh?'beckon':'',
          active?'aria-current="true"':fresh?'aria-description="Listen for the first time"':'')
      }).join('')+'</div>'+btn('dismiss','Back','bare')
    }
    case 'cassette':{
      if(outside(s)){
        const turn=s.mode==='turn'
        const center=Math.abs(g.x)>1||s.selected>=0?btn('home','Center view'):''
        const parts=voiceIds(s)
        const other=parts.find(i=>i>=4&&s.voice!==i&&!s.heardVoices.includes(i))??
          parts.find(i=>s.voice!==i&&!s.heardVoices.includes(i))
        const voices=()=>'<div class="grid parts">'+parts.map(i=>btn('voice/'+i,
          notation(i,witnessedStone(s)==='offer')+'<span>'+voiceName(s,i)+'</span>',
          s.voice===i?'current':i===other?'beckon':'',
          s.voice===i?'aria-current="true"':i===other?'aria-description="Bring this part forward"':'')).join('')+'</div>'
        return title(turn?'On the platform':'Listen')+proceed+
          (turn?btn('traces','Find a moment',explore?'beckon':''):voices())+
          center+btn('replayTurn','Replay from the star')+btn('dismiss','Stay here','bare')
      }
      if(s.mode==='echo'||s.mode==='coda')return title('At the piano')+btn('dismiss','Keep listening','primary')+(s.mode==='coda'||canShorten(s)?btn('next',nextLabel(s)):'')
      // X then A is also the shortcut on a side trip to the eyepiece.
      // It must never put her on a train because she already played a note.
      const task=(s.mode==='scope'&&!s.focused)||(s.mode==='piano'&&s.age===0&&!completed(s))
      const place=(id:Destination,label:string)=>{
        const light=trip?.where===id
        return btn('go/'+id,miniature(id)+'<span>'+label+'</span>'+(device==='keyboard'&&id==='station'?keytag('R'):''),
          light?'beckon':'',light?'aria-description="Another stop. '+trip.action+'."':'')
      }
      const firstAction=task?btn('assist',s.mode==='scope'?'Focus for me':tapping(s)?'Tap for me':'Play the next note','primary'):proceed
      return '<h2 class="j-card" id="heading"><span>Bellweather</span></h2>'+safe+
        '<div class="transport">'+firstAction+btn('dismiss','Stay here','bare')+
        (atTape(s)&&!g.autoPattern?btn('take',icon('cassette')+' My tape'+(device==='keyboard'?keytag('T'):''),'record-button'):'')+'</div>'+
        '<div class="grid stops">'+place('station','Station')+place('bench','Bench')+place('motel','Motel')+place('lake','Dock')+place('ridge','Overlook')+place('dome','Observatory')+'</div>'+
        '<div class="tape-tools">'+btn('auto',g.auto?'Stop walking':'Walk hands-free')+config+help+'</div>'
    }
  }
}
