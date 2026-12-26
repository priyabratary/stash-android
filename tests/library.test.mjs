import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,extract,autoAddress,key,videoId,classify,display,folderId,readBackup} from '../src/library.mjs'
const short='https://youtu.be/jNQXAC9IVRw?si=abc'
const video='https://www.youtube.com/watch?v=jNQXAC9IVRw'
test('auto-save accepts a single Chrome URL, preserving query parameters and fragments',()=>{
  assert.equal(autoAddress('  HTTPS://EXAMPLE.org/a?item=2&cat=3#notes\n'),'https://example.org/a?item=2&cat=3#notes')
  assert.equal(autoAddress(short),short)
  assert.equal(autoAddress('http://example.com'),'http://example.com/')
  assert.equal(classify(autoAddress('https://chatgpt.com/')),'ai')
  assert.equal(classify(autoAddress('https://gsap.com/docs/')),'fx')
})
test('auto-save ignores ordinary text, mixed content, non-web URLs and common sensitive links',()=>{
  for(const s of [null,'','note','example.com','look at https://example.com',short+' '+video,
      'ftp://example.com','https:///example.com','https://example.org/a"b','https://user:pass@example.com/',
      'https://example.org/?access_token=secret','https://example.org/#id_token=abc',
      'https://example.org/callback?code=123','https://example.org/reset-password/abc',
      'https://example.org/?%74oken=abc', 'https://example.org/'+'a'.repeat(12000)]){
    assert.equal(autoAddress(s),null)
  }
})
test('extract links from shares, ordinary web addresses, or a title with a link',()=>{
  assert.deepEqual(extract('Figma Community https://www.figma.com/community'),{title:'Figma Community',url:'https://www.figma.com/community'})
  assert.equal(extract('open.spotify.com/track/35')?.url,'https://open.spotify.com/track/35')
  assert.equal(extract('Check this out: (https://example.org/a?x=2#one).').url,'https://example.org/a?x=2#one')
  assert.equal(extract('https://example.com/a_(foo)').url,'https://example.com/a_(foo)')
  assert.equal(extract('https://example.com/','My first link').title,'My first link')
  assert.equal(extract('https://example.com/a?q=AI%20tools&x=1#top').url,'https://example.com/a?q=AI%20tools&x=1#top')
})
test('invalid input never becomes a local or executable destination',()=>{
  for(const raw of ['','javascript:alert(1)','file:///invalid','data:text/html,x','bad input','ftp://example.com','https://foo@example.com','https://example.com\\bad',null]) assert.equal(extract(raw),null)
})
test('deduplicate YouTube shares and preserve intentional time offsets, fragments, query data',()=>{
  assert.equal(key(short),key(video+'&feature=shared'))
  assert.equal(key(short),key('https://youtube.com/shorts/jNQXAC9IVRw'))
  assert.notEqual(key(short),key(video+'&t=180'))
  assert.equal(key('https://example.com/?utm_source=demo&a=2'),key('https://example.com/?a=2'))
  assert.notEqual(key('https://example.com/#page'),key('https://example.com/'))
  assert.equal(videoId(short),'jNQXAC9IVRw')
  assert.equal(videoId('https://notyoutube.com/watch?v=jNQXAC9IVRw'),'')
})
test('title-aware classification, including offline YouTube fallback',()=>{
  for(const [url,title,expected] of [
    [short,'','web'],[short,'Me at the zoo','web'],[short,'Learn ChatGPT','ai'],
    [video,'June Sun (Official Music Video)','music'],[video,'Motion graphics tutorial','fx'],
    ['https://music.youtube.com/','', 'music'],['https://open.spotify.com/track/abc','', 'music'],
    ['https://soundcloud.com/user','', 'music'],['https://chatgpt.com/','', 'ai'],
    ['https://gemini.google.com/','', 'ai'],['https://product.ai/','', 'ai'],
    ['https://github.com/user/ai-tools','', 'ai'],['https://lottiefiles.com/','', 'fx'],
    ['https://example.org/css/hover-effects/','', 'fx'],['https://example.org/songs/abc','', 'music'],
    ['https://www.figma.com/','', 'web'],['https://youtube.com/','', 'web'],
    ['https://example.com/?tag=effects','', 'web']
  ]) assert.equal(classify(url,title),expected,url+' '+title)
  assert.equal(classify(short,'Moonlight','Artist - Topic'),'music')
})
test('user choices take priority when metadata arrives later',()=>{
  const link={url:short,title:'My favorite',hint:'Video',fetched:'AI tools',manual:'fx'}
  assert.equal(folderId(link),'fx')
  assert.equal(display(link),'My favorite')
  assert.equal(display({...link,title:''}),'AI tools')
  assert.equal(folderId({...link,title:'',manual:''}),'ai')
})
test('backups retain custom folders and settings, malformed records do not replace the library',()=>{
  const db=empty()
  db.folders.push({id:'custom1',name:'Resources',color:4})
  db.links.push({id:'test1',title:'Music',url:short,time:10,manual:'custom1',star:true,author:'',hint:'',fetched:''})
  db.lookup=false
  const restore=obj=>readBackup(JSON.stringify(obj))
  assert.deepEqual(restore(db),db)
  for(const invalid of [{...db,version:0},{...db,folders:[]},{...db,links:[...db.links,...db.links]},{...db,links:[{id:'abcde',time:1}]},{...db,links:[{id:'abcde',time:1,url:'file:///index.html'}]}]) assert.throws(()=>restore(invalid))
})

