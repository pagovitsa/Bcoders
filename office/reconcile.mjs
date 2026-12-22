import {closeSync} from 'node:fs'
import {lockIdleCLI,stop} from './operator-lock.mjs'
import {one,pool,tx,lab} from '../current/runtime/db.mjs'
import {record} from './operations.mjs'

const pending=`FROM office_jobs j JOIN office_attempts a ON a.job=j.id AND a.stage=j.stage
 WHERE j.state='held' AND j.lease IS NULL AND a.ended IS NOT NULL AND a.decision IS NULL
 AND ((a.lease=(SELECT active_ai FROM control WHERE ai->'reasons' ? 'RECONCILE')
    AND (a.result->>'reconcile'='true' OR a.result->>'interrupted'='true' OR a.result->'reasons' ? 'RECONCILE'))
 OR (j.context ? 'pending' AND a.result->>'thread' IS NOT NULL AND a.lease=(
   SELECT lease FROM office_attempts WHERE job=j.id ORDER BY started DESC,lease DESC LIMIT 1)))`

export async function reconcile(mode,input,simulation){
 if(lab?!simulation?.operator:process.getuid()!==0)throw Error('operator only')
 if(!['list','preview','apply'].includes(mode))throw Error('mode')
 let fd
 try{
  if(!lab){
   if(mode!=='list')fd=lockIdleCLI('/var/lib/bc-pro/')
   process.setgroups([])
   process.setgid('bc-core')
   process.setuid('bc-core')
  }else if(mode!=='list'&&!simulation.idle)throw Error(stop)
  if(mode==='list')return (await pool.query(`SELECT j.id,a.lease,j.version,j.stage,a.ended,
    CASE WHEN j.context ? 'pending' THEN 'REVIEW' ELSE 'RECONCILE' END AS status ${pending}`)).rows
  const {id,lease,version,action,reason}=input
  if(!Number.isSafeInteger(version)||version<1||!['archive','discard'].includes(action)||
     typeof reason!=='string'||reason.trim().length<8||reason.length>180||/[\x00-\x1f]/.test(reason))throw Error('decision')
  return await tx(async c=>{
   const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
   const previous=await one(c,'SELECT decision FROM office_attempts WHERE job=$1 AND lease=$2',[id,lease])
   if(!previous)throw Error('ownership')
   const old=previous.decision
   if(old&&old.action===action&&old.version===version&&old.reason===reason)return 'already resolved'
   const job=await one(c,`SELECT j.version,j.context ? 'pending' AS review ${pending}
      AND j.id=$1 AND a.lease=$2 FOR UPDATE OF j,a`,[id,lease])
   if(!job||job.version!==version)throw Error('stale')
   const release=ctrl.active_ai===lease
   if(release===job.review||!(await one(c,'SELECT pg_try_advisory_xact_lock(27003) AS free')).free)throw Error('slot busy')
   const decision={id,lease,version,action,reason,release,operator:lab?'lab':'root',proof:lab?'simulated':'flock+inactive-group'}
   if(mode==='preview')return {...decision,state:'held',retry:false}
   await c.query(`UPDATE office_attempts SET decision=$2::jsonb||jsonb_build_object('at',clock_timestamp()) WHERE lease=$1`,[lease,decision])
   await c.query(`UPDATE office_jobs SET context=(context-'pending'-'hold')||jsonb_build_object('hold',$2::text,'withdrawn',true)
     ||CASE WHEN $3 AND context ? 'pending' THEN jsonb_build_object('archivedAnswer',context->'pending') ELSE '{}' END
     WHERE id=$1`,[id,action==='archive'?'Αρχειοθετήθηκε χωρίς επανάληψη.':'Απορρίφθηκε χωρίς επανάληψη.',action==='archive'])
   await record(c,id,'resolved',{lease,action,release})
   if(release){
    const updated=await c.query(`UPDATE control SET active_ai=NULL,measured_at=NULL,next_check=NULL,
      version=version+1,ai=ai||$2::jsonb WHERE active_ai=$1`,
     [lease,{allowed:false,reasons:['AUTH_REQUIRED'],reason:'Απαιτείται νέος έλεγχος.'}])
    if(updated.rowCount!==1)throw Error('ownership')
   }
   return 'resolved'
  })
 }finally{if(fd!==undefined)closeSync(fd)}
}
if(import.meta.main){
 try{
  if(lab||process.getuid()!==0)throw Error('operator only')
  const [mode,id,lease,version,action,reason]=process.argv.slice(2)
  console.log(JSON.stringify(await reconcile(mode,{id,lease,version:Number(version),action,reason})))
 }catch(e){
  console.error(['stale','ownership','operator only','decision','mode','slot busy'].includes(e.message)?e.message:stop)
  process.exitCode=1
 }finally{await pool.end()}
}
