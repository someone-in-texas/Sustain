/** Sounds needed while the first requests are in flight, or if those fail.
 * Built only upon the actual touch. A ringing mode needs two multiplies per
 * sample, so the first few notes never need an oscillator or a render pass.
 */
const sr=16000
type Samples=Float32Array
type Noise=()=>number

function mode(y:Samples, start:number, hz:number, amplitude:number, life:number, phase=0) {
  if(hz>sr*.47) return
  const w=2*Math.PI*hz/sr
  const d=Math.exp(-1/(life*sr))
  const a=2*d*Math.cos(w), b=d*d
  const first=Math.round(start*sr)
  const end=Math.min(y.length,first+Math.round(life*sr*7))
  let p=amplitude*Math.sin(phase-w)/d
  let q=amplitude*Math.sin(phase)
  for(let i=first;i<end;i++) {
    y[i]+=q
    const next=a*q-b*p
    p=q
    q=next
  }
}

function grain(y:Samples, random:Noise, start:number, amount:number, life:number, color:number) {
  const d=Math.exp(-1/(life*sr))
  const first=Math.round(start*sr)
  const end=Math.min(y.length,first+Math.round(life*sr*7))
  let body=0
  for(let i=first;i<end;i++) {
    body+=color*(random()-.5-body)
    y[i]+=amount*body
    amount*=d
  }
}

function voice(y:Samples, rise:number, level:number) {
  const n=sr/5
  let energy=0,peak=0
  for(let i=0;i<y.length;i++) {
    y[i]*=Math.min(1,i/(rise*sr),(y.length-1-i)/(sr*.04))
    peak=Math.max(peak,Math.abs(y[i]))
    if(i<n)energy+=y[i]*y[i]
  }
  // Keep the same energy over the first 200 ms as the corresponding
  // recording. The ordinary touch dynamics and room are applied later.
  const gain=Math.min(.88/peak,level/Math.sqrt(energy/n))
  for(let i=0;i<y.length;i++)y[i]*=gain
}

// The upright's hammers do not excite the same partials in every register.
// In particular A sings through its third, D mostly through its fundamental.
function courses(key:number) {
  if(key<42) return [.25,1,1.2,.75,.51,.29,.38,.18]
  if(key<49) return [.39,1,.31,.19,.12,.09,.2]
  if(key<59) return [.83,1,.38,.18,.087,.085]
  if(key===59) return [1,.64,.08,.07,.02]
  if(key===61) return [.79,1,.17,.11,.12]
  if(key===65) return [1,.31,.05,.074,.02,.047]
  if(key===67) return [1,.21,.16,.075,.03,.065]
  if(key===69) return [1,.21,.25,.119,.114,.03]
  if(key===71) return [1,.52,.16,.062,.036,.019]
  if(key===73) return [1,.106,.126,.027,.04]
  return [1,.28,.095,.064,.04]
}

export function upright(ctx:BaseAudioContext,key:number,random:Noise) {
  const buffer=ctx.createBuffer(1,sr*(key<65?6:4),sr)
  const y=buffer.getChannelData(0)
  const f=440*2**((key-69)/12)
  const treble=key>=65
  const decay=key<42 ? 1.07 : key<65 ? .53 : key<77 ? .263 : .201
  const stiffness=.00024+.00048*(f/440)**2
  const course=courses(key)
  for(let i=0;i<course.length;i++){
    const n=i+1
    const hz=f*n*Math.sqrt(1+stiffness*(n*n-1))
    const life=decay/(1+i*(treble?.34:.088))
    const phase=6.28*random()
    // A faster direct decay and a slower neighbouring string cross as
    // the motion transfers through the bridge, even with the pedal down.
    const strength=course[i]
    mode(y,0,hz,strength,life,phase)
    mode(y,0,hz*(1+.0011+.0008*random()),strength*.19,life*2.24,phase-1.9)
  }
  // First the hammer travels through the wooden case. Its body resonates
  // around 260 Hz no matter which string the player actually strikes.
  const touch=key<65?.14:key<77?.35:.64
  for(const hz of [119,166,211,263,337,418,621]){
    mode(y,.002,hz,touch*(hz===263?1:.48),.015+random()*.033)
  }
  grain(y,random,.001,.58,.009,.24)
  voice(y,treble?.006:.004,key<73?.149:key<77?.147:key<81?.138:key<85?.127:.112)
  return buffer
}

export type Contact='knock'|'tape'|'stop'|'press'|'damp'|'pedal'|'release'|'hammer'|'pull'|'ice'|'collar'

