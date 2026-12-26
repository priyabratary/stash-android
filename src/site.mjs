// Labels for ordinary web links. They only refine the Websites folder and never move a link.
export const siteTypes={
  shop:'Shopping',design:'Design',code:'Coding',learn:'Learning',news:'News',social:'Social',video:'Videos',other:'Other'
}
const domains={
  shop:'flipkart.com myntra.com meesho.com ajio.com nykaa.com snapdeal.com croma.com tatacliq.com jiomart.com bigbasket.com blinkit.com zeptonow.com firstcry.com lenskart.com shopsy.in indiamart.com olx.in etsy.com aliexpress.com alibaba.com walmart.com target.com ikea.com bestbuy.com reliancedigital.in decathlon.in',
  design:'figma.com framer.com dribbble.com behance.net awwwards.com pinterest.com pin.it mobbin.com canva.com unsplash.com pexels.com freepik.com adobe.com fonts.google.com coolors.co webflow.com land-book.com godly.website lapa.ninja flaticon.com envato.com themeforest.net uxdesign.cc',
  code:'github.com github.io gitlab.com stackoverflow.com npmjs.com codepen.io codesandbox.io stackblitz.com replit.com developer.mozilla.org vercel.com netlify.com dev.to developer.android.com react.dev nextjs.org tailwindcss.com pypi.org w3schools.com geeksforgeeks.org leetcode.com supabase.com firebase.google.com xda-developers.com openwrt.org',
  learn:'wikipedia.org udemy.com coursera.org khanacademy.org edx.org skillshare.com unacademy.com byjus.com pw.live nptel.ac.in swayam.gov.in brilliant.org duolingo.com ted.com',
  news:'bbc.com bbc.co.uk cnn.com nytimes.com theguardian.com reuters.com ndtv.com indiatimes.com indiatoday.in hindustantimes.com thehindu.com indianexpress.com moneycontrol.com news18.com aajtak.in abplive.com anandabazar.com eisamay.com sangbadpratidin.in prothomalo.com techcrunch.com theverge.com wired.com news.google.com',
  social:'instagram.com facebook.com fb.watch x.com twitter.com threads.net threads.com linkedin.com reddit.com redd.it t.me telegram.me discord.com discord.gg snapchat.com tiktok.com whatsapp.com wa.me sharechat.com quora.com tumblr.com bsky.app',
  video:'youtube.com youtu.be youtube-nocookie.com vimeo.com dailymotion.com twitch.tv netflix.com primevideo.com hotstar.com jiohotstar.com sonyliv.com zee5.com hoichoi.tv'
}
const byDomain=new Map(Object.entries(domains).flatMap(([type,list])=>list.split(' ').map(d=>[d,type])))
// Used only when the site itself is unknown.
const clues=[
  ['news',/\b(news|headlines|breaking news|samachar)\b|সংবাদ|খবর|समाचार/u],
  ['code',/\b(api|sdk|npm|javascript|typescript|python|react|css|html|developers?|documentation|docs|open source)\b/u],
  ['learn',/\b(tutorials?|courses?|how to|guide|learn|lessons?)\b|টিউটোরিয়াল|कैसे/u],
  ['design',/\b(ui kits?|ux|typography|fonts?|icons?|mockups?|templates?|web design|logo design|colou?r palettes?)\b/u],
  ['shop',/\b(buy|shop|shopping|add to cart|coupons?|best price|price in india)\b/u]
]
export function siteType(link){
  if(Object.prototype.hasOwnProperty.call(siteTypes,link.site||''))return link.site
  const u=new URL(link.url)
  const host=u.hostname.replace(/^www\./i,'')
  // Subdomains first, so fonts.google.com does not depend on an entry for google.com.
  for(let h=host;h.includes('.');h=h.slice(h.indexOf('.')+1))if(byDomain.has(h))return byDomain.get(h)
  if(/(?:^|\.)(?:amazon|ebay|daraz)\.(?:[a-z]{2,3}|com?\.[a-z]{2})$/.test(host)||host==='amzn.in'||host==='amzn.to')return 'shop'
  let path=u.pathname
  try{path=decodeURIComponent(path)}catch{}
  const words=[link.title,link.fetched,link.hint,host,path].filter(Boolean).join(' ').normalize('NFC').toLowerCase().replace(/[-_+/|.]+/g,' ')
  return clues.find(([,pattern])=>pattern.test(words))?.[0]||'other'
}
