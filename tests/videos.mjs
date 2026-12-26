import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
  const page=await browser.newPage({viewport:{width:393,height:851},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  page.setDefaultTimeout(3500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const press=name=>page.getByRole('button',{name,exact:true}).click()
  const shot=async name=>{
    await page.waitForTimeout(350)
    await page.screenshot({path:'build/'+name+'.png'})
  }
  const rows=()=>page.locator('.row').count()
  const records=[
    ['Bengali Baul Songs | Folk Sessions','River Studio'],
    ['How to design a portfolio in Figma','Design Classroom'],
    ['Hindi Acoustic Mix','Evening Music'],
    ['বাংলা গান | নতুন সুর','Studio'],
    ['After Effects tutorial in Hindi','Motion Studio'],
    ['Bengali Folk Music | Village Sessions','Studio'],
    ['A day in Kolkata','Travel channel']
  ].map(([title,author],i)=>({id:'pending'+i,url:'https://www.youtube.com/watch?v=sampleClip'+i,video:'sampleClip'+i,time:100-i,title,author}))
  await page.addInitScript(records=>{
    let inbox=localStorage.getItem('library')?[]:records
    window.testImport=()=>{inbox=records;window.stashInbox()}
    let status={}
    window.StashAndroid={
      themeChoice:()=>'system',prefersDark:()=>matchMedia('(prefers-color-scheme: dark)').matches,
      autoEnabled:()=>true,openLink:()=>null,nextShare:()=>null,
      handled:()=>{window.StashAndroid.openLink=()=>null},
      read:()=>localStorage.getItem('library'),write:data=>{localStorage.setItem('library',data);return true},
      incoming:()=>JSON.stringify(inbox),ack:()=>{inbox=[];return true},
      playlistStatus:()=>JSON.stringify(status),syncPlaylist:id=>{status={id,name:'Stash',last:1000};return true},
      paste:()=>'https://www.youtube.com/playlist?list=PL123456789abcde',
      open:url=>{window.opened=url},video:id=>{window.requested=id}
    }
  },records)
  await page.goto(new URL('../build/assets/index.html',import.meta.url).href)
  await page.locator('.row').first().waitFor()
  assert.equal(await rows(),7)
  await page.evaluate(()=>window.testImport())
  assert.equal(await rows(),7)
  await page.reload()
  await press('YouTube')
  await shot('youtube-categories')
  for(const width of [320,360,393,428]){
    await page.setViewportSize({width,height:790})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width)
    assert.ok(await page.locator('header h1').evaluate(el=>el.scrollWidth<=el.clientWidth))
  }
  await page.setViewportSize({width:393,height:851})
  await press('Music')
  assert.equal(await rows(),4)
  await press('Baul')
  assert.equal(await rows(),1)
  await press('Bengali')
  assert.equal(await rows(),3)
  await press('Tutorials')
  assert.equal(await rows(),2)
  await press('Hindi')
  assert.equal(await rows(),1)
  await page.locator('.open').first().click()
  assert.match(await page.evaluate(()=>window.opened),/sampleClip4/)
  await press('All')
  await page.getByRole('searchbox').fill('boul song')
  assert.equal(await rows(),1)
  await press('Clear search')
  await page.emulateMedia({colorScheme:'dark'})
  await page.evaluate(()=>window.stashAppearance())
  await press('Music')
  await shot('youtube-music-dark')
  await press('All')
  await press('Options for Hindi Acoustic Mix')
  await press('Video categories')
  await shot('youtube-review')
  await page.locator('#category-kind').selectOption('tutorial')
  await page.locator('#category-language').selectOption('bn')
  await press('Save categories')
  await page.reload()
  await press('YouTube')
  await press('Tutorials')
  await press('Bengali')
  assert.equal(await rows(),1)
  assert.match(await page.locator('.row').innerText(),/Hindi Acoustic Mix/)
  await press('Link playlist')
  await shot('youtube-link')
  const panel=page.getByRole('dialog')
  await panel.locator('#playlist-url').fill('https://www.youtube.com/playlist?list=LL')
  await panel.getByRole('button',{name:'Link playlist'}).click()
  await panel.getByRole('alert').waitFor()
  await panel.getByRole('button',{name:'Paste'}).click()
  await panel.getByRole('button',{name:'Link playlist'}).click()
  await panel.getByRole('button',{name:'Sync now'}).waitFor()
  await press('Close')
  await press('Back to library')
  await page.locator('.folder').filter({hasText:'Music'}).click()
  await press('Baul')
  assert.equal(await rows(),1)
  await press('Back to library')
  await press('YouTube')
  await press('Paste link')
  await page.getByRole('button',{name:'Edit',exact:true}).waitFor()
  await page.reload()
  await page.locator('.row').first().waitFor()
  assert.equal(await rows(),8)
  await page.evaluate(()=>{
    window.StashAndroid.openLink=()=>JSON.stringify({url:'https://youtu.be/sampleClip8',stamp:'123'})
    window.StashAndroid.handled=()=>{window.StashAndroid.openLink=()=>null}
    window.stashAuto()
  })
  await page.waitForFunction(()=>window.requested==='sampleClip8')
  await page.evaluate(()=>{
    window.stashVideo('sampleClip8',{})
    window.requested=null
    window.stashVisit()
  })
  await page.waitForFunction(()=>window.requested==='sampleClip8')
  await page.evaluate(()=>window.stashVideo('sampleClip8',{title:'বাংলা বাউল গান',author:'Folk Studio'}))
  await page.getByText('বাংলা বাউল গান',{exact:true}).first().waitFor()
  await page.reload()
  await press('YouTube')
  await press('Music')
  await press('Baul')
  assert.equal(await rows(),2)
  assert.match(await page.locator('.row').first().innerText(),/বাংলা বাউল গান/)
  await press('Back to library')
  await page.evaluate(()=>{
    const queued=[{id:'send1',url:'https://example.org/notes',hint:'Reading notes',time:2000}]
    window.StashAndroid.incoming=()=>JSON.stringify(queued)
    window.StashAndroid.ack=()=>{queued.pop();return true}
    window.stashInbox()
  })
  await page.getByText('Reading notes',{exact:true}).waitFor()
  await page.evaluate(()=>{
    window.StashAndroid.openLink=()=>JSON.stringify({url:'https://www.youtube.com/playlist?list=PLanotherabcde',stamp:'456'})
    window.stashAuto()
  })
  await page.getByRole('dialog',{name:'Link this playlist?'}).waitFor()
  await shot('youtube-quick-setup')
  await press('Undo save')
  await page.evaluate(()=>{
    let item=JSON.stringify({text:'https://www.youtube.com/playlist?list=PLanotherabcde',title:'My playlist'})
    window.StashAndroid.nextShare=()=>{const next=item;item=null;return next}
    window.stashReceive()
  })
  await page.getByRole('dialog',{name:'Link this playlist?'}).waitFor()
  await press('Link playlist')
  await page.getByRole('button',{name:'Playlist sync',exact:true}).waitFor()
  assert.equal(await page.evaluate(()=>JSON.parse(window.StashAndroid.playlistStatus()).id),'PLanotherabcde')
  assert.deepEqual(errors,[])
  console.log('Video interface passed. Sync handoff, deduplication, library, filters, search, overrides, restart, link opening, playlist setup, light/dark and small screens.')
}finally{await browser.close()}
