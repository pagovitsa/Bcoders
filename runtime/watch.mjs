import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {one,db,boss,tx,pool,event,revision,startQueue,close} from './db.mjs'
import {call} from './rpc.mjs'
import {connection} from './account.mjs'

export function stamp(){
 return {utc:Date.now(),mono:Number(process.hrtime.bigint()/1000000n),
  boot:readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim(),revision}
}
export function interval(a,b){
 const clocks=[a,b].every(s=>Number.isSafeInteger(s.mono)&&s.mono>=0)
 const elapsed=Number.isSafeInteger(a.utc)&&Number.isSafeInteger(b.utc)?Math.max(0,b.utc-a.utc):0
 const mono=clocks?b.mono-a.mono:0
 const discontinuity=!clocks||typeof a.boot!=='string'||!a.boot||a.boot!==b.boot||
   elapsed<=0||mono<=0||Math.abs(elapsed-mono)>30000||elapsed>360000
 const verified=!discontinuity&&a.ok===true&&b.ok===true?Math.min(elapsed,mono,300000):0
 // Old samples contain only the endpoint flags. Never extend a new check past its own validity.
 const covered=a.connection===undefined&&b.connection===undefined||
   a.connection==='confirmed'&&b.connection==='confirmed'&&a.measuredAt===b.measuredAt&&
   Number.isSafeInteger(a.measuredAt)&&a.measuredAt<=a.utc&&b.utc-a.measuredAt<60000
 return {elapsed,discontinuity,unknown:elapsed-verified,verified,
   ai:verified&&covered&&a.ai===true&&b.ai===true?verified:0,busy:verified&&a.busy===true&&b.busy===true?verified:0}
}
export function coverage(rows,revision,start,until,hours){
 const duration=hours*3600000
 const elapsed=Math.max(0,Math.min(duration,until-start)),end=start+elapsed
 const connectionSamples={confirmed:0,denied:0,unknown:0,paused:0}
 let prev=null,cursor=start,confirmed=0,ai=0,longest=0,gap=0,ok=0,uncertain=until<start
 for(const sample of rows){
  if(sample.revision!==revision){prev=null;continue}
  if(!Number.isSafeInteger(sample.utc)||sample.utc<start||sample.utc>end){
   if(!Number.isSafeInteger(sample.utc)||sample.utc<start)uncertain=true
   prev=null
   continue
  }
  if(sample.utc<cursor||(sample.utc===cursor&&prev)){
   uncertain=true
   prev=null
   continue
  }
  if(sample.ok===true){
   ok++
   connectionSamples[Object.hasOwn(connectionSamples,sample.connection)?sample.connection:'unknown']++
  }
  const d=prev?interval(prev,sample):null
  if(d?.discontinuity)uncertain=true
  // Attribute verified milliseconds to the prefix. The unknown suffix joins the next gap.
  if(d?.verified){
   longest=Math.max(longest,gap)
   gap=0
   confirmed+=d.verified
   ai+=d.ai
  }
  gap+=sample.utc-cursor-(d?.verified||0)
  cursor=sample.utc
  prev=sample
 }
 longest=Math.max(longest,gap+end-cursor)
 const expected=Math.floor(elapsed/300000)
 return {hours,elapsed,expected,ok,gross:expected?Math.min(1,ok/expected):null,
  confirmed,unknown:elapsed-confirmed,longest,ai,connectionSamples,uncertain,complete:elapsed===duration}
}
export async function maintain(){
 return tx(async c=>{
  if((await one(c,'SELECT paused FROM control FOR UPDATE')).paused)return
  const [msg]=await boss.fetch('maintenance',{db:db(c)})
  if(!msg)return
  const {slot}=msg.data
  const cycle=await one(c,"SELECT * FROM cycles WHERE kind='watch' AND slot=$1 AND completed IS NULL AND started>now()-interval '30 seconds'",[slot])
  if(cycle){
   const result=await call('review',{probe:true},5000).catch(()=>null)
   const ok=result?.ok===true&&result.role==='review'&&!result.control&&!result.privileged&&result.interfaces.join()==='lo'
   await c.query("UPDATE cycles SET completed=clock_timestamp(), info=info||$2::jsonb WHERE kind='watch' AND slot=$1",[slot,{ok,worker:result?.uid||null}])
  }
  await boss.complete('maintenance',msg.id,null,{db:db(c)})
 })
}
export function pruneWatch(c){
 // Keep the 720h evidence, including revision boundaries, even during extended pauses.
 return c.query(`DELETE FROM cycles w WHERE w.kind='watch' AND w.started<now()-interval '95 days'
  AND NOT EXISTS (SELECT 1 FROM observation o WHERE w.started>=date_trunc('milliseconds',o.started)
   AND w.started<least(o.closed,o.started+interval '720 hours')+interval '1 millisecond')`)
}
export async function watch(){
 const init=await one(pool,'SELECT paused,heartbeat FROM control')
 if(init.paused)return 'paused'
 await startQueue()
 const slot=String(Math.floor(Date.now()/300000))
 const did=await tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  if(ctrl.paused)return 'paused'
  const prev=await one(c,"SELECT * FROM cycles WHERE kind='watch' ORDER BY started DESC LIMIT 1")
  const clock=stamp(),status=connection(ctrl,clock.utc)
  const at={...clock,connection:status,measuredAt:ctrl.measured_at?.getTime()??null,ai:status==='confirmed',
    busy:!!ctrl.active_ai,holds:ctrl.ai.reasons,pausedAI:ctrl.ai_paused}
  const res=await c.query("INSERT INTO cycles(kind,slot,info) VALUES ('watch',$1,$2) ON CONFLICT DO NOTHING",[slot,at])
  if(!res.rowCount)return 'duplicate'
  if(prev&&interval(prev.info,at).discontinuity)await event(c,null,'watch','Ασυνέχεια ρολογιού ή κενό επόπτη',interval(prev.info,at))
  const stalled=await one(c,"SELECT id FROM tasks WHERE state='ready' AND created<now()-interval '10 minutes' LIMIT 1")
  if(stalled)await event(c,null,'watch','Καθυστέρηση έτοιμης εργασίας',{task:stalled.id})
  await pruneWatch(c)
  if(!await boss.send('maintenance',{slot},{db:db(c)}))throw Error('enqueue')
  return 'sent'
 })
 if(did!=='sent')return did
 for(let i=0;i<25;i++){
  await delay(1000)
  const check=await one(pool,"SELECT paused,completed,info FROM control,cycles WHERE kind='watch' AND slot=$1",[slot])
  if(check.paused)return 'paused'
  if(check.completed&&check.info.ok)return 'ok'
  if(check.completed)break
 }
 await tx(async c=>{
   if((await one(c,'SELECT paused FROM control FOR UPDATE')).paused)return
   const last=(await c.query("SELECT info FROM cycles WHERE kind='watch' ORDER BY started DESC LIMIT 2")).rows
   if(last.length===2&&last.every(x=>!x.info.ok))await event(c,null,'watch','Δύο διαδοχικές αστοχίες επόπτη')
 })
 throw Error('watch')
}
if(import.meta.main){
 try{console.log(await watch())}
 catch{console.error('Bcoders watch unavailable');process.exitCode=1}
 finally{await close()}
}
