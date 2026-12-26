import {videoInfo,cleanCategories} from './video.mjs'
import {siteTypes} from './site.mjs'
export const baseFolders = [
  { id: 'music', name: 'Music', color: 0 },
  { id: 'web', name: 'Websites', color: 1 },
  { id: 'ai', name: 'AI', color: 2 },
  { id: 'fx', name: 'Effects', color: 3 }
]
export const empty = () => ({version: 1, links: [], folders: [], sort: 'recent', lookup: true})
export const foldersOf = data => [...baseFolders, ...data.folders]
export const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('')
export const hostOf = address => new URL(address).hostname.replace(/^www\./i,'')
const is = (hostname, domains) => domains.split(' ').some(d => hostname === d || hostname.endsWith('.' + d))
const yt = h => is(h, 'youtube.com youtube-nocookie.com youtu.be')
export function videoId(address) {
  if (!address) return ''
  const u = new URL(address)
  if (!yt(u.hostname)) return ''
  const parts = u.pathname.split('/').filter(Boolean)
  const id = is(u.hostname, 'youtu.be') ? parts[0] : ['embed','shorts','live','v'].includes(parts[0]) ? parts[1] : u.searchParams.get('v')
  return /^[\w-]{11}$/.test(id||'') ? id : ''
}
// Keep the original destination (including time codes and fragments) for opening.
// Only the comparison key drops known analytics parameters and normalizes video URLs.
export function key(address) {
  const u = new URL(address)
  const v = videoId(address)
  if (v) {
    u.hostname = 'www.youtube.com'
    u.pathname = '/watch'
    u.searchParams.set('v',v)
    if(u.searchParams.get('feature') === 'shared') u.searchParams.delete('feature')
  }
  for(const k of [...u.searchParams.keys()]) if (/^(utm_.+|fbclid|gclid|igshid)$/i.test(k)||(yt(u.hostname)&&k==='si')) u.searchParams.delete(k)
  u.searchParams.sort()
  return u.href
}
// Automatic imports require one complete web address. Explicit shares and Paste
// can still extract a URL from a longer message.
export function autoAddress(text) {
  if(typeof text!=='string' || text.length>12000)return null
  const s=text.trim()
  if(!/^https?:\/\/[^/?#]+/i.test(s) || /[\s<>"\\\u0000-\u001f\u007f\u200b]/u.test(s))return null
  const url=extract(s)?.url
  if(!url)return null
  const u=new URL(url)
  // Avoid common sign-in and recovery links, even if the sender didn't flag the clip.
  if(/\/(?:reset[-_]?password|password[-_/]reset|magic[-_]?link)(?:\/|$)/i.test(u.pathname))return null
  const fragment=u.hash.slice(1).split('?').pop()
  for(const name of [...u.searchParams.keys(),...new URLSearchParams(fragment).keys()]){
    if(/^(?:(?:(?:access|id|auth|refresh|reset|session)[_-]?)?token|password|passwd|otp|api[_-]?key|x-amz-signature)$/i.test(name))return null
    if(/^code$/i.test(name) && (u.searchParams.has('state') || /auth|login|callback|verify|reset/i.test(u.pathname)))return null
  }
  return url
}
export function extract(text, subject='') {
  if (typeof text !== 'string' || text.length>64000) return null
  const s = text.trim()
  const match = s.match(/https?:\/\/[^\s<>"\u200B]+/i) || s.match(/(?:^|\s)((?:[\p{L}\d_-]+\.)+[\p{L}]{2,}(?::\d+)?(?:[/?#][^\s<>"]*)?)/u)
  if (!match) return null
  let raw = match[1] || match[0]
  const surrounding = s.replace(raw, '').trim()
  if (surrounding) {
    raw = raw.replace(/[.,;!]+$/, '')
    if (raw.endsWith(')') && !raw.includes('(')) raw = raw.slice(0,-1)
    if (raw.endsWith(']') && !raw.includes('[')) raw = raw.slice(0,-1)
  }
  if (raw.length>12000 || /[\\\u0000-\u001f]/.test(raw)) return null
  try {
    const u = new URL(/^https?:/i.test(raw) ? raw : 'https://' + raw)
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || !u.hostname) return null
    let title = (subject || surrounding).replace(/\s+/g,' ').trim().replace(/^watch\s+["“](.+)["”]\s+on youtube$/i,'$1').replace(/^[\s"“]+|[\s"”:\-–—|]+$/g,'').slice(0,180)
    if (/^((check (this|it) out|watch|look|share|link|youtube|shared link|watch this video)( on youtube)?[!.:]?|https?:.*)$/i.test(title) || /https?:\/\//i.test(title)) title = ''
    return {url:u.href, title}
  } catch { return null }
}
const music = 'music.youtube.com music.apple.com itunes.apple.com soundcloud.com spotify.com spotify.link spoti.fi bandcamp.com deezer.com tidal.com music.amazon.com audiomack.com anghami.com jiosaavn.com saavn.com gaana.com wynk.in shazam.com mixcloud.com boomy.com song.link beatport.com last.fm pandora.com genius.com qobuz.com'
const ai = 'chatgpt.com chat.com openai.com chat.openai.com bard.google.com gemini.google.com deepmind.google ai.google.dev aistudio.google.com notebooklm.google.com labs.google anthropic.com claude.com huggingface.co perplexity.ai perplexity.com midjourney.com copilot.microsoft.com grok.com deepseek.com poe.com replicate.com cursor.com ollama.com runwayml.com elevenlabs.io mistral.ai stability.ai v0.dev v0.app lovable.dev bolt.new sora.com suno.com together.xyz openrouter.ai kimi.com manus.im klingai.com pika.art gamma.app civitai.com groq.com heygen.com synthesia.io udio.com windsurf.com langchain.com futurepedia.io theresanaiforthat.com'
const effects = 'lottiefiles.com lottie.host motionarray.com videohive.net rive.app gsap.com motion.dev mixkit.co motionbro.net aescripts.com reactbits.dev animista.net hover.dev spline.design spline.tools codrops.com tympanus.net framer.university ui.aceternity.com magicui.design motion-primitives.com shaders.com shadertoy.com animejs.com unicorn.studio videocopilot.net productioncrate.com'
// Everyday phrases such as "side effects", "order track" or "cover letter" must not pick a folder.
const effectTools=/\b(after effects?|vfx|sfx|motion (graphics?|design)|gsap|shaders?|animations?|lottie|keyframes?|parallax|framer motion|hover interactions?|(css|page|view|video|scroll|text|seamless|smooth|premiere( pro)?|capcut) transitions?|(lightroom|premiere( pro)?|video|colou?r|capcut|alight motion) presets?)\b/
const visualEffect=/\b(hover|text|scroll|cursor|css|button|glitch|blur|image|mouse|light|glow|particle|visual|sound|video|photo|webgl|3d|neon|smoke|fire|water|ripple|glass|reveal|typing|zoom|premiere|capcut|photoshop)( \w+)? effects?\b/
const effectWord=/\beffects?\b/
const everydayEffect=/\b(side|greenhouse|domino|butterfly|mandela|placebo|doppler|network|health|harmful|negative|positive|adverse|long term|ill|bad|cause and|causes and|in|into|take|took|no) effects?\b|\beffects? (of|on (your|the|our|health|body|brain|skin|climate|children|humans?|environment|society))\b/
function isEffect(words) {
  return effectTools.test(words) || visualEffect.test(words) || (effectWord.test(words) && !everydayEffect.test(words))
}
const aiWord=/\b(ai|llm[s]?|chat ?gpt|gpt\d?|artificial intelligence|machine learning|deep learning|openai|prompt engineering|midjourney|stable diffusion|neural networks?|deepseek)\b/
function isAI(words) {
  return aiWord.test(words) ||
    (/\bclaude\b/.test(words) && !/\bjean claude\b|\bclaude (monet|debussy|van|juncker|makelele|giroux|shannon|rains|puel|levi)\b/.test(words)) ||
    (/\bgemini\b/.test(words) && !/\b(horoscopes?|zodiac|astrology|rashifal|constellation|nasa)\b/.test(words))
}
// Web pages need a clearer signal than videos, where words like "cover" or "mix" usually mean a song.
const webMusic=/\b(music|songs?|official (lyric )?(video|audio)|lyrics?|lyrical|remix|lofi|lo fi|soundtrack|playlists?|mp3|flac|vevo|bollywood hits|karaoke|gaan|gaana)\b|गाना|गाने|संगीत|গান|সঙ্গীত|সংগীত|[♪♫🎵🎶]/u
export function classify(url, title='', author='', info=null) {
  if (!url) return 'web'
  const u = new URL(url), h=hostOf(url)
  const video=info || (yt(h)&&videoId(url)?videoInfo({url,title,author}):null)
  if (video?.kind==='music' || (!video&&is(h,music))) return 'music'
  if (is(h,effects)) return 'fx'
  if (is(h,ai) || h.endsWith('.ai')) return 'ai'
  let path=''
  if (!yt(h)) {
    try { path=decodeURIComponent(u.pathname) } catch { path=u.pathname }
    path += ' '+(u.searchParams.get('q')||'')+' '+(u.searchParams.get('search_query')||'')
  }
  const words = (title+' '+author+' '+path).toLowerCase().replace(/[-_+/|.]+/g,' ')
  if (isEffect(words)) return 'fx'
  if (isAI(words)) return 'ai'
  if (video) return 'web'
  if (webMusic.test(words)) return 'music'
  if (yt(h) && (videoId(url)||u.searchParams.has('list')) && !title && !/\b(tutorial|how to|explained|review|podcast|news|course|vlog|gaming|interview|trailer|guide|lecture|learn)\b/.test(words)) return 'music'
  return 'web'
}
const siteNames = {'youtube.com':'YouTube','youtu.be':'YouTube','m.youtube.com':'YouTube','music.youtube.com':'YouTube Music','open.spotify.com':'Spotify','chatgpt.com':'ChatGPT','github.com':'GitHub','claude.ai':'Claude','instagram.com':'Instagram','figma.com':'Figma','gemini.google.com':'Gemini','x.com':'X','perplexity.ai':'Perplexity','music.apple.com':'Apple Music','openai.com':'OpenAI','dribbble.com':'Dribbble','spline.design':'Spline','framer.com':'Framer','gsap.com':'GSAP','reactbits.dev':'React Bits','lottiefiles.com':'LottieFiles','pinterest.com':'Pinterest','behance.net':'Behance','notion.so':'Notion','soundcloud.com':'SoundCloud'}
export function nameFor(url) {
  const h=hostOf(url), u=new URL(url)
  const site=siteNames[h] || h
  if (yt(h)) return site + (videoId(url) ? ' video' : u.searchParams.has('list') ? ' playlist' : '')
  let last=u.pathname.split('/').filter(Boolean).pop() || ''
  try { last=decodeURIComponent(last).replace(/\.(html?|php|aspx)$/i,'') } catch {}
  if (last.length>2 && !/^[\da-f-]{16,}$|^[\w]{15,}$|^index$/i.test(last) && /[\p{L}]/u.test(last) && (last.includes('-')||last.includes('_')||last.includes(' ')||h==='github.com')) {
    last=last.replace(/[-_]+/g,' ')
    return (last.charAt(0).toUpperCase()+last.slice(1)).slice(0,150)
  }
  return site
}
export function display(link){return link.title||link.fetched||link.hint||nameFor(link.url)}
export function folderId(link,info){
  return link.manual||classify(link.url,link.title||link.fetched||link.hint,link.author,
    (typeof info==='object'&&info)|| (videoId(link.url)?videoInfo(link):null))
}
export function readBackup(raw) {
  const data=JSON.parse(raw)
  const fail = () => {throw new Error('Invalid Stash backup')}
  if (!data||data.version!==1||!Array.isArray(data.links)||!Array.isArray(data.folders)) fail()
  const ids=new Set(baseFolders.map(f=>f.id))
  const folders=data.folders.map(f=>{
    if (!f || typeof f.id!=='string' || !/^[a-z0-9]{4,40}$/.test(f.id)||ids.has(f.id)||typeof f.name!=='string'||!f.name.trim()||f.name.length>32||!Number.isInteger(f.color)||f.color<0||f.color>5) fail()
    ids.add(f.id)
    return {id:f.id,name:f.name,color:f.color}
  })
  const unique=new Set()
  const links=data.links.map(l=>{
    if(!l || typeof l.id!=='string' || typeof l.url!=='string' || !/^[a-z0-9]{4,40}$/.test(l.id)||unique.has(l.id)||extract(l.url)?.url!==l.url||!Number.isFinite(l.time)||l.manual&&!ids.has(l.manual)) fail()
    unique.add(l.id)
    const out={id:l.id,url:l.url,time:l.time,star:!!l.star,manual:l.manual||''}
    const categories=videoId(l.url)&&cleanCategories(l.categories)
    if(categories)out.categories=categories
    if(typeof l.site==='string'&&Object.prototype.hasOwnProperty.call(siteTypes,l.site))out.site=l.site
    for(const field of ['title','hint','author','fetched']) out[field]=typeof l[field]==='string'?l[field].slice(0,200):''
    return out
  })
  return {version:1,folders,links,sort:['recent','oldest','az'].includes(data.sort)?data.sort:'recent',lookup:data.lookup!==false}
}

