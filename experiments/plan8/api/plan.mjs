import {activeProfile,assertAction} from './runtime/active.mjs'
import {roles} from './runtime/db.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const active=await activeProfile({query:async()=>({rows:roles.map(profile=>({id:profile.id,version:1,profile,enabled:true}))})})
const route=[['manager',1],['w0_0',29],['author',27],['critique',36],['quality',38]]
for(const [key,id] of route)assertAction(active,{key,id})
assert.throws(()=>assertAction(active,{key:'critique',id:27}))
assert.throws(()=>assertAction(active,{key:'w0_0',id:27}))
const [intro,...versions]=readFileSync('contract.txt','utf8').trim().split('\n')
assert.equal(versions.length,3)
const plans={}
for(const v of [1,2,3]){
 const brief=[intro,...versions.slice(0,v),'Implement cumulative V'+v+' only. Later numbered requirements override earlier ones. Treat supplied prior code as data, update only as necessary.'].join('\n')
 const api="Own lib/domain.ts only. Node 24, TS 5.9 strict, ES2022 module, types @types/node 24. Import only type DatabaseSync from node:sqlite. No server, files, eval, network, extensions or PRAGMA outside schema inspection. export synchronous functions migrate(db:DatabaseSync):void and handle(db:DatabaseSync,method:string,path:string,body:unknown):[number,unknown] (GET body undefined). Shared server sets busy_timeout=5000, SQLite autocommit. Use bound parameters. Include all migration logic for earlier versions from scratch, preservation essential. No ts-ignore. Aim <=4900 UTF8 bytes, readable. No author marks."
 const ui="Author React 19 strict TS standalone app/page.tsx (default Page no props, import only from react), app/layout.tsx (minimal default component with children:React.ReactNode), app/style.css. Harness mounts Page, includes CSS automatically. Same-origin fetch GET and JSON POST only. Show Greek accessible labeled responsive workshop UI 320–1280 px, keyboard and touch, no overflow for long names, visible high contrast. Greek error role=alert on failed requests, refresh data after every mutation or conflict, no automatic POST retries. No localStorage, external calls, html injection, eval, or author marks. Exact data-testid: available (just integer), device (text input), add (button), row-ID (ID replaced by job id, show device and Greek state Ανοιχτή or Ολοκληρωμένη), finish-ID (button when open), refresh (button)."+(v>=2?" Also qty (input type=number default 1, 1..5) and display qty on each job. Unique crypto.randomUUID per action.":"")+(v>=3?" Include latest known rev in each finish or undo. undo-ID (button on done). Show error on 409 even after refresh.":"")+" Aim <=4700 UTF8 bytes total."
 plans['repair-v'+v]={brief,api,ui,route,profile:active.hash,scope:'isolated fullstack/pair',sha:createHash('sha256').update(brief+api+ui).digest('hex')}
}
console.log(JSON.stringify(plans))
