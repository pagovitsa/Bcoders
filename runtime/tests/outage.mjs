import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {one,pool,startQueue,close,lab} from '../db.mjs'
import {command,claim,work,finish,recover} from '../queue.mjs'
import {watch} from '../watch.mjs'
import {retrySeconds,inspect,installing} from '../account.mjs'
import {status} from '../pro/policy.mjs'
assert.ok(lab&&process.argv[2]==='--lab='+lab)
assert.equal((await one(pool,'select current_database() as n')).n,lab)
const ctrl=()=>one(pool,'SELECT * FROM control')
async function issue(action){
 return command({requestId:randomUUID(),version:(await ctrl()).version,project:'all',action,fixture:'hotel'})
}
try{
 await startQueue()
 assert.equal((await ctrl()).version,0)
 const offline=await issue('submit')
 await pool.query("update control set profile='local-pro',measured_at=now(),ai=$1",[{allowed:true,auth:'chatgpt',plan:'pro'}])
 const online=await issue('submit')
 assert.equal(installing(),true)
 await assert.rejects(inspect('check'),/INSTALLER_ACTIVE/)
 const local=await claim('produce')
 assert.equal(local.project,offline)
 await work(local)
 const pro=await claim('produce')
 assert.equal(pro.project,online)
 const outage=status(['NETWORK_HOLD'],{started:false})
 await finish(pro,outage)
 await work(await claim('build'))
 const next=(await ctrl()).next_check
 assert.ok(next>Date.now())
 for(let i=0;i<12;i++){
   await pool.query("update control set next_check=now()-interval '1 second'")
   await recover()
   assert.equal(await claim('produce'),undefined)
   assert.equal(retrySeconds,300)
 }
 await pool.query("update control set ai=$1",[status(['AUTH_REQUIRED'])])
 await recover()
 assert.equal(await claim('produce'),undefined)
 const qa=await claim('quality')
 assert.equal(qa.project,offline)
 await work(qa)
 const fix=await claim('produce')
 assert.equal(fix.project,offline)
 await work(fix)
 assert.equal((await ctrl()).ai.allowed,false)
 await issue('pause')
 const before=await one(pool,'select count(*) as n from cycles')
 assert.equal(await watch(),'paused')
 assert.deepEqual(await one(pool,'select count(*) as n from cycles'),before)
 await issue('resume')
 await pool.query("update control set measured_at=now(),ai=$1,next_check=null",[{allowed:true,auth:'chatgpt',plan:'pro'}])
 await recover()
 const newLease=await claim('produce')
 assert.equal(newLease.project,online)
 assert.notEqual(newLease.lease,pro.lease)
 assert.equal((await ctrl()).active_ai,newLease.lease)
 await finish(newLease,status(['CONTEXT_HOLD'],{started:true,elapsedMs:854,executionMs:734}))
 assert.equal((await one(pool,'SELECT usage FROM attempts WHERE lease=$1',[newLease.lease])).usage.executionMs,734)
 assert.equal((await one(pool,'SELECT state FROM tasks WHERE id=$1',[newLease.id])).state,'reconcile')
 console.log(JSON.stringify({T06:{pass:true,observed:'12 × 5 min virtual offline checks, durable pause, local production, build and QA during lost login, fresh synthetic measurement then uncertain context kept for reconciliation. Watch read only while paused.'}}))
}finally{await close()}
