import './coverage.mjs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {lab,one,pool,startQueue,close} from '../db.mjs'
import {maintain,interval,stamp} from '../watch.mjs'
import {retrySeconds} from '../account.mjs'
import {freshAI} from '../queue.mjs'
const a={...stamp(),ai:false,ok:true}
assert(Number.isSafeInteger(a.mono))
assert.notEqual(a.boot,'')
const b={...a,utc:a.utc+300000,mono:a.mono+300000}
assert.equal(interval(a,b).verified,300000)
assert.equal(interval(a,b).ai,0)
for(const changes of [{boot:'other'},{utc:b.utc+466144},{mono:b.mono-181000},{ok:false},{utc:a.utc-2}]){
 const i=interval(a,{...b,...changes})
 assert.equal(i.verified,0)
}
const auth={allowed:true,auth:'chatgpt',plan:'pro'}
assert.equal(retrySeconds,300)
assert.equal(freshAI({ai:auth,measured_at:new Date()}),true)
assert.equal(freshAI({ai:auth,measured_at:new Date(Date.now()-61000)}),false)
assert.equal(freshAI({ai:{...auth,plan:'free'},measured_at:new Date()}),false)
assert.equal(interval(a,{...b,utc:b.utc+30000,mono:b.mono+30000}).unknown,30000)
assert.equal(interval({...a,ai:true},{...b,ai:true}).ai,300000)
assert.ok(lab&&process.argv[2]==='--lab='+lab)
const probe=async()=>{
 const p=spawn(process.execPath,['watch.mjs','--lab='+lab],{stdio:['ignore','pipe','inherit']})
 let out=''
 p.stdout.on('data',d=>out+=d)
 const [code]=await once(p,'exit')
 assert.equal(code,0)
 return out.trim()
}
try{
 await startQueue()
 await pool.query("update control set ai_paused=true")
 await pool.query("insert into cycles(kind,slot,completed,info) values('watch','simulated-boot',now(),$1)",[{...a,boot:'other',utc:a.utc-1200000}])
 if(Date.now()%300000>285000)await delay(16000)
 const first=probe()
 for(let n=0;n<40;n++){
   await delay(150)
   await maintain()
   if(await one(pool,"select 1 from cycles where kind='watch' and info->>'worker' is not null"))break
 }
 assert.equal(await first,'ok')
 assert.equal(await probe(),'duplicate')
 assert.equal((await one(pool,"select count(*)::int as n from cycles where kind='watch'")).n,2)
 assert.equal((await one(pool,"select count(*)::int as n from events where actor='watch'")).n,1)
 await pool.query("update control set paused=true")
 assert.equal(await probe(),'paused')
 console.log(JSON.stringify({T24:{pass:true,observed:'Real watch processes and one isolated worker, one accepted probe per slot, duplicate suppressed after restart, paused read only. Synthetic boot gap reported and AI sample duration separated.'}}))
}finally{await close()}
