import fs from 'node:fs'
import {build} from 'esbuild'
import './art.mjs'
const js=await build({entryPoints:['src/ui.jsx'],bundle:true,format:'iife',minify:true,legalComments:'none',write:false,target:'chrome80',define:{'process.env.NODE_ENV':'"production"'}})
const font=fs.readFileSync('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','base64')
const css=fs.readFileSync('src/styles.css','utf8').replace('FONTDATA',font)
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#ffffff"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; font-src data:; img-src data:; base-uri \'none\'; form-action \'none\'"><title>Stash</title><style>'+css+'</style></head><body><div id="app"></div><script>'+js.outputFiles[0].text.replace(/<\/script/ig,'<\\/script')+'</script></body></html>'
fs.mkdirSync('build/assets',{recursive:true})
fs.writeFileSync('build/assets/index.html',html)
await build({entryPoints:['src/quick.mjs'],bundle:true,format:'iife',globalName:'StashQuick',minify:true,legalComments:'none',outfile:'build/assets/quick.js',target:'chrome80'})
const licenses=['react/LICENSE','react-dom/LICENSE','scheduler/LICENSE','lucide-react/LICENSE','@fontsource-variable/dm-sans/LICENSE'].map(f=>f+'\n\n'+fs.readFileSync('node_modules/'+f,'utf8')).join('\n\n')
fs.writeFileSync('build/assets/NOTICE.txt',licenses)
