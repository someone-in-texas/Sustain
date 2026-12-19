// Rebuild the playable cartridge from the same game sources as the web
// edition. Only this invocation includes the controller hooks.
import { build } from 'vite'
import { fileURLToPath } from 'node:url'
import { join,relative } from 'node:path'
import { readFile, lstat } from 'node:fs/promises'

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
    },
  }],
})
