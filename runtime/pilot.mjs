import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {level} from './level.mjs'
export {level}
import {one,pool,tx,event,revision,lab} from './db.mjs'
import {submit,freshAI} from './queue.mjs'
import {stamp,coverage} from './watch.mjs'
function reboot(){
 if(level()!=='L1')return false
 const baseline=JSON.parse(readFileSync('/etc/bcoders/verified.json','utf8'))
 return !!baseline.boot&&stamp().boot!==baseline.boot
}
const active=ctrl=>!ctrl.paused&&!ctrl.ai_paused&&!ctrl.active_ai&&ctrl.profile==='local-pro'&&freshAI(ctrl)&&
  ctrl.heartbeat&&Date.now()-ctrl.heartbeat<30000&&ctrl.backup&&Date.now()-ctrl.backup<900000
export async function plan(){
 const ctrl=await one(pool,'select * from control')
 return {revision,title:'R27 · Αυτόνομος πιλότος του studio',level:level(),clock:stamp(),
  rebootVerified:reboot(),eligibleForSmoke:!!active(ctrl)&&level()==='L1'&&!lab,measured:ctrl.measured_at,remaining:ctrl.ai.remaining,
  reasons:ctrl.ai.reasons,paused:ctrl.paused,aiPaused:ctrl.ai_paused,
  stages:['hotel Pro smoke','hotel-full Pro synthetic data','local secondary','urgent local during research'],
  resources:{local:2,ai:1,reserve:0,api:0},checks:'booking-v1, 17+4, one receipt, no chargeable action',
  durationHours:[72,168,720],target:0.99,intervalSec:300,pause:'bcoders pause --all'}
}
export async function arm(){
 const p=await plan()
 if(!p.eligibleForSmoke)throw Error('PILOT_BLOCKED')
 return tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  if(!active(ctrl))throw Error('PILOT_BLOCKED')
  const old=await one(c,"SELECT * FROM cycles WHERE kind='smoke' AND slot=$1",[revision])
  if(old)return old.info
  if(await one(c,'SELECT 1 FROM observation WHERE closed IS NULL OR revision=$1',[revision]))throw Error('PILOT_BLOCKED')
  const project=await submit(c,ctrl,{fixture:'hotel',requestId:randomUUID(),smoke:true})
  await c.query("INSERT INTO cycles(kind,slot,info) VALUES ('smoke',$1,$2)",[revision,{project,plan:p}])
  await c.query('UPDATE control SET version=version+1')
  return {project,plan:p}
 })
}
export async function advance(){
 await tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  if(ctrl.paused||ctrl.ai_paused)return
  const live=await one(c,'SELECT * FROM observation WHERE closed IS NULL FOR UPDATE')
  const reason=closure(live,Date.now())
  if(reason){
   await c.query(`UPDATE observation SET closed=clock_timestamp(),plan=plan||$2::jsonb
    WHERE id=$1 AND closed IS NULL`,[live.id,{closeReason:reason}])
   await c.query('UPDATE control SET version=version+1')
   return
  }
  if(lab||level()!=='L1')return
  const smoke=await one(c,"SELECT * FROM cycles WHERE kind='smoke' AND slot=$1",[revision])
  if(!smoke)return
  if(live){
   if(new Date()-live.started>3600000&&!await one(c,"SELECT 1 FROM cycles WHERE kind='arrival' AND slot=$1",[live.id])){
    const project=await submit(c,{...ctrl,profile:'local-test'},{fixture:'hotel',priority:9,requestId:randomUUID()})
    await c.query("INSERT INTO cycles(kind,slot,info) VALUES ('arrival',$1,$2)",[live.id,{project}])
    await c.query('UPDATE control SET version=version+1')
   }
   return
  }
  if(smoke.completed||!active(ctrl)||!reboot()||await one(c,'SELECT 1 FROM observation WHERE revision=$1',[revision]))return
  const row=await one(c,`SELECT d.manifest FROM deliveries d JOIN briefs b USING(project,version)
    WHERE d.project=$1 AND b.profile='local-pro' AND d.manifest->>'revision'=$2`,[smoke.info.project,revision])
  if(!row||row.manifest.origin!=='CODEX_PRO'||row.manifest.generation<2)return
  if(!await one(c,"SELECT 1 FROM tasks t JOIN reviews r ON r.task=t.id WHERE t.project=$1 AND t.generation=1 AND t.step='quality' AND NOT r.passed",[smoke.info.project]))return
  const id=randomUUID()
  const plan={...smoke.info.plan,clock:stamp(),remaining:ctrl.ai.remaining,smoke:row.manifest.receipt}
  plan.primary=await submit(c,ctrl,{fixture:'hotel-full',requestId:randomUUID()})
  plan.secondary=await submit(c,{...ctrl,profile:'local-test'},{fixture:'hotel',requestId:randomUUID()})
  await c.query("INSERT INTO observation(id,revision,deadline,plan) VALUES ($1,$2,now()+interval '72 hours',$3)",[id,revision,plan])
  await c.query("UPDATE cycles SET completed=now() WHERE kind='smoke' AND slot=$1",[revision])
  await c.query('UPDATE control SET version=version+1')
  await event(c,plan.primary,'pilot','Έναρξη μέτρησης',{id})
 })
}
function closure(o,now){
 if(!o)return null
 if(o.revision!==revision)return 'REVISION_CHANGED'
 return now-o.started>=720*3600000?'COMPLETED':null
}
async function details(c,o,now){
 const until=+(o.closed||now)
 const rows=(await c.query("SELECT info FROM cycles WHERE kind='watch' AND started >= $1 AND started < $2::timestamptz+interval '1 millisecond' ORDER BY started,slot",[o.started,new Date(until)])).rows.map(r=>r.info)
 const windows=[72,168,720].map(hours=>coverage(rows,o.revision,+o.started,until,hours))
 const attempts=await one(c,`SELECT count(*)::int attempts, sum(a.seconds) FILTER (WHERE t.step='produce' AND b.profile='local-pro') AS ai_seconds,
   count(*) FILTER(WHERE a.outcome='failed')::int failures FROM attempts a JOIN tasks t ON t.id=a.task JOIN briefs b USING(project,version)
   WHERE a.started>=$1 AND a.started<=coalesce($2,now()) AND (t.project=ANY($3) OR t.project IN
      (SELECT info->>'project' FROM cycles WHERE kind='arrival' AND slot=$4))`,[o.started,o.closed,[o.plan.primary,o.plan.secondary],o.id])
 return {...o,closeReason:o.plan.closeReason??null,windows,attempts,overlap:true,verdict:'Απαιτείται ανεξάρτητη αξιολόγηση'}
}
export async function report(){
 return tx(async c=>{
  await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const now=Date.now()
  const live=await one(c,'SELECT * FROM observation WHERE closed IS NULL')
  const last=await one(c,'SELECT * FROM observation WHERE closed IS NOT NULL ORDER BY closed DESC,id LIMIT 1')
  const previous=last?await details(c,last,now):null
  const smoke=await one(c,"SELECT info->>'project' AS project,completed FROM cycles WHERE kind='smoke' AND slot=$1",[revision])
  const pending=closure(live,now)
  const used=smoke?.completed||await one(c,'SELECT 1 FROM observation WHERE revision=$1 AND closed IS NOT NULL',[revision])
  const measurement=pending?'CLOSURE_PENDING':live?'MEASURING':used?'CLOSED':'NOT_RUN'
  const current=live?await details(c,live,now):null
  return {...(pending?{}:current),revision,smoke:smoke?{project:smoke.project}:null,
   rebootVerified:!lab&&reboot(),measurement,previous,pending:pending?{...current,reason:pending}:null,
   available:measurement==='NOT_RUN'}
 })
}