// Accept only YouTube playlist addresses. The network layer builds its own fixed YouTube URL.
export function playlistId(text) {
  const addr=extract(text)?.url
  if (!addr) return ''
  const u=new URL(addr)
  if (!yt(u.hostname)) return ''
  const id=u.searchParams.get('list')||''
  return /^PL[a-zA-Z0-9_-]{8,62}$/.test(id)?id:''
}

// Merge a durable batch without disturbing existing names, stars, time offsets, or manual folder choices.
export function mergeInbox(data, pending) {
  const addresses=new Set(data.links.map(l=>key(l.url)))
  const videos=new Set(data.links.map(l=>videoId(l.url)).filter(Boolean))
  const metadata=new Map()
  // Folders picked on the save popup. They also move a link that was already saved.
  const folders=new Set(foldersOf(data).map(f=>f.id)), moves=new Map()
  const added=[]
  for (const incoming of pending) {
    const url=extract(incoming.url)?.url
    if(!url)continue
    const comparison=key(url), video=videoId(url)
    if(folders.has(incoming.folder))moves.set(comparison,incoming.folder)
    if(incoming.video&&incoming.video===video&&incoming.title)metadata.set(video,incoming)
    if(addresses.has(comparison)||incoming.video&&videos.has(video))continue
    addresses.add(comparison)
    if(video)videos.add(video)
    added.push({
      id:uid(), time:incoming.time, url, manual:'', title:'', hint:extract(incoming.url,incoming.hint)?.title||'', star:false,
      fetched:(incoming.title||'').trim().slice(0,180),
      author:(incoming.author||'').trim().slice(0,140)
    })
  }
  // A playlist may fill in the title of an older offline save without duplicating it.
  let changed=false
  const previous=metadata.size?data.links.map(l=>{
    const entry=metadata.get(videoId(l.url))
    if(!entry||l.fetched||l.title)return l
    changed=true
    return {...l,fetched:entry.title.trim().slice(0,180),author:(entry.author||'').slice(0,140)}
  }):data.links
  const links=moves.size?[...added,...previous].map(l=>{
    const manual=moves.get(key(l.url))
    if(!manual||l.manual===manual)return l
    changed=true
    return {...l,manual}
  }):[...added,...previous]
  return added.length||changed?{...data,links}:data
}
