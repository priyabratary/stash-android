// Runs inside the save popup, so it suggests the same folder the library will use.
import {extract,display,folderId,videoId} from './library.mjs'
export function sort({url,hint='',title='',author=''}) {
  const address=extract(url)?.url
  if(!address)return null
  const link={url:address,title:'',hint:extract(address,hint)?.title||'',fetched:title,author,manual:''}
  return {folder:folderId(link),title:display(link),video:videoId(address)}
}
