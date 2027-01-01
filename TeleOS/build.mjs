// Rebuild the playable cartridge from the same game sources as the web
// edition. Only this invocation includes the controller hooks.
import { build } from 'vite'
import { tsImport } from 'tsx/esm/api'
import { fileURLToPath } from 'node:url'
import { join,relative } from 'node:path'
import { readFile, lstat } from 'node:fs/promises'

const {rules}=await tsImport('./schema.ts',import.meta.url)
const root=fileURLToPath(new URL('../',import.meta.url))
const outDir=join(root,'TeleOS','play')
const adapter='import { player, contacts, menuExtras, shoulder } from "/TeleOS/controller.ts"\n'

// Fail on drift. Each seam has one owner, and the changes only exist in
// the module graph in memory. No generated files go into the web project.
const hooks={
  'src/ui/input.ts':[
    ['Array.from(navigator.getGamepads())','Array.from(player(this.host))'],
  ],
  'src/ui/surface.ts':[
    ["pad?'LB':","pad?shoulder():"],
  ],
  'src/main.ts':[
    ['export class Application {',[
      'import { openWalk, walkBook, restartWalk, windowed } from "/TeleOS/portable.ts"',
      'import { cannotOpen } from "/TeleOS/managed.ts"',
      'let managed = null, resetting = false',
      'export class Application {'
    ].join('\n')],
    ['readonly book=new Book()','readonly book=walkBook(managed)'],
    ['this.input=new Input(this)',[
      'this.input=new Input(this)',
      'managed?.checkpoint(()=>{if(this.started&&!resetting&&!this.capture())throw Error("Checkpoint unavailable")})',
      'window.addEventListener("teleos:suspend",()=>{if(this.started&&!this.dialog.open)this.open("resume")})',
      'window.addEventListener("teleos:resume",()=>{this.now=performance.now();this.input.reset(true)})'
    ].join('\n    ')],
    ['private save(){','private save(){if(managed?.waiting)return true'],
    // restartWalk already flushed the new cassette at the station. Mark
    // that checkpoint as saved when loading it, even on a slow device.
    ['return this.capture()','return resetting||this.capture()'],
    ['run(cmd:string) {','run(cmd:string) {if(managed?.waiting||resetting)return'],
    ['sync(now:number) {','sync(now:number) {if(managed?.waiting||resetting){this.now=now;return}'],
    ['private loop=()=>{','private loop=()=>{if(managed?.waiting||resetting){this.now=performance.now();requestAnimationFrame(this.loop);return}'],
    ["this.controllerRestart=page==='confirm'&&this.device==='pad'",
     "this.controllerRestart=page==='confirm'&&(this.device==='pad'||!windowed())"],
    ["if(this.book.changed()){this.open('elsewhere');return}",[
      "if(this.book.changed()){this.open('elsewhere');return}",
      "if(managed){",
      "  const next=fresh(newSeed())",
      "  resetting=true",
      "  void restartWalk(managed,next,cmd==='replace').then(ok=>{",
      "    if(!ok)return",
      "    this.latest=undefined",
      "    this.load(new Game(next,g.settings))",
      "  }).finally(()=>{resetting=false;this.input.reset(true)})",
      "  return",
      "}"
    ].join('\n      ')],
    ['new Application()','openWalk().then(store=>{managed=store;new Application()},cannotOpen)'],
    ["if(page==='pause') {","menuExtras(this,page)\n    if(page==='pause') {"],
    ['this.sound.update(this.game.sound)\n      for(const cue of this.game.drain())this.sound.cue(cue)',
     ['const frame=this.game.sound','this.sound.update(frame)','const batch=this.game.drain()',
      'contacts(this,frame,batch)','for(const cue of batch)this.sound.cue(cue)'].join('\n      ')],
  ],
}
const expected=new Set(Object.keys(hooks))
const log=await readFile(join(root,'TeleOS','log.html'),'utf8')
for(const dir of [join(root,'TeleOS'),outDir]){
  const info=await lstat(dir).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(info&&!info.isDirectory())throw Error('Expected a local cartridge directory')
}

await build({
  root,
  build:{outDir,emptyOutDir:true},
  plugins:[{
    name:'sustain-cartridge',
    enforce:'pre',
    transform(code,id) {
      const file=relative(root,id).replaceAll('\\','/')
      if(!Object.hasOwn(hooks,file))return
      for(const [from,to] of hooks[file]){
        if(code.split(from).length!==2)throw Error('Review cartridge hook in '+file+' at '+from)
        code=code.replace(from,to)
      }
      expected.delete(file)
      return {code:adapter+code,map:null}
    },
    generateBundle() {
      if(expected.size)throw Error('Missing cartridge hooks in '+[...expected].join(', '))
      this.emitFile({type:'asset',fileName:'log.html',source:log})
      this.emitFile({type:'asset',fileName:'cassette-v1.json',source:rules})
      const migration={version:1,slots:[{
        slot:1,keys:['sustain.story','sustain.first'],labels:['Walk and cassette','First recording'],
        maxBytes:768000,versions:{version:2},
      }]}
      this.emitFile({type:'asset',fileName:'teleos-save-migration.json',source:JSON.stringify(migration)+'\n'})
    },
  }],
})
