import type { Cue, SoundState } from '../game/sound'
import { viewerPhase } from '../game/eyepiece'
import { contacts } from './contacts'
import { contact } from './bench'
import type { Contact } from './bench'
import { dice, Stage } from './instruments'
import type { Library } from './instruments'
import { keyPitches } from './score'
import { fingerHold, upperString } from '../game/strings'

type Sound = Exclude<keyof typeof contacts,'knock'>
type Call = 'whistle'|'whistleAway'|'answer'|'answerSoft'
const isCall = (name:Sound|Contact):name is Call =>
  name==='whistle' || name==='whistleAway' || name==='answer' || name==='answerSoft'
const clamp = (x: number) => Math.max(0,Math.min(1,x))

// A stalled request must not hold back the rest of the valley indefinitely.
function until(ready: Promise<unknown>, ms: number) {
  return new Promise<void>(resolve=>{
    const timer=setTimeout(resolve,ms)
    void ready.then(()=>{clearTimeout(timer);resolve()})
  })
}

export async function loadSounds(library: Library, atBench=false, valley?:Promise<void>) {
  // Do not share the connection with large banks while the player is
  // knocking. Then give the upright first use of the available bandwidth.
  // The four workers stay bounded even if a request hits a deadline.
  const load=(file:string)=>library.load(file.replace('field/','').split('.')[0],file)
  const gate=(work:Promise<unknown>,ms:number)=>atBench ? until(work,ms) : Promise.resolve()
  const small=['field/knock.wav','field/tape.wav','pedals.flac'].map(load)
  const upright=gate(Promise.race(small),650).then(()=>load('keys.flac'))
  const opening=gate(upright,8800)
  // Air and footsteps are the next things heard when standing up. Skip
  // these priorities entirely for a restored walk or a full offline print.
  const outside=['contacts.flac','field/valley.mp3'].map((file,i)=>
    Promise.all([small[i],opening]).then(()=>i===1&&valley ? valley : load(file)))
  const trail=opening.then(()=>gate(Promise.all(outside),5500))
  const queue = [
    'field/bounce.wav','field/stone.wav',
    'silver.flac','glass.flac','wood.flac','field/train.mp3',
    'field/harmonics.mp3','field/stop.wav',
  ]
  await Promise.all([...outside,small[2],upright].map(async work=>{
    await work
    await trail
    let file
    while ((file=queue.shift())) await load(file)
  }))
}

/** Noise under the recorded air is always in motion. No sound source in this
 * layer is allowed to alter game state or stand in for a remembered event. */
function noise(ctx: BaseAudioContext) {
  const sr = 16000
  const b = ctx.createBuffer(1,sr*4,sr)
  const y = b.getChannelData(0)
  const random = dice(842)
  let slow=0,mid=0
  for (let i=0; i<y.length; i++) {
    const n = random()*2-1
    slow += (n-slow)*.033
    mid += (n-mid)*.23
    y[i] = (mid-slow)*.39 + slow*1.12 + .034*n
  }
  // Splice an extra pre-roll across the loop so the end meets its own start.
  const pad=1200
  for (let i=0;i<pad;i++) {
    const n=random()*2-1
    slow+=(n-slow)*.033
    mid+=(n-mid)*.23
    y[i]=y[i]*(i/pad)+((mid-slow)*.39+slow*1.12+.034*n)*(1-i/pad)
  }
  return b
}

function inRoom(ctx: BaseAudioContext, frequency: number) {
  const sr = 16000
  const b = ctx.createBuffer(1,sr*2,sr)
  const y = b.getChannelData(0)
  for (let i=0; i<y.length; i++) {
    const t = 2*Math.PI*i/sr
    y[i] = .24*Math.sin(frequency*t)+.12*Math.sin(frequency*2*t)+
      .042*Math.sin((frequency*3-.5)*t)+.022*Math.sin((frequency*5)*t)
  }
  return b
}

