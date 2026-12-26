import sharp from 'sharp'
import fs from 'node:fs'
const svg = (s,box='0 0 100 100')=>'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="'+box+'">'+s+'</svg>'
const grad = (id,colors,dir='x1="0" y1="0" x2=".75" y2="1"')=>'<linearGradient id="'+id+'" '+dir+'>'+colors.map((c,i)=>'<stop stop-color="'+c+'" offset="'+i/(colors.length-1)+'"/>').join('')+'</linearGradient>'
const note='M33 26 Q33 20 39 19 L78 10 Q84 9 84 16 L84 64 C84 81 57 86 55 73 C53 62 67 57 74 59 L74 34 L43 41 L43 75 C43 92 15 97 14 83 C13 72 27 67 33 69Z'
const star='M41 13 Q44 5 47 13 C53 37 59 43 80 49 Q88 52 80 55 C59 60 53 67 47 89 Q44 97 41 89 C35 67 29 60 9 55 Q1 52 9 49 C29 43 35 37 41 13Z'
const bolt='M57 7 C61 3 68 5 67 11 L61 39 L82 39 Q91 39 86 46 L41 94 C36 99 30 96 32 89 L39 60 L16 60 Q9 60 14 53 Z'
const heart='M49 84 C41 77 9 55 9 32 C9 10 36 6 49 24 C64 5 91 12 91 33 C91 52 61 76 49 84Z'
const tag='M21 15 L49 15 Q55 15 59 20 L88 50 Q93 55 88 61 L61 88 Q56 94 50 89 L19 58 Q14 53 14 48 L14 23 Q14 15 21 15Z M34 28a7 7 0 1 0 .1 0Z'
function sticker(shape, col, tilt, extra='', shine=''){
  const draw=(color,width=1, offset=0)=>'<g transform="translate(0 '+offset+')" stroke-linejoin="round" fill="'+color+'" stroke="'+color+'" stroke-width="'+width+'"><path fill-rule="evenodd" d="'+shape+'"/>'+extra+'</g>'
  return svg('<defs>'+grad('a',col.slice(0,3))+grad('b',col.slice(3),'x1="0" y1="0" x2="1" y2="0"')+'</defs><g transform="rotate('+tilt+' 50 50)">'+draw('white',9,3.5)+draw('white',9)+draw('url(#b)',2,3)+draw('url(#b)',2,1.5)+draw('url(#a)',1)+shine+'</g>', '-5 -5 110 110')
}
const music=sticker(note,['#ff9dba','#ff437e','#f21861','#cc034e','#ed2460','#bc074b'],-9,'','<path d="M36 43V27Q36 23 40 22L77 13" stroke="#fff" stroke-opacity=".58" stroke-width="2.8" fill="none" stroke-linecap="round"/>')
const ai=sticker(star,['#e2b1fc','#a36afb','#8543fa','#7e2bde','#a464fb','#7021db'],7,
'<path transform="translate(54 -4) scale(.47)" d="'+star+'"/><path transform="translate(69 54) scale(.3)" d="'+star+'"/>','<path d="M44 17 Q38 44 14 51" stroke="white" stroke-opacity=".62" stroke-width="2.3" fill="none" stroke-linecap="round"/>')
const fx=sticker(bolt,['#ffe463','#ffad0d','#ff7508','#ec7800','#ff9f0a','#eb5907'],7,'','<path d="M60 10L18 54" stroke="white" stroke-opacity=".68" stroke-width="3" fill="none" stroke-linecap="round"/>')
const globe=svg('<defs>'+grad('gloss',['#abebff','#52aaff','#1f69f6','#214ce0'])+grad('ring',['#fff','#cbeeff'])+'</defs><g transform="rotate(19 50 50)"><circle cx="50" cy="51" r="45" fill="white"/><circle cx="50" cy="52" r="41" fill="#1944be"/><circle cx="50" cy="49" r="41" fill="url(#gloss)"/><g fill="none" stroke="url(#ring)" stroke-linecap="round" stroke-width="4.5"><ellipse cx="50" cy="49" rx="19" ry="38"/><path d="M12 49H88 M19 27Q50 38 81 27M19 71Q50 60 81 71"/></g><circle cx="50" cy="49" r="38" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/></g>')
const custom=sticker(tag,['#a7ffdb','#38c5a2','#17a177','#14785f','#28c990','#087455'],-5)
const love=sticker(heart,['#ffb995','#ff816a','#f95033','#d9412d','#fd6744','#c93918'],10)
const mark=(bg,scale)=>svg((bg?'<rect width="100" height="100" fill="#3855f6"/>':'')+'<g transform="translate(50 50) scale('+scale+') translate(-50 -50)"><path transform="rotate(-12 40 51)" d="M13 23 Q13 13 23 13 H57 Q67 13 67 23V79 Q67 88 60 84L40 72L20 84Q13 88 13 79Z" fill="'+(bg?'#a8c4ff':'#94adff')+'"/><path transform="rotate(10 61 51)" d="M31 19 Q31 8 42 8H79Q90 8 90 19V85Q90 95 81 90L60.5 77L40 90Q31 95 31 85Z" fill="'+(bg?'white':'#3855f6')+'"/><path transform="rotate(10 61 51)" d="M47 43L56 52L74 33" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="'+(bg?'#3855f6':'white')+'" stroke-width="7"/></g>')
const art=[]
for (const item of [music,globe,ai,fx,custom,love,mark(false,1)]){
  const img=await sharp(Buffer.from(item)).resize(256).png().toBuffer()
  art.push('data:image/png;base64,'+img.toString('base64'))
}
fs.mkdirSync('build',{recursive:true})
fs.writeFileSync('build/art.js','export const art='+JSON.stringify(art))
for(const [name,sz,scale] of [['drawable/foreground',432,.62],['mipmap-xxxhdpi/ic_launcher',192,.77]]){
  await sharp(Buffer.from(mark(true,scale))).resize(sz).png().toFile('android/res/'+name+'.png')
}