export function contact(ctx:BaseAudioContext,name:Contact,random:Noise) {
  const buffer=ctx.createBuffer(1,sr*.86,sr)
  const y=buffer.getChannelData(0)
  const ring=(t:number,hz:number,a:number,d:number)=>mode(y,t,hz,a,d)
  const dust=(t:number,a:number,d:number,c:number)=>grain(y,random,t,a,d,c)
  if(name==='knock') {
    // The initial contact is very short. A cluster of less sharply tuned
    // modes gives the tap its little second bloom around 40 ms.
    ring(.006,268,.61,.0035)
    ring(.0095,259,.50,.0038)
    ring(.006,581,.31,.0055)
    ring(.006,151,.13,.017)
    ring(.007,1192,.13,.006)
    ring(.009,1540,.155,.011)
    ring(.011,479,.093,.026)
    dust(.006,.58,.014,.35)
    dust(.011,.32,.059,.19)
    dust(.001,.25,.011,.38)
    for(const hz of [144,178,206,231,239,251,286,292,317,342,481])
      mode(y,.021+random()*.015,hz,.032,.046,random()*6.28)
    for(let c=0;c<2;c++)for(let i=1;i<y.length;i++)y[i]=y[i]*.59+y[i-1]*.41
    voice(y,.0016,.081)
  } else if(name==='collar') {
    // The little ball inside the brass bell touches twice, with a
    // much fainter click on the way back. Felt damps the upper modes.
    for(const [t,a] of [[.002,.88],[.044,.56],[.157,.23]]) {
      dust(t,a*.76,.006,.48)
      ring(t,1364,.14*a,.031)
      ring(t,2643,.24*a,.07)
      ring(t,2696,.19*a,.083)
      ring(t,4573,.13*a,.041)
      ring(t,6498,.088*a,.024)
    }
    dust(.001,.6,.034,.18)
    ring(.008,290,.22,.018)
    voice(y,.0007,.055)
  } else if(name==='pull') {
    // The ratchet closes inside a ceramic socket. A few brass balls on
    // the loose chain bounce off the stem as the hand lets go.
    for(const [t,a] of [[.001,.81],[.013,.34],[.086,.31],[.113,.17],[.165,.09]]) {
      dust(t,.78*a,.005,.78)
      ring(t,866,a*.21,.012)
      ring(t,1761,a*.19,.006)
      ring(t,3620,a*.15,.017)
      ring(t,4311,a*.11,.011)
    }
    ring(.002,244,.11,.016)
    voice(y,.0004,.063)
  } else if(name==='ice') {
    // Thin moulded plastic, a little water and the high clack where
    // metal comes back against a cube. No sustained tuning fork tail.
    dust(.001,.46,.012,.52)
    ring(.001,324,.37,.028)
    ring(.001,543,.22,.029)
    ring(.002,934,.19,.013)
    for(const [t,a,hz] of [[.028,.81,1299],[.067,.44,1612],[.121,.58,1165],
      [.134,.29,1814],[.216,.38,1505],[.256,.18,1177],[.346,.11,1442]]){
      ring(t,hz,a*.38,.023)
      ring(t,hz*1.71,a*.3,.017)
      ring(t,hz*2.82,a*.27,.014)
      ring(t,3138,a*.091,.038)
      dust(t,a*.26,.009,.86)
    }
    voice(y,.0004,.069)
  } else if(name==='tape'||name==='stop') {
    const t=name==='stop'?.162:0
    dust(0,.47,.033,.34)
    dust(t,1.08,.016,1)
    dust(t+.011,.72,.015,1)
    dust(t+.016,1.37,.029,.32)
    for(const hz of [269,539,762,1240,2164])ring(t+.016,hz,.085,.016)
    if(!t)dust(.171,.44,.032,.33)
    voice(y,.00038,.087)
  } else if(name==='press'||name==='damp') {
    // The shoe moves first. The damper rail lands a little later.
    const down=name==='press'
    const t=down?.084:.078
    ring(.004,88,down?.214:.038,.066)
    ring(.006,128,down?.09:.012,.042)
    ring(t,94,.56,.072)
    ring(t+.008,43,.22,.189)
    ring(t+.01,132,.14,.093)
    dust(0,.17,.12,.04)
    voice(y,.006,down?.246:.184)
  } else if(name==='hammer'){
    for(const hz of [109,171,255,392])ring(.002,hz,.16,.026)
    dust(.002,1.91,.024,.19)
    voice(y,.002,.116)
  } else {
    const down=name==='pedal'
    const t=down?.012:.07
    ring(t,down?115:93,.37,.046)
    ring(t+.002,down?219:187,.2,.036)
    dust(.003,.65,.054,.45)
    dust(.069,.68,.012,.83)
    voice(y,.002,.163)
  }
  return buffer
}
