// Owner-operated client for two approved isolated prototypes. No permit creation.
import {createConnection} from 'node:net'
import {once} from 'node:events'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tx,one,revision,close} from '/opt/bcoders/current/runtime/db.mjs'
import {level} from '/opt/bcoders/current/runtime/level.mjs'
import {policy} from '/opt/bcoders/current/runtime/policy.mjs'
import {exchange} from '/opt/bcoders/current/runtime/permit.mjs'
import {isolated} from '/opt/bcoders/office/pro/isolated.mjs'

const input=JSON.parse(readFileSync(0,'utf8'))
const goal=JSON.parse(input.goal)
const paths={29:['lib/domain.ts'],27:['app/layout.tsx','app/page.tsx','app/style.css']}
const review=input.office==='projectReview'
if(!review && (input.office!=='projectPatch'||!["office-cc1db05e-d146-4a05-9dcf-1573473d4c47","office-979050be-36df-48b0-8b77-a51638ea93e9"].includes(input.project)||
   !Object.hasOwn(paths,goal.author)||goal.allowed.some(x=>x.action!=='create')||
   JSON.stringify(goal.allowed.map(x=>x.path).sort())!==JSON.stringify(paths[goal.author])))throw Error('scope')
const contract=isolated(input)
const socket=createConnection('/run/bc-patch.sock')
socket.setTimeout(460000,()=>socket.destroy(Error('timeout')))
try{
 await once(socket,'connect')
 const result=await exchange(socket,input,(_,ack)=>tx(async c=>{
  policy()
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  if(existsSync('/etc/bcoders/installer')||level()!=='L1'||ctrl.enabled_revision!==revision||
     ctrl.paused||ctrl.ai_paused||ctrl.profile!=='local-pro'||ctrl.active_ai||
     ctrl.next_check>new Date()||ctrl.ai?.reasons?.length)throw Error('control hold')
  // Reviewer 40 has examination-only authority under the isolated pair permit.
  const actor=review?goal.reviewer:goal.author
  if(!await one(c,'SELECT 1 FROM roles WHERE id=$1 AND version=1 AND (enabled OR ($2 AND id=40)) FOR SHARE',[actor,review]))throw Error('inactive')
  isolated(input)
  await ack()
 }))
 if(!result.allowed||!result.started||result.auth!=='chatgpt'||result.plan!=='pro'||!result.after?.allowed||
    typeof result.thread!=='string'||!result.thread)throw Error('reconcile')
 const body=JSON.parse(contract.proposal(result.source))
 console.log(JSON.stringify({revision,session:createHash('sha256').update(result.thread).digest('hex'),body}))
}finally{socket.destroy();await close()}