function immediateCall(ctx:BaseAudioContext, name:Call) {
  const sr=16000
  const random=dice(name.length+316)
  const buffer=ctx.createBuffer(1,sr*1.19,sr)
  const y=buffer.getChannelData(0)
  const answer=name==='answer' || name==='answerSoft'
  const notes=answer ? [[.008,587.33,.338],[.431,659.26,.658]] :
    [[.012,880,.462],[.505,739.99,.581]]
  for (const [start,frequency,length] of notes) {
    let phase=0
    for (let i=0;i<length*sr;i++) {
      const t=i/sr
      phase+=2*Math.PI*(frequency+7*Math.sin(31*t)-51*Math.exp(-21*t))/sr
      const e=Math.min(1,t/.06,(length-t)/.14)
      y[Math.round(start*sr)+i]=e*(.51*Math.sin(phase)+.057*(random()-.5))
    }
  }
  return buffer
}

function bus(ctx: BaseAudioContext, target: AudioNode) {
  const b = ctx.createGain()
  b.gain.value=0
  b.connect(target)
  return b
}

function television(ctx:BaseAudioContext,target:AudioNode) {
  const input=ctx.createGain()
  const cone=ctx.createBiquadFilter()
  cone.type='highpass'
  cone.frequency.value=395
  const cabinet=ctx.createBiquadFilter()
  cabinet.type='lowpass'
  cabinet.frequency.value=3460
  const pan=ctx.createStereoPanner()
  pan.pan.value=-.24
  input.connect(cone).connect(cabinet).connect(pan).connect(target)
  return input
}

function spread(ctx: BaseAudioContext, buffer: AudioBuffer, target: AudioNode, rate: number, at: number) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate
  source.loop = true
  source.connect(target)
  source.start(at)
  return source
}

export class Foley {
  private readonly stage: Stage
  private readonly bed: GainNode
  private readonly breeze: GainNode
  private readonly shore: GainNode
  private readonly tvSong: GainNode
  private readonly tvSound: GainNode
  private readonly room: GainNode
  private readonly compressor: GainNode
  private readonly tape: GainNode
  private readonly tap: GainNode
  private optics?: GainNode
  private lit=false
  private lastGlint=-Infinity
  private readonly loops: AudioBufferSourceNode[]
  private readonly air: AudioBuffer
  private readonly fallback = new Map<Call|Contact,AudioBuffer>()
  private board?:AudioBuffer
  private cycle = false
  private ended = false
  private nextAir = 0
  private nextLap = 0
  private lastFar = -Infinity
  private nextSmall = 0
  private lastAccent = ''
  private foot = 0
  private lastFoot = -Infinity
  private lastWheel = -Infinity
  private lastArc = -Infinity
  private lastRipple?: {at:number; rate:number}
  private lastWind = -Infinity
  private lastWhistle = -Infinity
  private lastAnswer = -Infinity
  private lastClear = -Infinity
  private answerTake = 0
  private lastCricket = -Infinity
  private lastRadio = -Infinity
  private lastTrain = -Infinity
  private lastPedal = -Infinity
  private readonly strikes=Array(keyPitches.length).fill(-Infinity) as number[]
  private readonly fingers: () => number
  private readonly water: () => number
  private readonly random: () => number

  constructor(stage: Stage, seed:number, now: number) {
    this.stage = stage
    this.random = dice(seed ^ 0x476f6c64)
    this.fingers = dice(seed ^ 0x66656c74)
    this.water = dice(seed ^ 0x6c616b65)
    const ctx=stage.ctx
    this.air = noise(ctx)
    this.bed = bus(ctx, stage.scenery)
    this.breeze = bus(ctx, stage.scenery)
    this.shore = bus(ctx, stage.scenery)
    // The valley can lose a voice to a chord. Water rests between laps.
    stage.keepTime(this.bed,this.shore)
    this.tvSong=television(ctx,stage.music)
    this.tvSound=television(ctx,stage.effects)
    this.room = bus(ctx, stage.scenery)
    this.compressor = bus(ctx, stage.scenery)
    this.tape = bus(ctx, stage.scenery)
    this.tap = bus(ctx, stage.effects)
    this.tap.gain.value=1
    this.loops = [
      spread(ctx,this.air,this.breeze,.653,now),
      spread(ctx,inRoom(ctx,60),this.room,1,now),
      spread(ctx,inRoom(ctx,58),this.compressor,1,now),
      spread(ctx,this.air,this.compressor,1.38,now),
      spread(ctx,this.air,this.tape,1.86,now),
    ]
    this.nextAir = now
    this.nextLap = now+2.8
    this.nextSmall = now+3+this.random()*5
  }

