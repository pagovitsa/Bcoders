import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {one,db,boss,tx,pool,event,revision,startQueue,close} from './db.mjs'
import {call} from './rpc.mjs'

export function stamp(){
 return {utc:Date.now(),mono:Math.round(process.hrtime.bigint()/1000000n),
  boot:readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim(),revision}
}
export function interval(a,b){
 const elapsed=Math.max(0,b.utc-a.utc)
 const mono=b.mono-a.mono
 const discontinuity=a.boot!==b.boot||mono<=0||Math.abs(elapsed-mono)>30000||elapsed>360000
 const verified=!discontinuity&&a.ok&&b.ok?Math.min(elapsed,mono,300000):0
 return {elapsed,discontinuity,unknown:discontinuity||!a.ok||!b.ok?elapsed:0,verified,
   ai:verified&&a.ai&&b.ai?verified:0,busy:verified&&a.busy&&b.busy?verified:0}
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
export async function watch(){
 const init=await one(pool,'SELECT paused,heartbeat FROM control')
 if(init.paused)return 'paused'
 await startQueue()
 const slot=String(Math.floor(Date.now()/300000))
 const did=await tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  if(ctrl.paused)return 'paused'
  const prev=await one(c,"SELECT * FROM cycles WHERE kind='watch' ORDER BY started DESC LIMIT 1")
  const at={...stamp(),ai:!ctrl.ai_paused&&ctrl.profile==='local-pro'&&ctrl.ai.allowed===true&&Date.now()-ctrl.measured_at<60000,
    busy:!!ctrl.active_ai,holds:ctrl.ai.reasons,pausedAI:ctrl.ai_paused}
  const res=await c.query("INSERT INTO cycles(kind,slot,info) VALUES ('watch',$1,$2) ON CONFLICT DO NOTHING",[slot,at])
  if(!res.rowCount)return 'duplicate'
  if(prev&&interval(prev.info,at).discontinuity)await event(c,null,'watch','Ασυνέχεια ρολογιού ή κενό επόπτη',interval(prev.info,at))
  const stalled=await one(c,"SELECT id FROM tasks WHERE state='ready' AND created<now()-interval '10 minutes' LIMIT 1")
  if(stalled)await event(c,null,'watch','Καθυστέρηση έτοιμης εργασίας',{task:stalled.id})
  await c.query("DELETE FROM cycles WHERE kind='watch' AND started<now()-interval '95 days'")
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
