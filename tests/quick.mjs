import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
  const page=await browser.newPage({viewport:{width:393,height:851},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  page.setDefaultTimeout(3500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const press=name=>page.getByRole('button',{name,exact:true}).click()
  const rows=()=>page.locator('.row').count()
  const links=[
    ['https://www.amazon.in/dp/B0','Wireless keyboard'],['https://www.flipkart.com/p/1','Desk lamp'],
    ['https://github.com/a/stash','Stash source'],['https://dribbble.com/shots/1','Mobile app concept'],
    ['https://www.ndtv.com/india','Morning headlines'],['https://example.org/notes','Reading notes'],
    ['https://www.youtube.com/watch?v=sampleClip1','A day in Kolkata'],['https://chatgpt.com/','ChatGPT']
  ].map(([url,title],i)=>({id:'link'+i,url,title,time:100-i,star:false,manual:'',hint:'',author:'',fetched:''}))
  await page.addInitScript(links=>{
    window.StashAndroid={
      themeChoice:()=>'system',prefersDark:()=>false,autoEnabled:()=>true,openLink:()=>null,nextShare:()=>null,
      read:()=>localStorage.getItem('library')||JSON.stringify({version:1,links,folders:[{id:'custom1',name:'Later',color:4}],sort:'recent',lookup:true}),
      write:data=>{localStorage.setItem('library',data);return true},
      incoming:()=>'[]',ack:()=>true,playlistStatus:()=>'{}',video:()=>{},open:url=>{window.opened=url},
      copy:url=>{window.copied=url},quickOptions:raw=>{window.options=JSON.parse(raw)}
    }
  },links)
  await page.goto(new URL('../build/assets/index.html',import.meta.url).href)
  await page.locator('.row').first().waitFor()
  assert.deepEqual(await page.evaluate(()=>window.options.folders.map(f=>f.name)),['Music','Websites','AI','Effects','Later'])
  assert.equal(await page.evaluate(()=>window.options.lookup),true)
  await press('Copy Wireless keyboard')
  assert.equal(await page.evaluate(()=>window.copied),links[0].url)
  assert.equal(await page.evaluate(()=>window.opened),undefined)
  await page.getByText('Link copied',{exact:true}).waitFor()
  await page.locator('.folder').filter({hasText:'Websites'}).click()
  assert.equal(await rows(),7)
  await page.waitForTimeout(3400)
  await page.screenshot({path:'build/websites.png'})
  for(const width of [320,360,393,428]){
    await page.setViewportSize({width,height:790})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width)
    if(width===320)await page.screenshot({path:'build/websites-320.png'})
  }
  const tag=name=>page.locator('.video-tags button').filter({hasText:name}).click()
  await tag('Shopping')
  assert.equal(await rows(),2)
  await tag('Coding')
  assert.equal(await rows(),1)
  await press('Options for Stash source')
  await press('Website category')
  await page.waitForTimeout(350)
  await page.screenshot({path:'build/website-category.png'})
  await page.getByRole('dialog').getByRole('button',{name:'Design',exact:true}).click()
  await page.getByText('No matching links',{exact:true}).waitFor()
  await press('Clear filters')
  await tag('Design')
  assert.equal(await rows(),2)
  await page.reload()
  await page.getByRole('searchbox').fill('shopping')
  assert.equal(await rows(),2)
  // The packaged popup rules must load as a plain script, the way Android evaluates them.
  await page.goto('about:blank')
  await page.evaluate(fs.readFileSync('build/assets/quick.js','utf8')+';0')
  const found=await page.evaluate('StashQuick.sort({"url":"https://gsap.com/docs/","hint":"GSAP docs","title":"","author":""})')
  assert.deepEqual(found,{folder:'fx',title:'GSAP docs',video:''})
  assert.deepEqual(errors,[])
  console.log('Quick actions passed. One-tap copy, website categories, manual category, search, restart, popup folders and popup rules.')
}finally{await browser.close()}
