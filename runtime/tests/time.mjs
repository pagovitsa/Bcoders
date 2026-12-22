import './coverage.mjs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mock} from 'node:test'
import {registerHooks} from 'node:module'
import {setTimeout as delay} from 'node:timers/promises'
import {lab,one,pool,startQueue,close,revision} from '../db.mjs'
import {state} from '../state.mjs'
import {maintain,interval,stamp,coverage} from '../watch.mjs'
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
// Exercise the real refresh policy against this disposable DB, with no account socket.
async function idleRefresh(){
 const hook=registerHooks({resolve(spec,ctx,next){
  if(ctx.parentURL?.endsWith('/account.mjs?idle')){
   const source={
    './db.mjs':`export * from '${new URL('../db.mjs',import.meta.url)}'; export const lab=undefined`,
    'node:fs':'export const existsSync=()=>false',
    './permit.mjs':`export const sendPro=async ({action})=>{
      if(action!=='check')throw Error('unexpected operation')
      return {allowed:false,reasons:['QUOTA_HOLD'],reason:'Συνθετική άρνηση'}
    }`
   }[spec]
   if(source)return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(source)}
  }
  return next(spec,ctx)
 }})
 try{return (await import('../account.mjs?idle')).refresh}finally{hook.deregister()}
}
try{
 await startQueue()
 assert.equal((await one(pool,'select current_database() as name')).name,lab)
 const refresh=await idleRefresh()
 const start=Date.now()-1800000
 mock.timers.enable({apis:['Date'],now:start})
 await pool.query("update control set profile='local-pro',heartbeat=$1,measured_at=$1,ai=$2,enabled_revision=$3",
   [new Date(),{...auth,reasons:[],reason:'Οι έλεγχοι Pro πέρασαν.'},revision])
 const initial=(await state()).ai
 assert.equal(initial.allowed,true)
 const samples=[]
 for(let i=0;i<6;i++){
  await refresh()
  const {ai}=await state()
  assert.equal(ai.checkedAt.getTime(),start)
  samples.push({...a,utc:Date.now(),mono:i*300000,measuredAt:start,ai:ai.allowed,connection:ai.connection})
  mock.timers.tick(300000)
 }
 await pool.query('update control set heartbeat=$1',[new Date()])
 const idle=(await state()).ai
 assert.equal(idle.allowed,false)
 assert.notEqual(idle.reason,initial.reason,'RV08 stale check still looks confirmed')
 assert.equal(initial.connection,'confirmed')
 assert.equal(idle.connection,'unknown')
 await refresh()
 mock.timers.reset()
 const denied=(await state()).ai
 assert.equal(denied.allowed,false)
 assert.equal(denied.connection,'denied')
 samples.push({...a,utc:start+1800000,mono:1800000,ai:false,connection:denied.connection})
 const window=coverage(samples,revision,start,start+1800000,72)
 assert.deepEqual(window.connectionSamples,{confirmed:1,denied:1,unknown:5,paused:0})
 assert.equal(window.ai,0)
 assert.equal(window.confirmed,1800000)
 assert.equal((await one(pool,'select count(*)::int as n from runs')).n,0)
 assert.equal((await one(pool,'select count(*)::int as n from attempts')).n,0)
 await pool.query("update control set ai=$1,measured_at=now()",[{allowed:false,reasons:['NETWORK_HOLD']}])
 assert.equal((await state()).ai.connection,'unknown')
 await pool.query("update control set ai=$1,measured_at=now()+interval '1 minute'",[{...auth,reasons:[]}])
 assert.equal((await state()).ai.connection,'unknown')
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
 const sample=await one(pool,"select info from cycles where kind='watch' and info->>'worker' is not null")
 assert.equal(sample.info.connection,'paused')
 assert.equal(sample.info.ai,false)
 assert.equal(await probe(),'duplicate')
 assert.equal((await one(pool,"select count(*)::int as n from cycles where kind='watch'")).n,2)
 assert.equal((await one(pool,"select count(*)::int as n from events where actor='watch'")).n,1)
 await pool.query("update control set paused=true")
 assert.equal(await probe(),'paused')
 console.log(JSON.stringify({T24:{pass:true,observed:'Real watch processes and one isolated worker, one accepted probe per slot, duplicate suppressed after restart, paused read only. Synthetic boot gap. Simulated 30 min idle, no jobs, one confirmed check, five unknown samples and one denial.',connectionSamples:window.connectionSamples}}))
}finally{mock.timers.reset();await close()}