  dispose() { for(const source of this.loops) source.stop() }
  get persistent() { return this.loops.length }

  private immediate(name:Call|Contact) {
    let sound=this.fallback.get(name)
    if (!sound) {
      sound=isCall(name) ? immediateCall(this.stage.ctx,name) :
        contact(this.stage.ctx,name,dice(name.length+316))
      this.fallback.set(name,sound)
    }
    return sound
  }

  private hit(name: Sound, at: number, level: number, pan=0, rate=1, target=this.stage.effects,lowpass?:number) {
    const lib = this.stage.library.buffers
    if (name==='pedal' || name==='release') {
      const felt=lib.get('pedals')
      this.stage.sample(felt ?? this.immediate(name==='pedal'?'press':'damp'),{
        at,level:level*1.12,pan,rate,target,offset:felt && name==='release' ? .86 : 0,
        duration:.859,priority:2})
      level*=.17
    }
    const field = lib.get(name)
    const local=name==='tape' || name==='stop'
    const buffer = field ?? (local ? undefined : lib.get('contacts'))
    let [start,count]: readonly [number,number] = contacts[name]
    start /= 24000
    count /= 24000
    if (buffer) {
      this.stage.sample(buffer,{at,level,pan,rate,target,lowpass,offset:field ? 0 : start,
        duration:field ? field.duration : count-.0005,priority:1})
    } else if (local || name==='pedal' || name==='release' || name==='hammer' || isCall(name)) {
      this.stage.sample(this.immediate(name),{at,level,pan,rate,target,priority:2})
    } else {
      this.stage.sample(this.air,{at,level:level*1.18,pan,rate,
        target,offset:.176,duration:.24,hold:.006,tail:.016,
        lowpass:3500,priority:1})
    }
  }

  private gust(at:number, level:number, pan:number, length:number) {
    this.stage.sample(this.air,{at,level,pan,target:this.stage.scenery,rate:.68,
      offset:this.random(),attack:length*.31,hold:length*.39,tail:length*.14,priority:0})
  }

  private lap(now:number, wind:number) {
    // The water under the dock has its own rhythm, much slower and darker
    // than the stone. A long attack keeps any hand contact unmistakable.
    const buffer=this.stage.library.buffers.get('contacts')
    if(!buffer || this.nextLap>now+.1) return
    const r=this.water
    const rate=.62+.21*r()
    const offset=.045+r()*.153
    this.stage.sample(buffer,{at:Math.max(now,this.nextLap),target:this.shore,
      offset:contacts.creek[0]/24000+offset,duration:1.49-offset,rate,
      level:(.019+.013*r())*(.78+.37*wind),pan:r()*1.08-.54,
      attack:.23+r()*.15,hold:.51+r()*.31,tail:.177,lowpass:1790+r()*690,priority:0})
    this.nextLap=now+3.7+r()*5.75
  }

  private glass(pitch:number, at:number, velocity:number, target=this.stage.effects) {
    this.stage.note({pitch,at,velocity,voice:0,hold:.84,family:'glass'},at,false,target)
  }

