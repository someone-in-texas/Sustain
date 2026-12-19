/** Portrait keeps the full width of the playing field. Carry the valley
 * past its edges, under the controls. This is a single still per size. */
export function portraitMatte(host:HTMLElement) {
  const art=document.createElement('canvas')
  const matte=document.createElement('div')
  matte.id='matte'
  matte.setAttribute('aria-hidden','true')
  host.prepend(matte)
  const redraw=()=>{
    const {clientWidth:w,clientHeight:h}=host
    if(!w || h<w || h<510) return
    const W=320, H=Math.ceil(h*W/w)
    if(art.width===W&&art.height===H)return
    art.width=W
    art.height=H
    const c=art.getContext('2d')!
    let n=1997
    const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>10)/4194304
    const sky=c.createLinearGradient(0,0,0,H)
    sky.addColorStop(0,'#0e0c21')
    sky.addColorStop(.33,'#202049')
    sky.addColorStop(.57,'#281a38')
    sky.addColorStop(.77,'#31203e')
    sky.addColorStop(1,'#110b1f')
    c.fillStyle=sky;c.fillRect(0,0,W,H)
    for (let i=0;i<W*H*.003;i++){
      const x=Math.floor(rand()*W),y=Math.floor(rand()*H)
      c.globalAlpha=.06+rand()**4*.53
      c.fillStyle=i%4?'#a7b9ff':'#ffd5a8'
      c.fillRect(x,y,1,1)
      if(i%31===0){
        c.globalAlpha*=.19
        c.fillRect(x-1,y,3,1)
        c.fillRect(x,y-1,1,3)
      }
    }
    c.globalAlpha=1
    const lit=c.createRadialGradient(205,H*.7,1,205,H*.7,168)
    lit.addColorStop(0,'#db6c582c')
    lit.addColorStop(1,'#bc584600')
    c.fillStyle=lit;c.fillRect(0,H*.4,W,H*.6)
    const fir=(x:number,y:number,h:number)=>{
      c.fillRect(x,y-h,1,h)
      for(let j=2;j<h-1;j++) {
        const length=Math.round((.12+rand()*.1)*j)
        if(rand()<.92)c.fillRect(x-length,y-h+j,length,1)
        if(rand()<.92)c.fillRect(x,y-h+j,length+1,1)
      }
    }
    for(let d=0;d<3;d++) {
      for(let x=0;x<W;x++) {
        const ridge=10*Math.sin(.021*x+2*d)+4*Math.sin(.066*x+d)+2*Math.sin(.18*x)
        const valley=(Math.abs(x-202)/204)**1.3
        const y=H-Math.round(Math.min(H*.145,95)+36*valley+ridge+3*rand()-d*22)
        c.fillStyle=['#21172f','#160f25','#0f0c1d'][d]
        c.fillRect(x,y,1,H)
        if(d===0&&rand()<.31)fir(x,y,1+Math.ceil(rand()*5))
        if(d===1&&rand()<.16)fir(x,y,4+Math.ceil(rand()*15))
        if(d===2&&rand()<.082)fir(x,y,9+Math.ceil((.42+valley)*rand()*52))
        if(d===0&&rand()<.042) {
          c.fillStyle=rand()<.6?'#e79862':'#cf695b'
          c.fillRect(x,y+7+Math.floor(rand()*4),1,1)
        }
      }
    }
    matte.style.backgroundImage='url('+art.toDataURL()+')'
  }
  new ResizeObserver(redraw).observe(host)
  redraw()
}