import {playlistId,mergeInbox} from '../src/library.mjs'
test('no-account playlist input accepts playlist links and rejects private or unrelated addresses',()=>{
 const id='PL123456789abcde'
 for(const raw of ['https://www.youtube.com/playlist?list='+id+'&si=abc','music.youtube.com/playlist?list='+id,'https://youtu.be/test?list='+id])assert.equal(playlistId(raw),id)
 for(const raw of ['https://youtube.com/playlist?list=LL','https://youtube.com/playlist?list=WL','https://example.org/?list='+id,'https://youtube.com/playlist?list=PL4','https://youtube.com/watch?v=foo',''])assert.equal(playlistId(raw),'')
})
test('batch import preserves a manual bookmark, filters duplicates and sorts new playlist and Chrome links',()=>{
 let db=empty()
 db.links=[{id:'saved',time:1,title:'My title',manual:'ai',star:true,url:short}]
 const incoming=[
   {video:'jNQXAC9IVRw',time:2,url:video,title:'New name'},
   {video:'abcdefghijkl'.slice(0,11),time:3,url:'https://www.youtube.com/watch?v=abcdefghijk',title:'Acoustic session',author:'Some band'},
   {url:'https://lottiefiles.com',time:5},
   {url:'https://lottiefiles.com/?utm_source=test',time:6},
   {url:'https://example.org/article',time:7},
   {url:'file:///file',time:8}
 ]
 const result=mergeInbox(db,incoming)
 assert.equal(result.links.length,4)
 assert.deepEqual(result.links.map(folderId),['music','fx','web','ai'])
 assert.equal(result.links[3],db.links[0])
 assert.equal(mergeInbox(result,incoming),result)
 const backup=readBackup(JSON.stringify(result))
 assert.equal(backup.links[0].fetched,'Acoustic session')
 assert.equal(backup.links[3].title,'My title')
 assert.equal(backup.links[3].star,true)
})
test('ordinary titles with dashes or emoji stay out of Music',()=>{
 assert.equal(classify(short,'Science – The Future of Space'),'web')
 assert.equal(classify(short,'The World 🍔'),'web')
 assert.equal(classify(short,'Night sky 🎵'),'music')
})

