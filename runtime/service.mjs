import {advance} from './pilot.mjs'
import {learn} from './learn.mjs'
import {maintain} from './watch.mjs'
import {refresh} from './account.mjs'
import {lab,pool,one,migrate,close} from './db.mjs'
import {claim,recover,work} from './queue.mjs'
import {policy} from './policy.mjs'
import {setTimeout as sleep} from 'node:timers/promises'

policy()
const leader=await pool.connect()
leader.on('error',()=>process.exit(1))
if(!(await one(leader,'SELECT pg_try_advisory_lock(27002) AS held')).held)process.exit(73)
await migrate()
let stop=false,cleanup=0,beat=0,probe=null,research=0
for(const sign of ['SIGINT','SIGTERM'])process.on(sign,()=>{stop=true})
const busy=new Set()
await leader.query('UPDATE control SET started=now(),heartbeat=now()')
while(!stop){
 if(beat<=Date.now()){
   await leader.query('UPDATE control SET heartbeat=clock_timestamp()')
   beat=Date.now()+5000
 }
 if(cleanup<=Date.now()){
   await recover()
   if(!lab){
    await maintain()
    if(research<=Date.now()){
     await learn()
     await advance()
     research=Date.now()+60000
    }
    if(!probe)probe=refresh().catch(()=>console.error('gate unavailable')).finally(()=>{probe=null})
   }
   cleanup=Date.now()+5000
 }
 if(busy.size<2){
   for(const stage of ['release','verify','quality','build','produce']){
     const task=await claim(stage)
     if(!task)continue
     const p=work(task).catch(e=>console.error('task',stage,e.code||e.message.slice(0,40))).finally(()=>busy.delete(p))
     busy.add(p)
     if(busy.size===2)break
   }
 }
 await sleep(800)
}
await Promise.allSettled(busy)
leader.release(true)
await close()
