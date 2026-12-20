import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1', strictPort: true,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem,key}', '**/.git/**'] },
  },
  // Cache the landscape, camera and score separately. Preload all
  // executable code so a walk can continue through a network drop.
  build: { target: 'es2022', sourcemap: false, rolldownOptions: {
    output:{codeSplitting:{groups:[
      {name:'camera',test:/node_modules\/three\//},
      {name:'sound',test:/src\/audio\//},
      {name:'landscape',test:/src\/(view\/time\/(space|earth)\.ts|art\/(trail|valley)(\/|\.ts)|game\/map\.ts)/},
    ]}}
  } },
})