import {videoInfo,videoLabels,videoSearch,videoMatches} from '../src/video.mjs'
test('a song can match both a language and a musical style',()=>{
  for(const [title,language,style] of [
    ['New Bengali Song | Official Audio','bn','other'],
    ['Bangla Baul Gaan','bn','baul'],
    ['Bengali Boul Song','bn','baul'],
    ['নতুন বাউল গান','bn','baul'],
    ['বাংলা লোকগীতি','bn','folk'],
    ['Rabindra Sangeet','bn','rabindra'],
    ['রবীন্দ্রসঙ্গীত','bn','rabindra'],
    ['Hindi Songs | Official Music Video','hi','other'],
    ['हिंदी गाना','hi','other'],
    ['नया गीत','hi','other'],
    ['Marathi गीत','other','other']
  ]){
    const l={url:short,fetched:title}
    assert.deepEqual(videoInfo(l),{kind:'music',language,style},title)
    assert.equal(folderId(l),'music',title)
  }
  const v=videoInfo({url:short,hint:'নতুন বাউল গান'})
  assert.deepEqual(videoLabels(v),['Music','Bengali','Baul'])
  assert.ok(['bn','baul','folk'].every(t=>videoMatches(v,t)))
  assert.match(videoSearch(v),/boul/)
  assert.equal(videoInfo({url:short,title:'সন্ধ্যা',author:'Music Studio'}).kind,'music')
})
test('tutorials take priority over musical and language clues',()=>{
  for(const title of ['Hindi guitar lesson', 'How to mix a song', 'Baul tutorial in Bengali',
    'বাউল গান শিখুন', 'বাংলা টিউটোরিয়াল', 'টিউটোরিয়াল', 'गिटार बजाना सीखें','वीडियो कैसे बनाएं','Music production for beginners']){
    const l={url:short,title,author:'Example Music'}
    assert.equal(videoInfo(l).kind,'tutorial',title)
    assert.equal(videoInfo(l).style,'other',title)
    assert.notEqual(folderId(l),'music',title)
  }
  assert.equal(videoInfo({title:'Bangla news',url:short}).kind,'other')
  assert.equal(videoInfo({title:'Interview with a Baul singer',url:short}).kind,'other')
  assert.equal(videoInfo({url:short}).kind,'other')
  assert.equal(videoInfo({url:short,title:'A short film in Hindi'}).language,'hi')
  assert.equal(videoInfo({url:short,title:'Happy days',author:'Artist - Topic'}).kind,'music')
})
test('playlist enrichment updates earlier saves while respecting user categories and folders',()=>{
  const entry={url:video,video:'jNQXAC9IVRw',time:100,title:'Bengali Baul Song',author:'Studio'}
  const old={...empty(),links:[{id:'saved123',url:short,time:7,manual:'fx',star:true}]}
  const next=mergeInbox(old,[entry,entry])
  assert.equal(next.links.length,1)
  assert.equal(next.links[0].star,true)
  assert.equal(next.links[0].time,7)
  assert.equal(videoInfo(next.links[0]).style,'baul')
  assert.equal(folderId(next.links[0]),'fx')
  assert.equal(mergeInbox(next,[entry]),next)
  next.links[0].categories={kind:'tutorial',language:'hi',style:'unknown',invalid:'bad'}
  const restored=readBackup(JSON.stringify(next)).links[0]
  assert.deepEqual(restored.categories,{kind:'tutorial',language:'hi'})
  assert.deepEqual(videoInfo(restored),{kind:'tutorial',style:'other',language:'hi'})
  assert.equal(folderId(restored),'fx')
})