  /** Skip the attacks. The light at the viewer catches a little of the
   * piano and harp across the valley. The dome answers an octave higher. */
  private glint(s:SoundState, now:number) {
    const view=s.place==='ridge' && viewerPhase(s.lookT??0)>=.14
    const dome=s.place==='observatory' && s.roomT!==undefined
    const st=this.stage
    if (!s.sustain || !(view || dome)) {
      if (this.lit && this.optics) st.cancel(this.optics,now,.118)
      this.lit=false
      return
    }
    if (this.lit || now-this.lastGlint<.48) return
    this.lit=true
    this.lastGlint=now
    if (!this.optics) {
      this.optics=st.ctx.createGain()
      this.optics.connect(st.effects)
    }
    const target=this.optics
    function answer(bank:'keys'|'silver'|'glass', pitch:number, offset:number, level:number,
        pan:number, delay:number, attack:number, lowpass:number) {
      const sound=st.library.instrument(bank,pitch)
      st.sample(sound.buffer,{at:now+delay,target,rate:sound.rate,offset:sound.offset+offset,
        duration:sound.length-offset,attack,level,pan,hold:1.87,tail:.31,lowpass,priority:1})
    }
    if (view) {
      answer('keys',57,.185,.135,-.19,0,.17,870)
      answer('silver',62,.36,.075,-.10,.17,.46,910)
    } else answer('glass',69,.22,.047,.19,0,.28,1140)
  }

  private closeTV(at:number) {
    this.stage.cancel(this.tvSong,at,.031)
    this.stage.cancel(this.tvSound,at,.025)
  }

  private tune(channel:number, at:number, modern:boolean) {
    this.closeTV(at)
    this.hit('wheel',at,.074,-.21,1.18)
    this.hit('lamp',at+.018,.128,-.21,1.25)
    if(channel===0 && modern) return
    const noise=(delay:number,amount:number,rise:number,hold:number,fall:number,rate:number) =>
      this.stage.sample(this.air,{at:at+delay,target:this.tvSound,level:amount,rate,
        offset:.4,attack:rise,hold,tail:fall,priority:1})
    noise(.023,.132,.017,.056,.024,1.67)
    if (channel===0) {
      // Local forecast. A small, cheerful inversion of the valley tune.
      for(const [i,pitch] of [66,69,74,71,69].entries()) {
        const t=at+[.146,.476,.649,1.135,1.531][i]
        this.stage.note({at:t,pitch,velocity:39,hold:.49,voice:0,family:'silver'},
          t,false,this.tvSong,.46)
      }
    } else if (channel===1) {
      // The aquarium's little rise of bubbles.
      this.hit('creek',at+.058,.098,0,1.71,this.tvSound)
      this.glass(74,at+.32,17,this.tvSong)
      this.glass(81,at+.853,13,this.tvSong)
    } else if (channel===2) {
      // Two turns through the snow on a local sports replay.
      noise(.102,.162,.173,.251,.109,.72)
      noise(.777,.141,.152,.208,.123,.88)
    } else {
      // Test card. Let just the band of static pass.
      noise(.081,.074,.049,.82,.139,2.16)
      noise(.49,.088,.018,.04,.027,.92)
    }
  }

  private cricket(at:number,pan:number,level:number) {
    if (at-this.lastCricket<14) return
    this.hit(this.random()<.5 ? 'cricket':'cricket1',at,level,pan,.87+this.random()*.19)
    this.lastCricket=at
  }

  private ripple(at: number, level: number, pan: number, rate: number, held: boolean, target: GainNode, wakeAmount=1) {
    // The spontaneous answer crosses the valley. The two gestures at the
    // dock and the reply called up by the player stay close to the ear.
    const distant = target===this.stage.parts[5] ? 1750 : undefined
    const times = [0,.32,.535,.69]
    const wet = this.stage.library.buffers.get('contacts')
    for (const [i,delay] of times.entries()) {
      const intensity=level*[.93,.62,.43,.24][i]
      const pitch=rate*(.93+i*.091)
      const side=pan+i*.049
      this.hit('stone',at+delay,intensity*.86,side,pitch,target,distant ?? 4760)
      if(wet) this.hit(('skip'+i) as Sound,at+delay+.004,intensity*.91,side,pitch,target,distant)
    }
    if (wet) {
      this.stage.sample(wet,{at:at+.022,level:level*.092,pan:pan+.06,rate:rate*1.21,
        offset:contacts.creek[0]/24000,duration:1.49,hold:.45,tail:.068,lowpass:5300,target})
    }
    if (held) this.wake(at+.132,rate,target,wakeAmount)
    if (target===this.stage.effects) this.lastRipple=held ? undefined : {at,rate}
  }

