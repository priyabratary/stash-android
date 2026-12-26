// These labels describe the video independently of its saved folder.
// A Bengali Baul song should match both Bengali and Baul.
export const videoGroups={
  kind:{music:'Music',tutorial:'Tutorials',other:'Other'},
  language:{bn:'Bengali',hi:'Hindi',other:'Other / unknown'},
  style:{baul:'Baul',rabindra:'Rabindra Sangeet',folk:'Folk',other:'Other / unknown'}
}
const aliases={
  bn:'bengali bangla বাংলা বাঙালি',hi:'hindi हिन्दी हिंदी হিন্দি',
  baul:'baul boul baoul বাউল বাউলগান बाउल folk লোকগান',
  rabindra:'rabindra sangeet rabindrasangeet tagore রবীন্দ্রসঙ্গীত রবীন্দ্রসংগীত',
  folk:'folk lokgeeti লোকগীতি লোকগান लोकगीत',
  music:'music songs গান গানের gaan gan song गाना गीत',tutorial:'tutorials lessons how to টিউটোরিয়াল টিউটোরিয়াল सीखें'
}
function normal(s){
  return (s||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
}
function styleOf(s){
  if(/\b(baul|boul|baoul|baulgaan|bauls|baulgan|lalon geeti|lalongeeti)\b|বাউল|বাঊল|লালন ?গীতি|बाउल/u.test(s))return 'baul'
  if(/\b(rabindra ?s[oa]ng(?:ee|i)t|tagore songs?)\b|রবীন্দ্র ?স[ংঙ]গীত|রবীন্দ্র ?সঙ্গীত/u.test(s))return 'rabindra'
  if(/\b(folk|lok ?g(?:ee|i)ti)\b|লোকগীতি|লোকগান|লোকসংগীত|लोकगीत/u.test(s))return 'folk'
  return ''
}
function languageOf(s){
  if(/\b(bengali|bangla|bangali|banglagaan|banglasong|bengalisong)\b|বাংলা|बंगाली/u.test(s))return 'bn'
  if(/\b(hindi|hindisongs?|hindigana)\b|हिंदी|हिन्दी|হিন্দি/u.test(s))return 'hi'
  if(/\b(marathi|nepali|bhojpuri|punjabi|assamese|gujarati|tamil|telugu|urdu)\b|मराठी|भोजपुरी|नेपाली|অসমীয়া/u.test(s))return 'other'
  if(/[\u0980-\u09ff]{2}/.test(s))return 'bn'
  if(/[\u0900-\u097f]{2}/.test(s))return 'hi'
  return ''
}
const lesson=/\b(tutorials?|how to|lesson[s]?|masterclass|walkthrough|step by step|full course|for beginners|beginner s guide|explained|learn|learning|tips and tricks|kaise (?:kare|karen|banaye|sikhe)|class \d+|part \d+ tutorial)\b|টিউটোরি[যয়]়?াল|টিউটোরি(?:য়|য়)াল|কীভাবে|কিভাবে|কী ভাবে|শিখুন|শেখার|শিখবেন|প্রশিক্ষণ|ক্লাস [০-৯]|कैसे|सीखें|सीखिए|ट्यूटोरियल|सिखाएं/u
const notSong=/\b(interview|podcast|trailer|teaser|review|reaction|documentary|news|vlog|gaming|gameplay|unboxing|highlights|recipe|history of|biography|short film|movie scene)\b|সাক্ষাৎকার|জীবনী|সংবাদ|ট্রেলার|समाचार|ट्रेलर/u
const song=/\b(music|songs?|g[ae]an|gan|gaana|gana|geet|sangeet|official (?:music |lyric )?(?:video|audio)|lyrics?|lyrical|ft|feat|featuring|remix|mix|lo ?fi|soundtrack|acoustic|dj|albums?|concert|live performance|beats|vevo|cover|audio|track|mp3|melody|piano|guitar|rap|band|singer|bollywood hits|full video song|full video|video song|title track|unplugged|slowed|reverb|jukebox|mashup|karaoke|bhajan|ghazal|qawwali)\b|গান|গীত|সংগীত|সঙ্গীত|সুরকার|কণ্ঠ|বাউল|লিরিক|গজল|গায়ক|कवर|गान[ाे]|संगीत|गीत|भजन|ग़ज़ल|गायक/u
export function videoInfo(link){
  const text=normal([link.title,link.fetched,link.hint].filter(Boolean).join(' '))
  const by=normal(link.author)
  const style=styleOf(text)||styleOf(by)
  const hasMusic=style||song.test(text)||/[♪♫🎵🎶]/u.test([link.title,link.fetched,link.hint].join(' '))||
    /\b(topic|records|music|musicals|audio|saregama|t series|coke studio|tips official|yrf|vevo|songs)\b|vevo$/u.test(by)||/^https?:\/\/music\.youtube\.com\//i.test(link.url)
  const manual=link.categories||{}
  const kind=manual.kind||(lesson.test(text)?'tutorial':notSong.test(text)?'other':hasMusic?'music':'other')
  const language=manual.language||languageOf(text)||(style==='rabindra'?'bn':'')||languageOf(by)||'other'
  return {kind,language,style:kind==='music'?(manual.style||style||'other'):'other'}
}
export function videoLabels(info){
  const kind=info.kind==='tutorial'?'Tutorial':info.kind==='music'?'Music':'Video'
  return [kind,info.language!=='other'&&videoGroups.language[info.language],info.style!=='other'&&videoGroups.style[info.style]].filter(Boolean)
}
export function videoMatches(info,tag){
  return !tag||info.language===tag||info.style===tag||(tag==='folk'&&info.style==='baul')
}
export function videoSearch(info){
  return ['youtube',...videoLabels(info),aliases[info.kind],aliases[info.language],aliases[info.style]].filter(Boolean).join(' ')
}
export function cleanCategories(input){
  const out={}
  for(const [name,options] of Object.entries(videoGroups)){
    const value=input?.[name]
    if(typeof value==='string'&&Object.prototype.hasOwnProperty.call(options,value))out[name]=value
  }
  return Object.keys(out).length?out:undefined
}
