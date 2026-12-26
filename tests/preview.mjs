import {chromium} from 'playwright-core'
import {empty,uid} from '../src/library.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
try{
const phone=await browser.newPage({viewport:{width:393,height:851},deviceScaleFactor:2,isMobile:true,hasTouch:true})
phone.on('pageerror',e=>console.error(e))
phone.on('console',m=>console.log(m.text()))
await phone.goto(new URL('../build/assets/index.html',import.meta.url).href)
await phone.evaluate(()=>document.fonts.ready)
let pic=async name=>{await phone.waitForTimeout(300);await phone.screenshot({path:'build/'+name+'.png',scale:'css'})}
await pic('empty')
const samples=[
 ['YouTube Music','https://music.youtube.com/'],
 ['Claude','https://claude.ai/'],
 ['Figma Community','https://www.figma.com/community'],
 ['LottieFiles – Motion library','https://lottiefiles.com/'],
 ['Spotify','https://open.spotify.com/'],
 ['GitHub','https://github.com/']]
const db=empty()
db.links=samples.map(([title,url],i)=>({title,url,id:uid(),time:Date.now()-i*600000}))
await phone.evaluate(data=>localStorage.setItem('stash.library.v1',JSON.stringify(data)),db)
await phone.reload()
await pic('populated')
await phone.getByRole('button',{name:'Add link'}).click()
await phone.locator('#address').fill('https://music.youtube.com/')
await pic('form')
await phone.getByRole('button',{name:'Close'}).click()
for (let [width,height] of [[320,640],[360,740],[412,915],[768,980]]) {
await phone.setViewportSize({width,height})
await pic('size'+width)
}
}finally{await browser.close()}