  private wake(at:number,rate:number,target:GainNode,amount=1) {
    this.glass(rate<1 ? 74 : 81,at,23*amount,target)
    this.glass(rate<1 ? 69 : 76,at+.318,16*amount,target)
  }

  /** Each of the two people keeps their own articulation, including in the
   * wide room. Their buses can be isolated independently from the four lines. */
  person(call: 'observer'|'offer'|'reply', at: number, level = 1) {
    if (call==='observer') this.hit('whistleAway',at,.054*level,-.36,1,this.stage.parts[4],1820)
    if (call==='offer') this.hit('stone1',at,.074*level,.25,1.34,this.stage.parts[5])
    if (call==='reply') this.ripple(at,.20*level,.25,1.075,true,this.stage.parts[5],.68*level)
  }

  swells(at: number) {
    const sample = this.stage.library.buffers.get('harmonics')
    if (sample) {
      this.stage.sample(sample,{at,target:this.stage.parts[2],level:.265,attack:.31,priority:2})
    } else {
      for (const [pitch,offset] of [[50,0],[57,.14],[62,.21]]) {
        this.stage.note({pitch,at,velocity:32,hold:3.6,voice:2,family:'air'},at+offset)
      }
    }
  }

  codaContact(at: number, velocity:number) {
    this.hit('hammer',at,.042*velocity/64,0,.875+this.random()*.16)
  }

  private chord(at:number) {
    if (at-this.lastPedal>.43) this.hit('pedal',at,.28)
    const notes = [38,45,54,62,69,74,76]
    for (const [i,pitch] of notes.entries()) {
      const delay = [.014,.033,.061,.087,.102,.115,.144][i]
      this.stage.note({pitch,at,velocity:[48,39,36,36,38,47,31][i],
        family:'keys',hold:4.21-i*.093,voice:0},at+delay,false,this.stage.players,.96)
    }
    this.glass(86,at+.251,17,this.stage.players)
  }

