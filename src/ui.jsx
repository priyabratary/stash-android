import React, {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Smartphone, Sun, Moon, Tags as TagsIcon, Music2, GraduationCap} from 'lucide-react'
import {videoInfo,videoGroups,videoLabels,videoMatches,videoSearch,cleanCategories} from './video.mjs'
import {siteTypes,siteType} from './site.mjs'
import {Settings, Plus, Search, X, ArrowLeft, ArrowUpDown, Star, Ellipsis, Globe, ClipboardPaste, Copy, Check, Pencil, Trash2, Share2, ChevronDown, Download, Upload, Sparkles, Folder, CheckCircle2, CircleAlert, AppWindow, ArrowUpRight, ListVideo, RefreshCw, ChevronRight, Chrome} from 'lucide-react'
import {baseFolders, empty, uid, key, hostOf, videoId, extract, autoAddress, nameFor, display, folderId, classify, foldersOf, readBackup, playlistId, mergeInbox} from './library.mjs'
import {art} from '../build/art.js'

const phone = window.StashAndroid
const systemTheme=window.matchMedia('(prefers-color-scheme: dark)')
const themes=[['system','Auto',Smartphone],['light','Light',Sun],['dark','Dark',Moon]]
function getTheme(){
  try{return phone?phone.themeChoice():localStorage.getItem('stash.theme')||'system'}
  catch{return 'system'}
}
function paintTheme(choice=getTheme()){
  const dark=choice==='system'?(phone?phone.prefersDark():systemTheme.matches):choice==='dark'
  document.documentElement.dataset.theme=dark?'dark':'light'
  document.querySelector('meta[name="theme-color"]').content=dark?'#0f1119':'#ffffff'
}
paintTheme()
window.stashAppearance=()=>paintTheme()
if(!phone)systemTheme.addEventListener('change',window.stashAppearance)
function Appearance(){
  const [choice,setChoice]=useState(getTheme)
  function select(value){
    if(phone)phone.selectTheme(value)
    else localStorage.setItem('stash.theme',value)
    paintTheme(value)
    setChoice(value)
  }
  return <div className="appearance" role="group" aria-label="Appearance">
    {themes.map(([value,label,Icon])=><button type="button" key={value} title={value==='system'?'Follow phone theme':label+' theme'} aria-pressed={choice===value} onClick={()=>select(value)}>
      <Icon size={17} aria-hidden="true"/>{label}
    </button>)}
  </div>
}
const store = 'stash.library.v1'
const sorting = {recent:'Newest first',oldest:'Oldest first',az:'Title A–Z'}
const tones = ['Rose','Sky','Lilac','Honey','Mint','Coral']
const read = () => {
  try {
    const raw = phone ? phone.read() : localStorage.getItem(store)
    return raw?readBackup(raw):empty()
  } catch{return null}
}
function saveLocally(data) {
  let raw=JSON.stringify(data)
  if(phone) {if(!phone.write(raw)) throw new Error('Storage full')}
  else localStorage.setItem(store,raw)
}
function openURL(url,browserOnly=false) {
  if(phone) phone.open(url,browserOnly)
  else window.open(url,'_blank','noopener,noreferrer')
}
async function pasted(){
  try{return phone?phone.paste():await navigator.clipboard.readText()}catch{return ''}
}
function IconButton({label,children,className='',...props}){
  return <button type="button" aria-label={label} title={label} className={'icon '+className} {...props}>{children}</button>
}
function Mark(){return <img className="mark" src={art[6]} alt=""/>}
function Tile({f,count,onClick}){
  const tag='front-'+f.id
  return <button className={'folder tone'+f.color} onClick={onClick}>
    <svg aria-hidden="true" viewBox="0 0 180 122" preserveAspectRatio="none" className="shape">
      <defs><linearGradient id={tag} x1="0" y1="0" x2=".22" y2="1"><stop stopColor="var(--front)"/><stop offset="1" stopColor="var(--end)"/></linearGradient></defs>
      <path d="M0 107V17Q0 1 16 1H59C71 1 71 13 83 13H164Q180 13 180 29V106Q180 122 164 122H16Q0 122 0 107" fill="var(--back)"/>
      <rect x="12" y="22" width="153" height="77" rx="9" fill="white" opacity=".86" transform="rotate(-4 12 22)"/>
      <path d="M0 39Q0 22 16 22H164Q180 22 180 39V105Q180 122 163 122H17Q0 122 0 105Z" fill={'url(#'+tag+')'}/>
      <path d="M.55 47V39Q.55 22.5 16 22.5H164Q179.45 22.5 179.45 39V47" stroke="#fff" opacity=".62" fill="none"/>
    </svg>
    <img className="sticker" src={art[baseFolders.some(b=>b.id===f.id)?f.color:f.color===5?5:4]} alt=""/>
    <span className="folder-label"><strong>{f.name}</strong><small>{count} {count===1?'link':'links'}</small></span>
  </button>
}
function Site({url}){
  let h=hostOf(url)
  const matches=str=>h===str||h.endsWith('.'+str)
  let graphic, bg='#f2f3f6', fg='#3c4258', tint='neutral'
  if(matches('youtube.com')||matches('youtu.be')) {
    bg='#fff0f1'; tint=0
    graphic=<svg width="29" height="29" viewBox="0 0 32 32"><rect x="1" y="5.4" width="30" height="21.2" rx="6.6" fill="#ff0033"/><path d="M13 11.2 21 16 13 20.8Z" fill="#fff"/></svg>
  } else if(matches('spotify.com')||matches('spotify.link')){
    bg='#e1f9ed'; tint=4
    graphic=<svg width="30" height="30" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#15c968"/><g fill="none" stroke="#092b1d" strokeLinecap="round"><path d="M6.6 11q10-3.2 19 1.6" strokeWidth="2.8"/><path d="M7.9 16q8.2-2.6 16 1.6" strokeWidth="2.4"/><path d="M9 20.8q7.2-2.3 13.2 1.3" strokeWidth="2"/></g></svg>
  } else if(matches('figma.com')){
    bg='#222227'
    graphic=<svg width="24" height="28" viewBox="0 0 20 30"><path fill="#f24e1e" d="M10 0H5a5 5 0 0 0 0 10h5Z"/><path fill="#ff7262" d="M10 0h5a5 5 0 0 1 0 10h-5Z"/><path fill="#a259ff" d="M10 10H5a5 5 0 0 0 0 10h5Z"/><circle cx="15" cy="15" r="5" fill="#1abcfe"/><path fill="#0acf83" d="M10 20H5a5 5 0 1 0 5 5Z"/></svg>
  } else if(matches('claude.ai')||matches('claude.com')){
    bg='#fff0e9'; tint=5
    graphic=<svg width="28" height="28" viewBox="0 0 32 32">{Array.from({length:12},(_,i)=><path key={i} fill="#d56b46" d="M14 17L14.6 1 18 2 17 17Z" transform={'rotate('+i*30+' 16 16)'}/>)}</svg>
  } else if(matches('openai.com')||matches('chatgpt.com')){
    bg='#e5f6f1'; fg='#146954'; tint=4; graphic=<Sparkles size={25}/>
  } else if(matches('lottiefiles.com')){
    bg='#d7f8f6';tint=4;graphic=<svg height="30" width="30" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#06b9b0"/><path d="M6 21C17 21 14 11 26 11" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>
  } else if(matches('github.com')) {
    fg='white'; bg='#20222b'; graphic='GH'
  } else {
    const n=[...h].reduce((i,c)=>i+c.charCodeAt(0),0)%6
    tint=[1,2,5,4,0,1][n]
    bg=['#e4ebff','#f7e7ff','#fff0e5','#e0f7ef','#ffe7f0','#e8efff'][n]
    fg=['#3f5acd','#8743c0','#b5551e','#1c7a66','#c13966','#3f5acd'][n]
    graphic=h[0]?.toUpperCase()
  }
  return <span aria-hidden="true" className={'site tone'+tint} style={{'--site-bg':bg,'--site-fg':fg}}>{graphic}</span>
}
function Row({link,folder,onMenu,onCopy,info,youtube,type}){
  return <div className="row">
    <button className="open" onClick={()=>openURL(link.url)} title={link.url}>
      <Site url={link.url}/>
      <span className="lines">
        <strong>{link.star&&<Star className="gold" size={14} fill="currentColor"/>}{display(link)}</strong>
        {info?<span className="video-meta">
          {(!youtube&&link.manual)&&<span>{folder.name}</span>}
          {videoLabels(info).map((name,i)=><span key={name} className={i===0?'type-'+info.kind:''}>{name}</span>)}
        </span>:<span className="meta"><span>{hostOf(link.url)}</span><i className={'dot tone'+folder.color}/><span>{type||folder.name}</span></span>}
      </span>
    </button>
    <IconButton className="copy" label={'Copy '+display(link)} onClick={onCopy}><Copy size={19}/></IconButton>
    <IconButton label={'Options for '+display(link)} onClick={onMenu}><Ellipsis size={21}/></IconButton>
  </div>
}
function Sheet({title,children,close}){
  const ref = useRef()
  useLayoutEffect(()=>{
    const first=document.activeElement
    const original=document.body.style.overflow
    document.body.style.overflow='hidden'
    if(!ref.current.contains(first)) ref.current.focus({preventScroll:true})
    function trap(e) {
      if (e.key!=='Tab') return
      const fs=[...ref.current.querySelectorAll('button:not(:disabled),input,select,[tabindex="0"]')]
      if(!fs.length)return
      if(e.shiftKey && (document.activeElement===fs[0]||document.activeElement===ref.current)){ e.preventDefault();fs[fs.length-1].focus() }
      if(!e.shiftKey&&document.activeElement===fs[fs.length-1]){e.preventDefault();fs[0].focus()}
    }
    document.addEventListener('keydown',trap)
    return ()=>{document.body.style.overflow=original;document.removeEventListener('keydown',trap);if(first instanceof HTMLButtonElement)first.focus({preventScroll:true})}
  },[])
  return <div className="shade" onClick={e=>{if(e.target===e.currentTarget) close()}}>
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex="-1">
      <div className="sheet-head"><h2>{title}</h2><IconButton label="Close" onClick={close}><X size={20}/></IconButton></div>
      {children}
    </div>
  </div>
}
function Action({icon:Icon,children,onClick,active,danger=false,end}){
  return <button type="button" onClick={onClick} className={'action'+(active?' chosen':'')+(danger?' red':'')}><Icon size={21}/><span>{children}</span>{active?<Check size={20}/>:end}</button>
}
function LinkForm({link,initial='',folders,preferred,save}){
  const [text,setText]=useState(link?.url||initial)
  const [title,setTitle]=useState(link?.title||'')
  const [manual,setManual]=useState(link?.manual || (!link?preferred:''))
  const [error,setError]=useState('')
  const field=useRef()
  const found=extract(text)
  const same=found?.url===link?.url
  const hint=found?.title || (same && (link?.fetched||link?.hint)) || ''
  const inferred=found&&same&&link?folderId({...link,title,manual:''}):classify(found?.url, title || hint, same?link?.author:'')
  const current = folders.find(f=>f.id===(manual||inferred))
  function change(t){setText(t);setError('')}
  function submit(e){
    e.preventDefault()
    if(!found){setError('Enter a valid web address, like example.com.');field.current.focus();return}
    save({...found,title:title.trim(),hint:found.title,manual},link)
  }
  async function paste(){
    const t=await pasted()
    if(t && extract(t)){change(t);field.current.focus()}
    else {setError('Copy a web link first, or paste it in the URL field.');field.current.focus()}
  }
  return <form onSubmit={submit}>
    <label htmlFor="address">Link</label>
    <div className="text-field">
      <input id="address" ref={field} placeholder="Paste or type a URL" autoComplete="off" type="text" inputMode="url" autoCapitalize="none" spellCheck="false" value={text} onChange={e=>change(e.target.value)} onFocus={e=>{if(link)e.target.select()}}/>
      <button type="button" className="plain" onClick={paste}>Paste</button>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    <label htmlFor="title">Title <span>Optional</span></label>
    <div className="text-field"><input id="title" value={title} onChange={e=>setTitle(e.target.value)} placeholder={hint||(found?nameFor(found.url):'Give it a name')} maxLength={180}/></div>
    <label htmlFor="folder">Folder</label>
    <div className="select-field">
      {manual||found?<img src={art[baseFolders.includes(current)?current.color:4]} alt=""/>:<Sparkles size={20} color="var(--blue)"/>}
      <span>{manual?current.name:found?'Auto · '+current.name:'Sort automatically'}</span>
      <ChevronDown size={19}/>
      <select value={manual} id="folder" onChange={e=>setManual(e.target.value)}>
        <option value="">Sort automatically</option>
        {folders.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
    </div>
    <button className="primary wide" type="submit"><Check size={20}/>{link?'Save changes':'Save link'}</button>
  </form>
}
function FolderForm({folder,folders,save,remove}){
  const [name,setName]=useState(folder?.name||'')
  const [color,setColor]=useState(folder?.color??4)
  const [error,setError]=useState('')
  function submit(e){
    e.preventDefault()
    const n=name.trim()
    if (!n) return setError('Give your folder a name.')
    if (folders.some(f=>f.id!==folder?.id&&f.name.toLowerCase()===n.toLowerCase())) return setError('That name is already in use.')
    save({id:folder?.id||uid(),name:n,color})
  }
  return <form onSubmit={submit}>
    <label htmlFor="folder-name">Folder name</label>
    <div className="text-field"><input id="folder-name" value={name} onChange={e=>{setName(e.target.value);setError('')}} maxLength={32} placeholder="e.g. Design inspiration"/></div>
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="label">Color</div>
    <div className="swatches">{tones.map((c,i)=><button type="button" key={c} aria-pressed={i===color} aria-label={c} className={'tone'+i} onClick={()=>setColor(i)}><span>{i===color&&<Check size={18}/>}</span></button>)}</div>
    <button className="primary wide" type="submit">{folder?'Save changes':'Create folder'}</button>
    {folder&&<button type="button" className="red removeFolder" onClick={remove}>Delete folder</button>}
  </form>
}
function Nothing({folder,starred,search,setup,auto}){
  if(search||starred||folder) return <div className="none">
    {search?<Search/>:starred?<Star/>:<Folder/>}
    <strong>{search?'No matches':starred?'No starred links yet':'This folder is empty'}</strong>
    <p>{search?'Try another title or website.':starred?'Tap the three dots on a link to star it.':'Paste a link or tap Add link to save it here.'}</p>
  </div>
  return <div className="none first">
    <div className="how"><span><Share2 size={24}/></span><svg width="54" height="20" viewBox="0 0 54 20"><path d="M3 13 Q27 -4 49 13 M40 14L50 13 47 4" fill="none" stroke="#9398ab" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 5 3 5 3 5 3 5 3 5 3 5 3 7 25"/></svg><span><Mark/></span></div>
    <strong>Save your first link</strong>
    {auto?<p>Copy a link in <b>Chrome</b>, then open <b>Stash</b>. We’ll save it in the right folder.</p>:<p>Tap <b>Share</b> in YouTube or your browser and choose <b>Stash</b>. We’ll pick the folder.</p>}
    {phone&&<button className="plain chrome-setup" onClick={setup}>Save from Chrome</button>}
  </div>
}

function YouTubeIcon(){
  return <svg width="25" height="25" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="5.4" width="30" height="21.2" rx="6.6" fill="#ff0033"/><path d="M13 11.2 21 16 13 20.8Z" fill="#fff"/></svg>
}
const videoTags=[['bn','Bengali'],['baul','Baul'],['hi','Hindi'],['rabindra','Rabindra Sangeet'],['folk','Folk']]
function Tags({label,options,tag,onTag}){
  if(!options.length)return null
  return <div className="video-tags" role="group" aria-label={label}>
    {options.map(([id,name,count])=><button key={id} aria-pressed={tag===id} onClick={()=>onTag(tag===id?'':id)}>
      {tag===id&&<Check size={15}/>}{name}<span aria-hidden="true">{count}</span>
    </button>)}
  </div>
}
function SiteFilters({counts,tag,onTag}){
  const options=Object.entries(siteTypes).filter(([id])=>id!=='other'&&(counts[id]||id===tag)).map(([id,name])=>[id,name,counts[id]||0])
  return options.length?<section className="video-controls" aria-label="Website filters"><Tags label="Website category" options={options} tag={tag} onTag={onTag}/></section>:null
}
function VideoFilters({videos,kind,tag,onKind,onTag,musicOnly}){
  const available=videos.filter(v=>!kind||kind===v.kind)
  const options=videoTags.filter(([id])=>tag===id||available.some(v=>videoMatches(v,id)))
  return <section className="video-controls" aria-label="Video filters">
    {!musicOnly&&<div className="appearance video-types" role="group" aria-label="Video type">
      {[['','All',null],['music','Music',Music2],['tutorial','Tutorials',GraduationCap]].map(([value,name,Icon])=>
        <button key={name} aria-pressed={value===kind} onClick={()=>onKind(value)}>{Icon&&<Icon size={17}/>}{name}</button>)}
    </div>}
    <Tags label="Language or music style" tag={tag} onTag={onTag} options={options.map(([id,name])=>[id,name,available.filter(v=>videoMatches(v,id)).length])}/>
  </section>
}
function VideoCategories({link,save}){
  const [values,setValues]=useState(link.categories||{})
  const inferred=videoInfo({...link,categories:null})
  const current=videoInfo({...link,categories:values})
  return <form onSubmit={e=>{e.preventDefault();save(cleanCategories(values))}}>
    <p>Stash uses the title and channel. Choose a category to correct a guess, or use Auto to follow new details.</p>
    {Object.entries({kind:'Video type',language:'Language',style:'Music style'}).map(([field,label])=>{
      if(field==='style'&&current.kind!=='music')return null
      const options=videoGroups[field]
      const automatic=field==='style'?videoInfo({...link,categories:{kind:'music'}}).style:inferred[field]
      const name=options[values[field]]||'Auto · '+options[automatic]
      return <div key={field}>
        <label htmlFor={'category-'+field}>{label}</label>
        <div className="select-field"><span>{name}</span><ChevronDown size={18}/>
          <select id={'category-'+field} value={values[field]||''} onChange={e=>setValues({...values,[field]:e.target.value})}>
            <option value="">Auto · {options[automatic]}</option>
            {Object.entries(options).map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
    })}
    <button className="primary wide" type="submit"><Check size={20}/>Save categories</button>
  </form>
}
function YouTubePanel({status,refresh,unlink,initial}) {
  const [url,setUrl]=useState(initial||'')
  const [error,setError]=useState('')
  const input=useRef(null)
  async function pasteURL(){
    const raw=await pasted()
    if(!raw){setError('Copy the playlist link in YouTube first.');input.current.focus();return}
    setUrl(raw);setError('')
  }
  function sync(e){
    e.preventDefault()
    const id=status.id||playlistId(url)
    if(!id){
      setError('Use a public or unlisted YouTube playlist link. Private Likes and Watch Later can only open in YouTube.')
      return
    }
    input.current?.blur()
    setError('')
    phone.syncPlaylist(id)
    refresh()
  }
  return <div className="youtube-panel">
    <button type="button" className="shortcut" onClick={()=>openURL('https://www.youtube.com/playlist?list=LL')}>
      <span className="service-logo"><YouTubeIcon/></span>
      <span><strong>Open Liked videos</strong><small>Private Likes can’t sync.</small></span>
      <ArrowUpRight size={19}/>
    </button>
    <form onSubmit={sync}>
      {status.id?<><h3>Playlist sync</h3>
        <button type="button" className="linked-list" onClick={()=>openURL('https://www.youtube.com/playlist?list='+status.id)}>
          <ListVideo size={22}/><span>{status.name||'YouTube playlist'}</span><ArrowUpRight size={18}/>
        </button>
        <p className="last-sync" role="status">{status.busy?'Checking for new saves…':'Last synced '+new Date(status.last).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</p>
        <p>In YouTube, use <b>Save</b> to add videos to this playlist. Stash checks when you open the app and about every 30 minutes in the background.</p>
        <p className="small-print">Keep the newest additions first. YouTube usually shows 15 videos in its feed.</p>
      </>:<>
        <h3>Sync a playlist without signing in</h3>
        <ol className="steps">
          <li>In YouTube, create an unlisted or public playlist called <b>Stash</b>. Add a video and put newest first.</li>
          <li>Copy the playlist link and paste it below.</li>
          <li>Use <b>Save → Stash</b> in YouTube. Open this app to import and sort new videos.</li>
        </ol>
        <label htmlFor="playlist-url">Playlist link</label>
        <div className="text-field"><input ref={input} id="playlist-url" value={url} onChange={e=>{setUrl(e.target.value);setError('')}} inputMode="url" autoComplete="off" spellCheck="false" autoCapitalize="none" placeholder="youtube.com/playlist?list=…"/><button type="button" className="plain" onClick={pasteURL}>Paste</button></div>
        <p className="small-print">Anyone with the link can view an unlisted playlist. Stash needs a readable feed, usually limited to 15 videos.</p>
      </>}
      {(error||status.error)&&<p className="error" role="alert">{error||status.error}</p>}
      <button disabled={status.busy} type="submit" className="primary wide"><RefreshCw size={18} className={status.busy?'spin':''}/>{status.busy?'Checking playlist…':status.id?'Sync now':'Link playlist'}</button>
    </form>
    {status.id&&<button className="red removeFolder" onClick={unlink}>Unlink playlist</button>}
  </div>
}
function AutoSwitch({auto,toggle}){
  return <>
    <button className="action lookup" role="switch" aria-checked={auto} onClick={toggle}>
      <ClipboardPaste size={21}/><span>Auto-save on open</span><i className="switch"/>
    </button>
    <p className="help">When you open Stash, it checks your clipboard once and saves a single web address from Chrome or another app.</p>
  </>
}
function ChromePanel({auto,toggle}) {
  return <div className="chrome-panel">
    <div className="tip"><Share2 size={20}/><div><strong>Stay in Chrome</strong><p>Choose <b>Share → Stash</b>. A small card shows the folder. Tap another one to move the link, or keep browsing.</p></div></div>
    <AutoSwitch auto={auto} toggle={toggle}/>
    <div className="footnote"><strong>Copy a link and open Stash</strong>
      <p>{!auto&&'Turn on auto-save above. '}Tap Chrome’s address bar, tap <b>Copy</b>, then open <b>Stash</b>. Tap <b>Undo</b> if you change your mind.</p>
    </div>
    <h3>Save from Quick Settings</h3>
    <ol className="steps">
      <li>Add the optional Quick Settings tile below.</li>
      <li>Copy the address, swipe down and tap <b>Save to Stash</b>. Pick a folder on the card if you want a different one.</li>
    </ol>
    <button className="primary wide" onClick={()=>phone.requestTile()}><Plus size={20}/>Add Quick Settings tile</button>
    <p className="small-print">For one swipe, open Quick Settings, tap Edit and move Save to Stash to the first row. You can also add it there manually.</p>
    <div className="footnote"><strong>Selected a URL in text?</strong><p>Choose <b>Save to Stash</b> in the text menu. You may find it under the three dots.</p></div>
  </div>
}

function App() {
  const [auto,setAuto]=useState(()=>phone?phone.autoEnabled():false)
  function toggleAuto(){
    phone.setAutoEnabled(!auto)
    setAuto(!auto)
  }
  function receiveAuto(){
    if(!phone||!latest.current)return
    const raw=phone.openLink()
    if(!raw)return
    const {url:input,stamp}=JSON.parse(raw)
    const url=autoAddress(input)
    if(!url){phone.handled(stamp);return}
    const before=latest.current
    const after=mergeInbox(before,[{url,time:Date.now()}])
    if(after===before){
      phone.handled(stamp)
      if(!popup&&offerPlaylist(url))return
      if(!popup&&!notice)notify('Link already saved')
      return
    }
    if(!commit(after))return
    phone.handled(stamp)
    const item=after.links[0]
    if(!popup)go(youtube&&videoId(item.url)?'@youtube':'')
    if(!popup&&offerPlaylist(url,item.id))return
    notify('Saved','Undo',()=>{
      if(change({links:latest.current.links.filter(l=>l.id!==item.id)}))notify('Auto-save undone')
    },item.id)
  }
  const [source,setSource]=useState(()=>phone?JSON.parse(phone.playlistStatus()):{})
  function offerPlaylist(url,addedId){
    if(!phone||source.id||source.busy||videoId(url)||!playlistId(url))return false
    dialog('pair',{url,addedId})
    return true
  }
  function refreshSource(){
    if(!phone)return
    setSource(JSON.parse(phone.playlistStatus()))
  }
  function receiveInbox(){
    if(!phone||!latest.current)return
    refreshSource()
    let batch=JSON.parse(phone.incoming())
    let added=0, newest=null
    while(batch.length){
      const before=latest.current
      const after=mergeInbox(before,batch)
      if(before!==after){
        if(!commit(after))return
        added+=after.links.length-before.links.length
        newest=after.links[0]
      }
      if(!phone.ack(JSON.stringify(batch.map(l=>l.id))))break
      batch=JSON.parse(phone.incoming())
    }
    if(!popup&&added===1&&newest&&offerPlaylist(newest.url,newest.id))return
    if(!popup&&added===1&&newest){
      notify('Saved','Edit',()=>dialog('edit',{id:newest.id}),newest.id)
    }else if(!popup&&added)notify(added+' links added to your library')
  }

  const [data,setData]=useState(read)
  const latest=useRef(data)
  const [query,setQuery]=useState('')
  const [folder,setFolder]=useState('')
  const [kind,setKind]=useState('')
  const [tag,setTag]=useState('')
  const youtube=folder==='@youtube'
  const videoMap=React.useMemo(()=>{
    const map=new Map()
    for(const link of data?.links||[])if(videoId(link.url))map.set(link.id,videoInfo(link))
    return map
  },[data?.links])
  const [starred,setStarred]=useState(false)
  const [popup,setPopup]=useState(null)
  const [notice,setNotice]=useState(null)
  const timer=useRef()
  const attempted=useRef(new Set())
  const failedLookups=useRef(new Set())
  const file=useRef()
  const search=useRef()
  const close=()=>setPopup(null)
  function notify(message, label, action, savedId){
    clearTimeout(timer.current)
    setNotice({message,label,action,savedId})
    timer.current=setTimeout(()=>setNotice(null),label?5400:3200)
  }
  function commit(next){
    try{
      saveLocally(next)
      latest.current=next
      setData(next)
      return true
    }catch{notify('Could not save. Check free space on your device.');return false}
  }
  function change(patch){return commit({...latest.current,...patch})}
  function update(id,patch){
    return change({links:latest.current.links.map(l=>l.id===id?{...l,...patch}:l)})
  }
  function go(id=''){
    setQuery('');setFolder(id);setStarred(false);setKind('');setTag('');close()
    window.scrollTo(0,0)
  }
  function dialog(type,opts={}){
    setNotice(null)
    setPopup({type,...opts})
  }
  function saveLink(record,editing,shared=false){
    const db=latest.current
    const matchKey=key(record.url)
    const existing=db.links.find(l=>l.id!==editing?.id&&key(l.url)===matchKey)
    if(existing){
      if(editing){notify('That link is already in your library.');return}
      if(offerPlaylist(record.url))return
      close()
      notify('Already in '+foldersOf(db).find(f=>f.id===folderId(existing))?.name, 'Edit',()=>dialog('edit',{id:existing.id}))
      return
    }
    const old=db.links.find(l=>l.id===editing?.id)
    const item={
      ...(old||{id:uid(),time:Date.now(),star:false}),
      url:record.url,
      title:shared?'':record.title||'',
      hint:shared?record.title:record.hint||(old?.url===record.url?old.hint:'')||'',
      manual:record.manual||'',
      ...(old?.url!==record.url?{fetched:'',author:'',categories:undefined,site:undefined}:{})
    }
    if(!change({links:old?db.links.map(l=>l.id===old.id?item:l):[item,...db.links]})) return
    close()
    if(!old) go(youtube&&videoId(item.url)?'@youtube':shared||folderId(item)!==folder?'':folder)
    if(!old&&offerPlaylist(item.url,item.id))return
    notify(old?'Changes saved':'Saved', 'Edit', ()=>dialog('edit',{id:item.id}),item.id)
  }
  function confirmRemove(link){
    if(!change({links:latest.current.links.filter(l=>l.id!==link.id)})) return
    close()
    notify('Link deleted','Undo',()=>{
      if(!latest.current.links.some(l=>key(l.url)===key(link.url)))change({links:[link,...latest.current.links]})
    })
  }
  async function fastPaste(){
    const t=await pasted()
    const found=extract(t)
    if(found) saveLink({url:found.url,hint:found.title,manual:youtube?'':folder})
    else {dialog('add');notify('No link found. Paste or type a URL below.')}
  }
  async function copyURL(url){
    close()
    try {
      if(phone) phone.copy(url)
      else await navigator.clipboard.writeText(url)
      notify('Link copied')
    }catch{dialog('copy',{url})}
  }
  async function share(link){
    close()
    if(phone)phone.share(link.url,display(link))
    else if(navigator.share) {try{await navigator.share({url:link.url,title:display(link)})}catch(e){if(e.name!=='AbortError')copyURL(link.url)}}
    else copyURL(link.url)
  }
  function backup(){
    if(phone){phone.backup(true);return}
    const href=URL.createObjectURL(new Blob([JSON.stringify(latest.current)],{type:'application/json'}))
    const a=document.createElement('a');a.href=href;a.download='Stash-backup.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(href),5000)
  }
  function imported(raw) {
    try {const restored=readBackup(raw);dialog('restore',{restored})}
    catch{notify('Choose a valid Stash backup file.')}
  }
  function lookupTitles(db){
    if(!phone||!db?.lookup)return
    let budget=6
    for(const l of db.links){
      const id=videoId(l.url)
      if(id&&!l.fetched&&!attempted.current.has(id)){
        attempted.current.add(id);phone.video(id)
        if(!--budget)break
      }
    }
  }
  useLayoutEffect(()=>{
    window.stashInbox=receiveInbox
    window.stashVisit=()=>{
      for(const id of failedLookups.current)attempted.current.delete(id)
      failedLookups.current.clear()
      lookupTitles(latest.current)
    }
    window.stashAuto=receiveAuto
    window.stashBack=()=>{
      if(popup){close();return true}
      if(query){setQuery('');search.current?.blur();return true}
      if(tag){setTag('');return true}
      if(kind){setKind('');return true}
      if(starred){setStarred(false);return true}
      if(folder){go();return true}
      return false
    }
    window.stashReceive=()=>{
      if(!phone||!latest.current)return
      let raw
      while((raw=phone.nextShare())){
        const {text,title}=JSON.parse(raw)
        const input=extract(text,title)
        if(input) saveLink(input,null,true)
        else {dialog('add');notify('No link in that share. Paste a web address instead.')}
      }
    }
    window.stashImport=imported
    window.stashVideo=(id,info)=>{
      const db=latest.current
      if(!db||!db.lookup)return
      if(!info?.title){failedLookups.current.add(id);return}
      failedLookups.current.delete(id)
      let changed=false
      const links=db.links.map(l=>{
        if(videoId(l.url)!==id||l.fetched) return l
        changed=true
        return {...l,fetched:info.title.trim().slice(0,180),author:(info.author||'').slice(0,140)}
      })
      if(changed)change({links})
    }
    const onKey=e=>{
      if(e.key==='Escape') {e.preventDefault();window.stashBack()}
      if((e.metaKey||e.ctrlKey)&&e.key==='k'&&!popup){e.preventDefault();search.current?.focus()}
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  })
  useEffect(()=>{receiveInbox();window.stashReceive();receiveAuto()},[])
  useEffect(()=>{lookupTitles(data)},[data])
  // The save popup opens without the library, so give it the folder names and lookup choice.
  useEffect(()=>{
    if(data)phone?.quickOptions?.(JSON.stringify({folders:foldersOf(data).map(({id,name})=>({id,name})),lookup:data.lookup}))
  },[data?.folders,data?.lookup])
  if(!data) return <main className="none"><CircleAlert/><strong>Library unavailable</strong><p>Your saved file could not be opened. Close Stash and try again. Your file has been left in place.</p></main>
  const folders=foldersOf(data)
  const inside=folders.find(f=>f.id===folder)
  const names=Object.fromEntries(folders.map(f=>[f.id,f]))
  const counts={}, siteCounts={}
  const web=folder==='web'
  const needle=query.trim().toLowerCase()
  const available=[]
  const filtered=data.links.filter(l=>{
    const info=videoMap.get(l.id)
    const id=folderId(l,info)
    counts[id]=(counts[id]||0)+1
    if(youtube?!info:folder&&id!==folder)return false
    if(info)available.push(info)
    const type=id==='web'?siteType(l):''
    if(web){
      siteCounts[type]=(siteCounts[type]||0)+1
      if(tag&&type!==tag)return false
    }else if((kind&&info?.kind!==kind)||(tag&&(!info||!videoMatches(info,tag))))return false
    if(starred&&!l.star)return false
    if(!needle)return true
    const index=[l.url,display(l),l.author,names[id]?.name,info?videoSearch(info):'',type&&type!=='other'?siteTypes[type]:''].join(' ').toLowerCase().normalize('NFC')
    return needle.normalize('NFC').split(/\s+/).every(term=>index.includes(term))
  }).sort((a,b)=>data.sort==='recent'?b.time-a.time:data.sort==='oldest'?a.time-b.time:display(a).localeCompare(display(b)))
  const link=data.links.find(l=>l.id===popup?.id)
  const justSaved=data.links.find(l=>l.id===notice?.savedId)
  const savedVideo=justSaved&&!justSaved.manual&&videoMap.get(justSaved.id)
  const mode=popup?.type
  const custom=inside&&!baseFolders.includes(inside)
  function manage(f){
    const newList=custom?data.folders.map(it=>it.id===f.id?f:it):[...data.folders,f]
    if(change({folders:newList})){close();notify(custom?'Folder updated':'Folder created')}
  }
  function deleteFolder(){
    const links=data.links.map(l=>l.manual===folder?{...l,manual:''}:l)
    if(change({folders:data.folders.filter(f=>f.id!==folder),links})){go();notify('Folder removed. Links kept.')}
  }
  function setupPlaylist(){
    const recent=data.links[0]?.url
    dialog('youtube',{url:!source.id&&recent&&playlistId(recent)&&!videoId(recent)?recent:''})
  }
  return <div className={'wrap'+(youtube?' video-library':'')}>
    <header>
      {youtube||inside?<><IconButton className="circle" label="Back to library" onClick={()=>go()}><ArrowLeft size={22}/></IconButton><h1 className="folder-name">{youtube?'YouTube':inside.name}</h1></>:<h1><Mark/>Stash</h1>}
      <div className="head-actions">
      {(phone||videoMap.size>0)&&!inside&&!youtube&&<IconButton className="circle youtube-action" label="YouTube" onClick={()=>go('@youtube')}><YouTubeIcon/></IconButton>}
      {phone&&youtube?<button className="playlist-action" onClick={setupPlaylist}>{source.busy?<RefreshCw size={17} className="spin"/>:<ListVideo size={18}/>}{source.id?'Playlist sync':'Link playlist'}</button>:custom?<IconButton className="circle" label="Edit folder" onClick={()=>dialog('folder')}><Pencil size={19}/></IconButton>:
      <IconButton className="circle" label="Settings" onClick={()=>dialog('settings')}><Settings size={21}/></IconButton>}
      </div>
    </header>
    <main>
      <div className="search">
        <Search size={20}/><input ref={search} type="search" aria-label="Search links" value={query} placeholder={youtube?'Search videos, channels or categories':inside?'Search this folder':'Search links'} onChange={e=>setQuery(e.target.value)} />
        {query&&<IconButton label="Clear search" onClick={()=>{setQuery('');search.current.focus()}}><X size={18}/></IconButton>}
      </div>
      {!inside&&!youtube&&!needle&&<section className="folders">
        <div className="titlebar"><h2>Folders</h2><IconButton label="New folder" onClick={()=>dialog('folder')}><Plus size={23}/></IconButton></div>
        <div className="grid">{folders.map(f=><Tile key={f.id} f={f} count={counts[f.id]||0} onClick={()=>go(f.id)}/>)}</div>
      </section>}
      {youtube&&source.error&&<button className="sync-error" onClick={setupPlaylist}><CircleAlert size={17}/>Playlist sync failed. Tap to review.</button>}
      {(youtube||folder==='music')&&(available.length>0||tag||kind)&&<VideoFilters videos={available} kind={kind} tag={tag} onKind={v=>{setKind(v);setTag('')}} onTag={setTag} musicOnly={!youtube}/>}
      {web&&<SiteFilters counts={siteCounts} tag={tag} onTag={setTag}/>}
      <section className="list">
        <div className="titlebar">
          <div className="tabs">
            <button aria-pressed={!starred} onClick={()=>setStarred(false)}>{needle?'Results':youtube?'Videos':'All links'}</button>
            <button aria-pressed={starred} onClick={()=>setStarred(true)}>Starred</button>
          </div>
          <IconButton label="Sort links" onClick={()=>dialog('sort')}><ArrowUpDown size={19}/></IconButton>
        </div>
        {filtered.length?filtered.map(l=><Row key={l.id} link={l} folder={names[folderId(l,videoMap.get(l.id))]} info={videoMap.get(l.id)} youtube={youtube} type={web&&siteType(l)!=='other'?siteTypes[siteType(l)]:''} onCopy={()=>copyURL(l.url)} onMenu={()=>dialog('menu',{id:l.id})}/>):
          youtube&&!available.length&&!needle?<div className="none video-empty">
            <YouTubeIcon/><strong>{source.busy?'Checking your playlist…':'Save your first video'}</strong>
            <p>Share a video to Stash or link a YouTube playlist once. Stash sorts songs and tutorials automatically.</p>
            {phone&&<button className="plain" onClick={setupPlaylist}>{source.id?'Manage playlist':'Set up playlist sync'}</button>}
          </div>:kind||tag?<div className="none"><Search/><strong>{web?'No matching links':'No matching videos'}</strong><button className="plain" onClick={()=>go(folder)}>Clear filters</button></div>:
          <Nothing setup={()=>dialog('chrome')} auto={auto} folder={inside} starred={starred} search={needle}/>}
      </section>
    </main>
    <div className="bottom">
      <button className="secondary" onClick={fastPaste}><ClipboardPaste size={19}/>Paste link</button>
      <button className="primary" onClick={()=>dialog('add')}><Plus size={23}/>Add link</button>
    </div>
    {(mode==='add'||mode==='edit')&&<Sheet title={link?'Edit link':'Add link'} close={close}><LinkForm folders={folders} link={link} preferred={youtube?'':folder} save={saveLink}/></Sheet>}
    {mode==='categories'&&link&&<Sheet title="Video categories" close={close}><VideoCategories link={link} save={categories=>{
      if(update(link.id,{categories})){close();notify('Categories updated')}
    }}/></Sheet>}
    {mode==='site'&&link&&<Sheet title="Website category" close={close}>
      {[['','Auto · '+siteTypes[siteType({...link,site:''})]],...Object.entries(siteTypes)].map(([id,name])=>
        <Action key={id} icon={id?Globe:Sparkles} active={id===(link.site||'')} onClick={()=>{if(update(link.id,{site:id||undefined})){close();notify('Category updated')}}}>{name}</Action>)}
    </Sheet>}
    {mode==='folder'&&<Sheet title={custom?'Edit folder':'New folder'} close={close}>
      <FolderForm folder={custom?inside:null} folders={folders} save={manage} remove={()=>dialog('removeFolder')}/>
    </Sheet>}
    {mode==='removeFolder'&&<Sheet title="Delete this folder?" close={close}><p>Links in {inside.name} will go back to their automatic folders.</p><button className="primary wide danger" onClick={deleteFolder}>Delete folder</button></Sheet>}
    {mode==='sort'&&<Sheet title="Sort links" close={close}>
      {Object.entries(sorting).map(([id,name])=><button key={id} className={'action'+(id===data.sort?' chosen':'')} onClick={()=>{change({sort:id});close()}}><span>{name}</span>{id===data.sort&&<Check size={20}/>}</button>)}
    </Sheet>}
    {mode==='menu'&&link&&<Sheet title="Link options" close={close}>
      <div className="detail"><Site url={link.url}/><div><strong>{display(link)}</strong><p>{link.url}</p></div></div>
      <Action icon={Star} onClick={()=>{change({links:data.links.map(l=>l.id===link.id?{...l,star:!l.star}:l)});close();notify(link.star?'Removed from starred':'Added to starred')}}>{link.star?'Unstar link':'Star link'}</Action>
      <Action icon={Pencil} onClick={()=>dialog('edit',{id:link.id})}>Edit or move</Action>
      {videoMap.has(link.id)&&<Action icon={TagsIcon} onClick={()=>dialog('categories',{id:link.id})}>Video categories</Action>}
      {!videoMap.has(link.id)&&folderId(link)==='web'&&<Action icon={TagsIcon} onClick={()=>dialog('site',{id:link.id})}>Website category</Action>}
      <Action icon={Globe} onClick={()=>{close();openURL(link.url,true)}}>Open in browser</Action>
      {phone&&<Action icon={AppWindow} onClick={()=>{close();phone.choose(link.url)}}>Open with…</Action>}
      <Action icon={Copy} onClick={()=>copyURL(link.url)}>Copy link</Action>
      {(phone||navigator.share)&&<Action icon={Share2} onClick={()=>share(link)}>Share link</Action>}
      <Action icon={Trash2} danger onClick={()=>confirmRemove(link)}>Delete link</Action>
    </Sheet>}
    {mode==='copy'&&<Sheet title="Copy link" close={close}><div className="text-field"><input readOnly value={popup.url} onFocus={e=>e.target.select()}/></div></Sheet>}
    {mode==='youtube'&&<Sheet title="YouTube" close={close}><YouTubePanel status={source} refresh={refreshSource} initial={popup.url} unlink={()=>dialog('unlink')}/></Sheet>}
    {mode==='pair'&&<Sheet title="Link this playlist?" close={close}>
      <div className="detail"><YouTubeIcon/><div><strong>Playlist link saved</strong><p>{popup.url}</p></div></div>
      <p>Link once. Then use <b>Save</b> in YouTube and choose this playlist. Stash will check for new videos when you open it and periodically in the background.</p>
      <p className="small-print">Use a public or unlisted playlist with the newest videos first. Anyone with an unlisted link can view it. Private Likes can’t sync.</p>
      <button className="primary wide" onClick={()=>{
        if(phone.syncPlaylist(playlistId(popup.url))){
          refreshSource();go('@youtube')
        }else notify('A sync is in progress. Try again shortly.')
      }}><ListVideo size={20}/>Link playlist</button>
      <button className="keep-link" onClick={close}>Keep link only</button>
      {popup.addedId&&<button className="keep-link red" onClick={()=>{
        if(change({links:latest.current.links.filter(l=>l.id!==popup.addedId)})){close();notify('Save undone')}
      }}>Undo save</button>}
    </Sheet>}
    {mode==='unlink'&&<Sheet title="Stop playlist sync?" close={()=>dialog('youtube')}><p>Your saved links will stay in Stash. New videos will stop importing.</p><button className="primary wide danger" onClick={()=>{phone.unlinkPlaylist();refreshSource();close();notify('Playlist unlinked')}}>Unlink playlist</button></Sheet>}
    {mode==='chrome'&&<Sheet title="Save from Chrome" close={close}><ChromePanel auto={auto} toggle={toggleAuto}/></Sheet>}
    {mode==='settings'&&<Sheet title="Settings" close={close}>
      <Appearance/>
      {phone&&<div className="integrations">
        <AutoSwitch auto={auto} toggle={toggleAuto}/>
        <Action icon={Chrome} end={<ChevronRight size={18}/>} onClick={()=>dialog('chrome')}>Save from Chrome</Action>
        <Action icon={YouTubeIcon} end={<ChevronRight size={18}/>} onClick={setupPlaylist}>YouTube playlist sync</Action>
      </div>}
      <div className="tip"><Share2 size={20}/><div><strong>Save without switching apps</strong><p>Choose Share → Stash in Chrome or YouTube. Change the folder on the small card, or let it close. Tap a saved link to reopen it.</p></div></div>
      {phone&&<><button className="action lookup" role="switch" aria-checked={data.lookup} onClick={()=>{attempted.current.clear();change({lookup:!data.lookup})}}><Sparkles size={21}/><span>YouTube titles</span><i className="switch"/></button>
      <p className="help">Look up titles and channels to sort songs and tutorials. Only the video ID is sent for this lookup. Change a guess under ⋯ → Video categories.</p></>}
      <Action icon={Download} onClick={backup}>Export backup</Action>
      <Action icon={Upload} onClick={()=>phone?phone.backup(false):file.current.click()}>Restore backup</Action>
      <p className="help footer">Links stay on this device. Export a backup before uninstalling Stash or switching phones.</p>
      <input hidden type="file" accept=".json,application/json" ref={file} onChange={async e=>{const f=e.target.files[0];if(f){try{imported(await f.text())}catch{notify('Could not open file.')}}e.target.value=''}}/>
    </Sheet>}
    {mode==='restore'&&<Sheet title="Replace your library?" close={close}>
      <p>This backup contains {popup.restored.links.length} {popup.restored.links.length===1?'link':'links'}. Restoring replaces your current links and custom folders. Export a backup first if you want to keep them.</p>
      <button className="primary wide" onClick={()=>{if(commit(popup.restored)){go();notify('Backup restored')}}}>Restore backup</button>
    </Sheet>}
    {notice&&<div className={'notice'+(mode?' top':'')} role="status">
      {justSaved&&<CheckCircle2 size={20}/>}
      <span>{savedVideo?'Saved · '+videoLabels(savedVideo).join(' · '):justSaved?'Saved to '+names[folderId(justSaved)]?.name:notice.message}</span>
      {notice.action&&<button onClick={()=>{setNotice(null);notice.action()}}>{notice.label}</button>}
    </div>}
  </div>
}
createRoot(document.getElementById('app')).render(<App/>)
