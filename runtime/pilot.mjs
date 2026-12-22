import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {level,evidence} from './level.mjs'
export {level}
import {one,pool,tx,event,revision,lab} from './db.mjs'
import {submit,freshAI} from './queue.mjs'
import {connection} from './account.mjs'
import {stamp,coverage} from './watch.mjs'
function reboot(){
 if(lab)return false
 try{
  const baseline=JSON.parse(readFileSync('/etc/bcoders/verified.json','utf8'))
  const t12=baseline.tests[11]
  if(evidence(baseline)!=='L1'||t12.status!=='PASS')return false
  const guest=t12.extra.guest
  const {before,after,gapMs}=guest
  const uuid=id=>typeof id==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
  return guest.revision===revision&&uuid(before.boot)&&before.boot===baseline.boot&&
   after.boot===stamp().boot&&after.boot!==before.boot&&
   Number.isSafeInteger(before.utc)&&before.utc>0&&Number.isSafeInteger(after.utc)&&after.utc<=Date.now()&&
   Date.parse(t12.started)<=before.utc&&after.utc<=Date.parse(t12.ended)&&
   gapMs>0&&gapMs===after.utc-before.utc&&uuid(before.task)&&before.task===after.task&&
   before.state==='ready'&&after.state==='accepted'&&uuid(after.receipt)&&
   guest.submissions===1&&guest.executions===1&&guest.secondControllerExit===73&&guest.competingClaims===0
 }catch{return false}
}
const active=ctrl=>connection(ctrl)==='confirmed'&&!ctrl.active_ai&&freshAI(ctrl)&&!(ctrl.next_check>new Date())&&
  ctrl.heartbeat&&ctrl.heartbeat<=Date.now()&&Date.now()-ctrl.heartbeat<30000&&
  ctrl.backup&&ctrl.backup<=Date.now()&&Date.now()-ctrl.backup<900000
const smokeRow=c=>one(c,`SELECT s.*,r.status,r.reason FROM cycles s LEFT JOIN runs r ON r.project=s.info->>'project'
 WHERE s.kind='smoke' AND s.slot=$1`,[revision])