import {siteType} from '../src/site.mjs'
import {sort as quickSort} from '../src/quick.mjs'
test('everyday phrases on web pages do not land in Music, Effects or AI',()=>{
  for(const [url,title] of [
    ['https://shop.example/order-track?id=1','Track your package'],['https://jobs.example/cover-letter','How to write a cover letter'],
    ['https://health.example/side-effects-of-ibuprofen','Side effects of ibuprofen'],['https://wiki.example/Claude_Monet','Claude Monet'],
    ['https://shop.example/headphone-audio','Audio headphones'],['https://homes.example/1200-sq-ft','1200 sq ft plot'],
    ['https://food.example/cake-mix','Best cake mix'],['https://stars.example/gemini','Gemini horoscope today'],
    ['https://science.example/greenhouse-effect','The greenhouse effect explained']
  ])assert.equal(classify(url,title),'web',title)
  for(const [title,folder] of [['CSS hover effect button','fx'],['Glow effects pack','fx'],['Claude tips','ai'],['Gemini prompts','ai'],['Tumi Robe Nirobe lyrics','music']])
    assert.equal(classify('https://blog.example/post',title),folder,title)
  assert.equal(classify('https://www.kimi.com/'),'ai')
  assert.equal(classify(short,'10 side effects of coffee'),'web')
  assert.equal(classify(short,'Glitch effect in Premiere Pro'),'fx')
})
test('website categories use the site first, then the title, and respect a manual choice',()=>{
  for(const [url,hint,type] of [
    ['https://www.amazon.in/dp/B0','', 'shop'],['https://www.amazon.co.uk/dp/B0','', 'shop'],['https://amzn.in/d/abc','', 'shop'],
    ['https://notamazon.in/','', 'other'],['https://fonts.google.com/','', 'design'],['https://news.google.com/','', 'news'],
    ['https://www.google.com/','', 'other'],['https://github.com/a/b','', 'code'],['https://bn.wikipedia.org/wiki/x','', 'learn'],
    ['https://x.com/a','', 'social'],['https://netflix.com/','', 'video'],[short,'', 'video'],
    ['https://unknown.example/post','React API documentation','code'],['https://unknown.example/a','আজকের খবর','news'],['https://unknown.example/','', 'other']
  ])assert.equal(siteType({url,hint}),type,url+' '+hint)
  const link={id:'abcd1',time:1,url:'https://github.com/a/b',site:'design'}
  assert.equal(siteType(link),'design')
  assert.equal(siteType({...link,site:'toString'}),'code')
  const stored=links=>readBackup(JSON.stringify({...empty(),links})).links[0]
  assert.equal(stored([link]).site,'design')
  assert.equal('site' in stored([{...link,site:'bad'}]),false)
})
test('a folder chosen on the save popup applies to new, repeated and already saved links',()=>{
  const db=empty()
  db.folders.push({id:'custom1',name:'Later',color:4})
  db.links=[{id:'saved',time:1,url:'https://example.org/a',manual:'',title:'Mine',star:true}]
  const next=mergeInbox(db,[
    {url:short,time:5,folder:'custom1',title:'Baul song',author:'Studio'},
    {url:'https://example.org/a',time:6,folder:'ai'},
    {url:'https://example.org/b',time:7,folder:'missing'},
    {url:'https://example.org/c',time:8},
    {url:'https://example.org/c?utm_source=x',time:9,folder:'fx'}
  ])
  assert.deepEqual(next.links.map(folderId),['custom1','web','fx','ai'])
  assert.equal(next.links[0].fetched,'Baul song')
  assert.deepEqual({title:next.links[3].title,star:next.links[3].star,id:next.links[3].id},{title:'Mine',star:true,id:'saved'})
  assert.equal(mergeInbox(next,[{url:'https://example.org/a',time:9,folder:'ai'}]),next)
})
test('the save popup suggests the same folder as the library',()=>{
  assert.deepEqual(quickSort({url:'https://chatgpt.com/'}),{folder:'ai',title:'ChatGPT',video:''})
  assert.deepEqual(quickSort({url:short,hint:'Watch "Kesariya" on YouTube'}),{folder:'web',title:'Kesariya',video:'jNQXAC9IVRw'})
  assert.deepEqual(quickSort({url:short,hint:'Kesariya',title:'Kesariya',author:'Sony Music India'}),{folder:'music',title:'Kesariya',video:'jNQXAC9IVRw'})
  assert.equal(quickSort({url:'nope'}),null)
})