  cue(c:Cue, s:SoundState, at:number) {
    const level = clamp(c.strength ?? 1)
    const pan = c.pan ?? 0
    const random = this.random
    const stage = this.stage
    switch(c.type) {
      case 'knock':
        // One surface under the hand for the entire rhythm, even when
        // the recording becomes available between the first two taps.
        this.board ??= stage.library.buffers.get('knock') ?? this.immediate('knock')
        stage.sample(this.board,{at,level:.67*level,pan,target:this.tap,priority:5})
        break
      case 'note': {
        const key = Math.max(0,Math.min(7,Math.round(c.key ?? 2)))
        const pitch = keyPitches[key]
        const age = s.phase==='turn' && s.voice<=3 ? s.voice : s.age
        // The jack needs a little time to reset. A fast repeated note has
        // less travel, while fully reset attacks vary with the finger.
        // A canceled lookahead key never reached its hammer.
        const recovery = this.strikes[key]>at ? 1 : clamp((at-this.strikes[key]+.06)/.48)
        this.strikes[key]=at
        const touch = (54+this.fingers()*11)*(.73+.27*recovery)
        stage.note({at,family:'keys',pitch,velocity:touch*level,
          voice:s.age,hold:fingerHold}, at, true)
        // The station's A beats against a second string until it is fixed.
        if (pitch===69 && age<3) {
          const mistuned=stage.library.instrument('keys',69)
          const cents=upperString[age]
          stage.sample(mistuned.buffer,{at:at+.0008+.00036*this.fingers(),rate:mistuned.rate*2**(cents/1200),
            offset:mistuned.offset,duration:mistuned.length,level:.275*level*touch/60,target:stage.players,key:pitch,
            hold:fingerHold,tail:.116,pan:.071,priority:4,live:true})
        }
        this.hit('hammer',at,.064*level,pan,this.fingers()*.16+.91)
        break
      }
      case 'pedal':
        this.lastPedal=at
        this.hit('pedal',at,(s.phase==='return' ? .28 : .22)*level,pan)
        break
      case 'release':
        if (s.phase!=='return' && s.phase!=='credits') this.hit('release',at,.114*level,pan)
        break
      case 'step': {
        if (at-this.lastFoot<.083) break
        this.foot += 1+Math.floor(random()*2)
        const ground = c.ground ?? 'wood'
        const ageRate = [1.125,.99,.92,.87][s.age]
        const speed = Math.min(1,Math.max(0,(.72-(at-this.lastFoot))*2))
        const material = {wood:.114,gravel:.076,grass:.073,carpet:.053,stone:.116}[ground]
        // A step on the far path recedes into the wind. Bring the remembered
        // heel back to the player's ear for just these two to four contacts.
        const distance = s.part<=3 ? 1 : c.recalled ? .96 : .49
        const power = (.73+random()*.34)*(.85+speed*.17)*distance
        const heel = (this.foot%2===1 ? -.038 : .038)
        this.hit((ground+(this.foot%3)) as Sound,at+random()*.014,level*power*material,pan+heel,
          ageRate*(.87+random()*.21+speed*.04))
        if (s.part>3 && s.sustain && this.foot%5===0) {
          this.glass([74,81,86][this.foot%3],at+.09,14,this.stage.music)
        }
        this.lastFoot=at
        break
      }
      case 'bench': this.hit('bench',at,.152*level,pan,.89+random()*.11); break
      case 'tape':
        this.hit('tape',at,.52*level,pan)
        stage.set(this.tape,.007,at,.09)
        break
      case 'stop':
        stage.set(this.tape,0,at,.017)
        this.hit('stop',at,.47*level,pan)
        if (s.phase==='return') {
          this.ended=true
          stage.set(this.bed,0,at,.055)
          stage.set(this.breeze,0,at,.055)
        }
        break
      case 'whistle':
        if (c.key===1) {
          // A second breath and a different contour answer the observer.
          // Each person can start their phrase independently.
          if (at-this.lastAnswer>1.05) {
            const take=this.answerTake++%2===0 ? 'answer' : 'answerSoft'
            this.hit(take,at,.072*level,c.pan ?? -.16)
            this.lastAnswer=at
          }
        } else if (at-this.lastWhistle>1.05) {
          const nearGlass=at-this.lastClear<.42
          const outside=s.phase==='wide' || s.phase==='turn'
          if (outside) this.stage.cancel(this.stage.parts[4],at,.042)
          const amount=outside ? .058 : nearGlass ? .056 : .067
          const responding=!outside && !nearGlass && at-this.lastAnswer<2.45 && this.answerTake%2===1
          this.hit(responding ? 'whistleAway' : 'whistle',at,amount*level,c.pan ?? .33)
          this.lastWhistle=at
        }
        break
      case 'cast': this.ripple(at,.257*level,c.pan ?? -.16,.926,s.sustain,stage.effects); break
      case 'reply': this.ripple(at,.234*level,c.pan ?? .21,1.067,s.sustain,stage.effects); break
      case 'bounce': this.hit('bounce',at,.34*level,pan,.93+random()*.13); break
      case 'door': this.hit('door',at,.207*level,pan,.88+random()*.12); break
      case 'key': this.hit('key',at,.161*level,pan,.91+random()*.11); break
      case 'pull':
      case 'ice':
        stage.sample(this.immediate(c.type),{at,level:(c.type==='pull'?.24:.215)*level,pan,
          rate:.97+.06*random(),target:stage.effects,priority:2})
        if(c.type==='ice'&&s.sustain)this.glass(81,at+.015,18)
        break
      case 'collar':
        stage.sample(this.immediate('collar'),{at,level:.139*level,pan,target:stage.effects,priority:2})
        break
      case 'lamp': this.hit('lamp',at,.111*level,pan,.81); break
      case 'wheel':
        if (at-this.lastWheel>.078) {
          this.hit('wheel',at,.092*level,pan,.78+s.focus*.26+random()*.063)
          this.lastWheel=at
        }
        if (s.sustain && s.focus>.62 && at-this.lastArc>1.48) {
          this.glass(81,at+.111,18)
          this.glass(88,at+.456,14)
          this.lastArc=at
        }
        break
      case 'clear':
        this.lastClear=at
        this.lastArc=at
        if (at-this.lastWhistle<.19 || (s.age===1 && s.phase==='focus')) {
          // The observer inhales for 160 ms before the lens call. Give
          // that whistle space by sounding the supporting D underneath.
          this.glass(74,at+.087,21)
          this.glass(86,at+.71,17)
        } else {
          this.glass(81,at,31)
          this.glass(86,at+.34,24)
        }
        break
      case 'train': {
        if (at-this.lastTrain<7) break
        const train = stage.library.buffers.get('train')
        if (train) stage.sample(train,{at,level:.45*level,pan,target:stage.effects,priority:3})
        else this.gust(at,.18*level,pan,3.3)
        this.lastTrain=at
        break
      }
      case 'close': this.hit('close',at,.283*level,pan); break
      case 'chord': this.chord(at); break
      case 'coda': break
      case 'phone': this.hit('phone',at,.196*level,pan); break
      case 'soda':
        this.hit('soda',at,.156*level,pan,1,stage.effects,4200)
        // One button, two cans on the first visit.
        if(s.age===0)this.hit('extraCan',at+.43,.145*level,pan+.05,1,stage.effects,4550)
        break
      case 'tab': this.hit('tab',at,.108*level,pan,1,stage.effects,6900); break
      case 'sip': this.hit('sip',at,.023*level,pan); break
      case 'tray': this.hit('tray',at,.079*level,pan); break
      case 'wind':
        if (at-this.lastWind>3) this.gust(at,.057*level,pan,3.28)
        this.lastWind=at
        break
      case 'bell':
        this.glass(74,at,36*level)
        this.glass(86,at+.008,23*level)
        break
      case 'creek': this.hit('creek',at,.096*level,pan,.81+random()*.17); break
      case 'radio':
        if (c.key!==undefined) {
          this.tune(c.key,at,s.age>1)
          break
        }
        if (at-this.lastRadio>4) {
          for (const [i,pitch] of [62,69,66,64].entries()) {
            if (i===1 && s.wind>.61) continue
            const when = at+[0,.41,.87,1.66][i]
            stage.note({pitch,at:when,velocity:26,voice:1,hold:.34,family:'silver'},
              when,false,stage.music,.38*level)
          }
          this.lastRadio=at
        }
        break
      case 'bird':
        this.hit('lark',at,.037*level,pan,.91,this.stage.scenery,3920)
        this.lastAccent='lark'
        this.nextSmall=Math.max(this.nextSmall,at+8)
        break
      case 'cricket': this.cricket(at,pan,.016*level); break
      case 'page': this.hit('page',at,.14*level,pan,.86+random()*.19); break
      case 'offer': this.hit('stone1',at,.074*level,pan,1.34); break
      case 'trace': if(c.key===undefined) this.glass(69,at,20*level); break
      case 'hum': this.hit('compressor',at,.112*level,pan,.9); break
    }
  }