async function ready(c,ctrl){
 if(!active(ctrl)||!await one(c,'SELECT 1 WHERE pg_try_advisory_xact_lock(27003)'))return false
 // Cancellation can hide a reconciliation hold on the task. The attempt still records it.
 return !await one(c,`SELECT 1 FROM tasks t JOIN briefs b USING(project,version)
  WHERE b.profile='local-pro' AND t.step='produce' AND NOT (b.criteria @> '{"smoke":true}' AND t.generation=1)
  AND (t.state IN ('assigned','running','reconcile') OR (t.state='cancelled' AND EXISTS (
    SELECT 1 FROM attempts a WHERE a.task=t.id AND (a.finished IS NULL OR a.outcome='reconcile')))) LIMIT 1`)
}
export async function plan(){
 const ctrl=await one(pool,'select * from control')
 return {revision,title:'R27 · Αυτόνομος πιλότος του studio',level:level(),clock:stamp(),
  rebootVerified:reboot(),eligibleForSmoke:!!active(ctrl)&&level()==='L1'&&!lab,measured:ctrl.measured_at,
  reasons:ctrl.ai.reasons,paused:ctrl.paused,aiPaused:ctrl.ai_paused,
  stages:['hotel Pro smoke','hotel-full Pro synthetic data','local secondary','urgent local during research'],
  resources:{local:2,ai:1,api:0},checks:'booking-v1, 17+4, one receipt, no chargeable action',
  durationHours:[72,168,720],target:0.99,intervalSec:300,pause:'bcoders pause --all'}
}
export async function arm(){
 const p=await plan()
 if(!p.eligibleForSmoke)throw Error('PILOT_BLOCKED')
 return tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  const old=await smokeRow(c)
  if(old&&old.status!=='cancelled'){
   if(!active(ctrl))throw Error('PILOT_BLOCKED')
   return old.info
  }
  if(old?.completed||!await ready(c,ctrl))throw Error('PILOT_BLOCKED')
  if(await one(c,'SELECT 1 FROM observation WHERE closed IS NULL OR revision=$1',[revision]))throw Error('PILOT_BLOCKED')
  if(old)await c.query(`UPDATE cycles SET kind='cancelled-smoke',slot=info->>'project',completed=clock_timestamp(),
   info=info||$2::jsonb WHERE kind='smoke' AND slot=$1`,[revision,{reason:old.reason}])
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
  const smoke=await smokeRow(c)
  if(!smoke)return
  if(live){
   if(new Date()-live.started>3600000&&!await one(c,"SELECT 1 FROM cycles WHERE kind='arrival' AND slot=$1",[live.id])){
    const project=await submit(c,{...ctrl,profile:'local-test'},{fixture:'hotel',priority:9,requestId:randomUUID()})
    await c.query("INSERT INTO cycles(kind,slot,info) VALUES ('arrival',$1,$2)",[live.id,{project}])
    await c.query('UPDATE control SET version=version+1')
   }
   return
  }
  if(smoke.completed||smoke.status!=='done'||!reboot()||!await ready(c,ctrl)||
     await one(c,'SELECT 1 FROM observation WHERE revision=$1',[revision]))return
  const row=await one(c,`SELECT d.manifest FROM deliveries d JOIN briefs b USING(project,version)
    WHERE d.project=$1 AND b.profile='local-pro' AND d.manifest->>'revision'=$2`,[smoke.info.project,revision])
  if(!row||row.manifest.origin!=='CODEX_PRO'||row.manifest.generation<2)return
  if(!await one(c,"SELECT 1 FROM tasks t JOIN reviews r ON r.task=t.id WHERE t.project=$1 AND t.generation=1 AND t.step='quality' AND NOT r.passed",[smoke.info.project]))return
  const id=randomUUID()
  const plan={...smoke.info.plan,rebootVerified:true,clock:stamp(),smoke:row.manifest.receipt}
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
 const attempts=await one(c,`WITH work AS (
   SELECT a.outcome,t.step='produce' AND b.profile='local-pro' AND NOT (b.criteria @> '{"smoke":true}' AND t.generation=1) AS pro,
    CASE WHEN jsonb_typeof(a.usage->'executionMs')='number' THEN (a.usage->>'executionMs')::numeric END AS ms
   FROM attempts a JOIN tasks t ON t.id=a.task JOIN briefs b USING(project,version)
   WHERE a.started>=$1 AND a.started<=coalesce($2,now()) AND (t.project=ANY($3) OR t.project IN
      (SELECT info->>'project' FROM cycles WHERE kind='arrival' AND slot=$4)))
   SELECT count(*)::int attempts,(sum(ms) FILTER(WHERE pro)/1000)::float8 ai_seconds,
    count(*) FILTER(WHERE pro AND ms IS NULL)::int ai_unmeasured,
    count(*) FILTER(WHERE outcome='failed')::int failures FROM work`,[o.started,o.closed,[o.plan.primary,o.plan.secondary],o.id])
 return {...o,closeReason:o.plan.closeReason??null,windows,attempts,overlap:true,verdict:'Απαιτείται ανεξάρτητη αξιολόγηση'}
}
export async function report(){
 return tx(async c=>{
  await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const now=Date.now()
  const live=await one(c,'SELECT * FROM observation WHERE closed IS NULL')
  const last=await one(c,'SELECT * FROM observation WHERE closed IS NOT NULL ORDER BY closed DESC,id LIMIT 1')
  const previous=last?await details(c,last,now):null
  const smoke=await smokeRow(c)
  const previousSmoke=await one(c,`SELECT slot AS project,info->>'reason' AS reason,completed FROM cycles
   WHERE kind='cancelled-smoke' AND info->'plan'->>'revision'=$1 ORDER BY completed DESC LIMIT 1`,[revision])
  const pending=closure(live,now)
  const used=smoke?.completed||await one(c,'SELECT 1 FROM observation WHERE revision=$1 AND closed IS NOT NULL',[revision])
  const measurement=pending?'CLOSURE_PENDING':live?'MEASURING':used?'CLOSED':smoke?.status==='cancelled'?'SMOKE_CANCELLED':'NOT_RUN'
  const current=live?await details(c,live,now):null
  return {...(pending?{}:current),revision,smoke:smoke?{project:smoke.info.project}:null,
   smokeStatus:smoke?.status??null,smokeReason:smoke?.reason??null,previousSmoke:previousSmoke??null,
   rebootVerified:reboot(),measurement,previous,pending:pending?{...current,reason:pending}:null,
   available:measurement==='NOT_RUN'}
 })
}
