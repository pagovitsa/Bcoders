import {file} from './db.mjs'
export function integrate(fixture,source){
 if(fixture==='hotel')return source
 if(fixture!=='hotel-full')throw Error('contract')
 const m=/^\s*['"]use client['"];?\s*export default function Studio\s*\(\s*\)\s*\{\s*return\s*\(?\s*<aside>\s*<p>([\p{L}\p{M} ,.!·:’'–-]{10,260})<\/p>\s*<p>([A-Za-z ,.!:’'–-]{10,260})<\/p>\s*<\/aside>\s*\)?;?\s*\}\s*$/u.exec(source.normalize('NFC'))
 if(!m||!/[Α-ω]/.test(m[1]))throw Error('proposal')
 const base=file('booking/Studio.tsx')
 if(!base.includes('<footer>'))throw Error('template')
 return base.replace('<footer>', '<aside data-testid="tip">{en ? "'+m[2]+'" : "'+m[1]+'"}</aside>\n      <footer>')
}