  update(s:SoundState, last:SoundState|undefined, now:number) {
    const st = this.stage
    if (s.sustain || this.lit) this.glint(s,now)
    if (s.phase!=='return' && s.phase!=='credits') this.ended=false
    if (s.phase!=='duet') this.lastRipple=undefined
    const skip=this.lastRipple
    if (s.sustain && skip && now>=skip.at && now-skip.at<2) {
      // The light on a wake can be caught even after the last skip.
      this.wake(now+.031,skip.rate,st.effects,1-.26*(now-skip.at))
      this.lastRipple=undefined
    }
    const indoor = s.roomT!==undefined
    const motel = indoor && s.place==='motel'
    if (!motel && last?.place==='motel' && last.roomT!==undefined) this.closeTV(now)
    const ridge = s.place==='ridge' || (s.age===1 && s.place==='trail')
    const water = s.place==='lake' || (s.age===2 && s.place==='trail')
    const dark = s.phase==='empty' || s.phase==='turn'
    const still = s.phase==='return' || s.phase==='credits'
    const close = s.phase==='piano' || s.phase==='reprise' || s.phase==='coda'
    const where = this.ended || s.phase==='credits' ? 0 : indoor ? .16 : s.phase==='wide' ? .105 : dark ? .46 :
      still ? .21 : s.title ? .68 : close ? .35 : ridge ? .91 : water ? .63 : s.age===3 ? .56 : .71
    const volume = .058+.024*clamp(s.wind)
    st.set(this.bed,volume*where,now,.48)
    st.set(this.breeze,where*(.018+.039*clamp(s.wind)),now,.72)
    const byShore=water && !indoor && (s.phase==='duet' || s.phase==='walk')
    st.set(this.shore,byShore ? 1 : 0,now,.36)
    if (byShore) this.lap(now,s.wind)
    st.set(this.room,motel ? .06 : indoor ? .022 : 0,now,.25)
    const on = motel && s.roomT!%26>=1.5 && s.roomT!%26<13
    if (on && !this.cycle && s.roomT!%26 < 1.95) {
      this.hit('compressor',now,.165,-.31,.92+this.random()*.12)
    } else if (!on && this.cycle && motel) this.hit('lamp',now,.078,-.31,.71)
    st.set(this.compressor,on ? .052 : 0,now,on ? .62 : .51)
    this.cycle=on
    if (last && last.phase!==s.phase) {
      this.board=undefined
      if (last.phase==='piano') st.set(this.tape,0,now,.47)
      if (s.phase==='return') st.set(this.tape,.006,now,.13)
      if (s.phase==='credits') st.set(this.tape,0,now,.013)
      if (last.phase==='reprise' || last.phase==='turn') st.cancel(this.tap,now,.078)
    }
    const valley = st.library.buffers.get('valley')
    if (valley && now+.14>=this.nextAir) {
      const rate = .886+this.random()*.172
      const offset = this.random()*2.45
      const length = (valley.duration-offset)/rate
      const at = Math.max(now,this.nextAir)
      // Overlap two differently phased takes while the rate and wind vary.
      st.sample(valley,{at,rate,offset,level:.9+this.random()*.19,target:this.bed,priority:0,lowpass:5300,
        attack:1.13,hold:length-2.52,tail:.38,pan:this.random()*.18-.09})
      this.nextAir=at+length-2.48
    }
    if (now>=this.nextSmall) {
      this.nextSmall = now+8+this.random()*16
      if (indoor || still || dark || s.phase==='wide' || close) return
      const pan = this.random()*1.42-.71
      const options = water ? ['creek','cricket','breeze'] :
        ridge ? ['lark','wind','breeze'] : s.age===3 ? ['cricket','breeze','rest'] : ['lark','cricket','breeze']
      const available = options.filter(name=>name!==this.lastAccent)
      const choice = available[Math.floor(this.random()*available.length)]
      this.lastAccent = choice
      if (choice==='breeze') this.gust(now,.032,pan,3.68)
      else if (choice==='rest') return
      else if (choice==='wind') this.gust(now,.048,pan,4.31)
      else if (choice==='cricket') this.cricket(now,pan,.008)
      else if (choice==='lark' && s.age===1 && s.observer && s.place==='trail' &&
          now-this.lastWhistle>46 && now-this.lastFar>76) {
        // The same two notes can reach the high path once the observer has
        // been heard. Keep this return distant and clear of the next visit.
        this.hit('whistleAway',now,.024,pan,1,this.stage.scenery,1980)
        this.lastFar=now
      }
      else if (choice==='lark') this.hit(this.random()<.5?'lark':'lark1',now,.013,pan,.82+this.random()*.19)
      else this.hit('creek',now,.073,pan,.77+this.random()*.31)
    }
  }
}
