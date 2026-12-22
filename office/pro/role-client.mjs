// One owner-issued request. No capability to issue a permit or to grant a role.
import {createConnection} from 'node:net'
import {once} from 'node:events'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tx,one,revision,close} from '../../current/runtime/db.mjs'
import {level} from '../../current/runtime/level.mjs'
import {policy} from '../../current/runtime/policy.mjs'
import {exchange} from '../../current/runtime/permit.mjs'
import {examination} from './assessment.mjs'
import {isolated} from './isolated.mjs'

const input=JSON.parse(readFileSync(0,'utf8'))
if(!['roleExam','roleEvidence','workSample'].includes(input.office))throw Error('wrong contract')
const contract=isolated(input)
const goal=JSON.parse(input.goal)
const role=goal.mode==='author'?goal.role:goal.reviewer
async function guard(c){
 policy()
 const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
 if(existsSync('/etc/bcoders/installer')||level()!=='L1'||ctrl.enabled_revision!==revision||
    ctrl.paused||ctrl.ai_paused||ctrl.profile!=='local-pro'||ctrl.active_ai||
    ctrl.next_check>new Date()||ctrl.ai?.reasons?.length)throw Error('control hold')
 const registered=await one(c,'SELECT enabled FROM roles WHERE id=$1 AND version=1 FOR SHARE',[role])
 isolated(input)
 if(!registered||(input.office==='roleEvidence'&&!registered.enabled&&!examination(input,
    JSON.parse(readFileSync('/etc/bcoders/patch-permit.json','utf8')),role,revision,Date.now())))
   throw Error('inactive role')
}
const socket=createConnection('/run/bc-patch.sock')
socket.setTimeout(460000,()=>socket.destroy(Error('timeout')))
try{
 await once(socket,'connect')
 const result=await exchange(socket,input,(_,ack)=>tx(async c=>{await guard(c);await ack()}))
 if(!result.allowed||!result.started||result.auth!=='chatgpt'||result.plan!=='pro'||!result.after?.allowed||
    typeof result.thread!=='string'||!result.thread)throw Error('unconfirmed '+JSON.stringify(result.reasons))
 const body=JSON.parse(contract.proposal(result.source))
 console.log(JSON.stringify({revision,role,session:createHash('sha256').update(result.thread).digest('hex'),body}))
}finally{socket.destroy();await close()}
