import {one,tx,pool,lab} from '../current/runtime/db.mjs'
import {state as core} from '../current/runtime/state.mjs'
import {edition,platforms} from './procedures.mjs'

const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
export async function record(c,job,kind,data){
 await c.query('INSERT INTO office_records(job,version,kind,data) SELECT id,version,$2,$3 FROM office_jobs WHERE id=$1',[job,kind,data])
}
export async function operate(body){
 if(!body||Object.keys(body).sort().join()!=='action,id,version'||typeof body.id!=='string'||!uuid.test(body.id)||
    !Number.isSafeInteger(body.version)||body.version<1||!['pause','resume','cancel','urgent','normal'].includes(body.action))return 400
 const {id,action,version}=body
 return tx(async c=>{
  const ctrl=await one(c,'SELECT paused FROM control FOR UPDATE')
  const j=await one(c,'SELECT j.* FROM office_jobs j JOIN office_project_requests r USING(id) WHERE id=$1 FOR UPDATE OF j',[id])
  if(!j)return 404
  if(j.version!==version||j.cancelled||j.context.withdrawn||j.state==='done'||!j.context.file)return 409
  if(ctrl.paused&&!['cancel','pause'].includes(action))return 409
  if(action==='cancel'){
   await c.query("UPDATE office_jobs SET cancelled=true,paused=true,state=CASE WHEN state='running' THEN state ELSE 'held' END WHERE id=$1",[id])
  }else if(action==='pause'||action==='resume'){
   const pause=action==='pause'
   if(j.paused===pause||j.state==='held'||(!pause&&j.context.file.edition!==edition))return 409
   await c.query('UPDATE office_jobs SET paused=$2 WHERE id=$1',[id,pause])
  }else{
   const priority=Number(action==='urgent')
   if(j.priority===priority||j.state!=='queued')return 409
   await c.query('UPDATE office_jobs SET priority=$2 WHERE id=$1',[id,priority])
  }
  await record(c,id,action,{by:'owner'})
  return 200
 })
}
export async function overview(){
 const projects=(await pool.query(`SELECT j.id,j.version,j.state,j.paused,j.cancelled,j.priority,j.stage,
  j.context->'plan'->>'title' AS title,j.context->'file'->>'platform' AS platform,j.context->>'hold' AS reason,
  j.context->'file'->>'scope' AS scope,j.touched
  FROM office_jobs j JOIN office_project_requests r USING(id)
  WHERE j.context ? 'file' AND NOT j.context ? 'withdrawn'
  ORDER BY (NOT j.cancelled AND j.state<>'done') DESC,j.touched DESC LIMIT 100`)).rows
 const bases=(await pool.query('SELECT id,digest,title FROM office_deliveries ORDER BY created DESC LIMIT 100')).rows
 const day=await one(pool,`SELECT
  (SELECT count(*)::int FROM office_deliveries WHERE created>=d) deliveries,
  (SELECT count(*)::int FROM office_attempts WHERE started>=d AND (result ? 'failure' OR result ? 'interrupted')) failures,
  (SELECT count(*)::int FROM office_attempts WHERE started>=d AND result->>'thread' IS NOT NULL) calls,
  (SELECT round(sum(extract(epoch from ended-started)))::int FROM office_attempts WHERE started>=d) seconds,
  (SELECT count(*)::int FROM office_lessons WHERE recorded>=d) lessons,
  (SELECT count(*)::int FROM office_lessons WHERE revisit<=now()) due
  FROM (SELECT date_trunc('day',now(),'Europe/Athens') d) t`)
 const activity=(await pool.query('SELECT job,kind,at,version FROM office_records ORDER BY at DESC LIMIT 12')).rows
 const {slot,reviews}=await one(pool,`SELECT CASE WHEN active_ai IS NULL THEN 'idle'
  WHEN ai->'reasons' ? 'RECONCILE' THEN 'reconcile' ELSE 'active' END slot,
  (SELECT count(*)::int FROM office_jobs WHERE state='held' AND context ? 'pending') reviews FROM control`)
 const result={projects,bases,day,activity,platforms,slot,reviews}
 if(lab)return {...result,profile:'local-test'}
 const {healthy,profile,metrics,ai,heartbeat,paused,revision}=await core()
 return {...result,profile,paused,healthy,heartbeat,revision:revision.slice(0,7),
  metrics:{freeMiB:metrics.freeMiB,diskMiB:metrics.diskMiB,workers:metrics.workers,backupAt:metrics.backupAt,
   gaps:metrics.gaps,uptimeSeconds:metrics.uptimeSeconds,load:metrics.cpu,aiActive:metrics.aiActive},
  ai:{allowed:ai.allowed,remaining:ai.remaining,reserve:ai.reserve,reason:ai.reason,checkedAt:ai.checkedAt,
   nextAt:ai.nextAt,expiresAt:ai.expiresAt,paused:ai.paused,confirmedAt:ai.confirmedAt}}
}
