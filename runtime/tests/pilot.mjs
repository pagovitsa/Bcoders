import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {registerHooks} from 'node:module'
import {mock} from 'node:test'
import {lab,one,pool,revision,migrate,close} from '../db.mjs'
import {advance,report} from '../pilot.mjs'
import {command} from '../queue.mjs'
import {stamp} from '../watch.mjs'

assert.ok(lab&&process.argv[2]==='--lab='+lab)
const query=(text,args)=>pool.query(text,args)
const get=(text,args)=>one(pool,text,args)
const counts=()=>get(`SELECT (SELECT count(*)::int FROM runs) AS runs,
 (SELECT count(*)::int FROM observation WHERE closed IS NULL) AS live,
 (SELECT count(*)::int FROM events WHERE actor='pilot') AS starts`)
const hour=3600000,now=Date.now(),tick=300000
const observation=async(rev,age)=>{
 const id=randomUUID(),start=now-age
 await query(`INSERT INTO observation(id,revision,started,deadline,plan) VALUES ($1,$2,$3,$4,$5)`,
  [id,rev,new Date(start),new Date(start+72*hour),{clock:{utc:start},primary:'p-old',secondary:'p-second'}])
 return id
}
// Both transactions must be blocked by the same control lock before release.
async function race(run){
 const gate=await pool.connect()
 await gate.query('BEGIN')
 await gate.query('SELECT * FROM control FOR UPDATE')
 const both=Promise.all([run(),run()])
 try{
  const until=performance.now()+8000
  while(true){
   const {n}=await get(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname=current_database()
    AND wait_event_type='Lock' AND query ILIKE '%from control for update%'`)
   if(n===2)break
   assert.ok(performance.now()<until,'two waiting transactions')
  }
 }finally{
  await gate.query('ROLLBACK')
  gate.release()
  await both
 }
}
const prior=randomUUID(),task=randomUUID()
const guest={revision,before:{boot:prior,utc:now-120000,task,state:'ready'},
 after:{boot:stamp().boot,utc:now-20000,task,state:'accepted',receipt:randomUUID()},
 gapMs:100000,submissions:1,executions:1,secondControllerExit:73,competingClaims:0}
// Only this module sees a synthetic L1 report. Its pool and queue remain lab-only.
async function approvedPilot(proof={},status='BLOCKED'){
 const path='synthetic'
 const baseline={suite:'local',revision,level:'L1',path,boot:prior,environment:'lab',
  installations:[revision+' a',revision+' b'],tests:Array.from({length:24},(_,i)=>{
   const id='T'+String(i+1).padStart(2,'0')
   return {id,status:i===11?status:'PASS',command:'test',expected:'test',observed:'test',
    started:new Date(now-200000),ended:new Date(now),evidence:path+'#'+id,batchSeconds:200,exit:0,
    extra:i===11?{guest:proof}:{}}
  })}
 const key='?approved='+randomUUID()
 const hook=registerHooks({resolve(spec,ctx,next){
  if(ctx.parentURL?.endsWith(key)){
   if(spec==='./level.mjs')return next(spec+key,ctx)
   const source=spec==='node:fs'?`export const readFileSync=()=>JSON.stringify(${JSON.stringify(baseline)})`:
    spec==='./db.mjs'?`export * from '${new URL('../db.mjs',import.meta.url)}'; export const lab=undefined`:null
   if(source)return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(source)}
  }
  return next(spec,ctx)
 }})
 try{return await import('../pilot.mjs'+key)}finally{hook.deregister()}
}
async function smokeEvidence(project){
 const task=randomUUID(),lease=randomUUID()
 await query(`INSERT INTO tasks(id,project,version,generation,step,actor,role_id,skill,input_hash,state)
  VALUES($1,$2,1,1,'quality','qa',38,'test','test','accepted')`,[task,project])
 await query("INSERT INTO attempts(lease,task,actor,message,slots) VALUES($1,$2,'qa',gen_random_uuid(),0)",[lease,task])
 await query("INSERT INTO outputs(task,lease,digest,info) VALUES($1,$2,'test','{}')",[task,lease])
 await query("INSERT INTO reviews VALUES($1,$1,'test','qa',false,'{}')",[task])
 await query(`INSERT INTO deliveries(project,version,generation,task,artifact,receipt,manifest)
  VALUES($1,1,2,$2,$2,gen_random_uuid(),$3)`,[project,task,{revision,origin:'CODEX_PRO',generation:2,receipt:'synthetic'}])
 await query("UPDATE runs SET status='done',generation=2 WHERE project=$1",[project])
}
try{
 assert.equal((await get('SELECT current_database() AS name')).name,lab)
 await migrate()
 assert.deepEqual(await counts(),{runs:0,live:0,starts:0})
 mock.timers.enable({apis:['Date'],now})
 const start=now-3*tick
 const id=await observation('prior',3*tick)
 for(const i of [0,1,1.5,2,3]){
  const utc=start+i*tick
  await query("INSERT INTO cycles(kind,slot,started,info) VALUES ('watch',$1,$2,$3)",
   [String(i),new Date(utc),{utc,mono:utc,boot:'x',ok:i!==1&&i!==2,ai:true,revision:i===1.5?revision:'prior'}])
 }
 const status=async()=>JSON.parse(JSON.stringify(await report()))
 const before=await status()
 const w=(before.pending||before).windows[0]
 if(process.argv.includes('--before')){
  await advance()
  assert.equal((await counts()).live,1)
  assert.equal(w.unknown,900000)
  assert.equal(w.longest,300000)
  console.log(JSON.stringify({staleBlocked:true,unknown:w.unknown,longest:w.longest}))
 }else{
  assert.equal(before.measurement,'CLOSURE_PENDING')
  assert.equal(before.pending.reason,'REVISION_CHANGED')
  assert.equal(before.revision,revision)
  assert.equal(before.available,false)
  assert.equal(w.unknown,900000)
  assert.equal(w.longest,900000)
  assert.equal(w.ok,2)
  assert.equal(w.ai,0)
  for(const field of ['paused','ai_paused']){
   await query(`UPDATE control SET ${field}=true`)
   await advance()
   assert.deepEqual(await status(),before)
   await query(`UPDATE control SET ${field}=false`)
  }
  const version=async()=>(await get('SELECT version FROM control')).version
  const v=await version()
  await race(advance)
  assert.equal(await version(),v+1)
  const closed=await status()
  assert.equal(closed.measurement,'NOT_RUN')
  assert.equal(closed.available,true)
  assert.equal(closed.previous.id,id)
  assert.equal(closed.previous.revision,'prior')
  assert.equal(closed.previous.plan.primary,'p-old')
  assert.equal(closed.previous.closeReason,'REVISION_CHANGED')
  assert.ok(closed.previous.closed)
  assert.equal(closed.previous.windows[0].complete,false)
  await (await import('../pilot.mjs?restart')).advance()
  assert.deepEqual(await status(),closed)
  await observation('older',721*hour)
  await advance()
  const late=(await status()).previous
  assert.equal(late.closeReason,'REVISION_CHANGED')
  assert.equal(late.windows[2].complete,true)
  assert.deepEqual(await counts(),{runs:0,live:0,starts:0})
  assert.equal((await get("SELECT count(*)::int AS n FROM cycles WHERE kind='watch'")).n,5)
  assert.equal((await get("SELECT count(*)::int AS n FROM cycles WHERE kind='smoke'")).n,0)
  const approved=await approvedPilot()
  await assert.rejects(approved.arm(),/PILOT_BLOCKED/)
  await query(`UPDATE control SET profile='local-pro',heartbeat=$1,backup=$1,measured_at=$1,enabled_revision=$2,ai=$3`,
   [new Date(now),revision,{allowed:true,reasons:[],auth:'chatgpt',plan:'pro'}])
  const {project:cancelled}=await approved.arm()
  await command({requestId:randomUUID(),action:'cancel',project:cancelled,version:await version()})
  const aborted=await status()
  assert.equal(aborted.measurement,'SMOKE_CANCELLED','RV07 cancellation visible')
  assert.equal(aborted.smoke.project,cancelled)
  assert.equal(aborted.smokeReason,'Ακύρωση από ιδιοκτήτη')
  await approved.advance()
  assert.deepEqual(await counts(),{runs:1,live:0,starts:0})
  await query("UPDATE control SET active_ai=gen_random_uuid()")
  await assert.rejects(approved.arm(),/PILOT_BLOCKED/)
  await query("UPDATE control SET active_ai=null")
  const pendingCall=randomUUID()
  await query(`INSERT INTO tasks(id,project,version,generation,step,actor,role_id,skill,input_hash,state)
    VALUES ($1,$2,1,2,'produce','author',27,'test','test','cancelled')`,[pendingCall,cancelled])
  await query(`INSERT INTO attempts(lease,task,actor,message,slots,finished,outcome)
    VALUES(gen_random_uuid(),$1,'author',gen_random_uuid(),1,now(),'reconcile')`,[pendingCall])
  await assert.rejects(approved.arm(),/PILOT_BLOCKED/,'RV07 unresolved call after cancellation')
  // Restore the synthetic fixture for an unrelated, permitted restart.
  await query("UPDATE attempts SET outcome='paused' WHERE task=$1",[pendingCall])
  const check=await pool.connect()
  try{
   await check.query('SELECT pg_advisory_lock(27003)')
   await assert.rejects(approved.arm(),/PILOT_BLOCKED/)
  }finally{await check.query('SELECT pg_advisory_unlock(27003)');check.release()}
  await race(approved.arm)
  const {project}=await approved.arm()
  assert.notEqual(project,cancelled)
  assert.equal((await status()).previousSmoke.project,cancelled)
  assert.equal((await approved.arm()).project,project)
  await approved.advance()
  assert.deepEqual(await counts(),{runs:2,live:0,starts:0})
  await smokeEvidence(project)
  assert.equal((await approved.plan()).rebootVerified,false,'RV06 boot change alone')
  await approved.advance()
  for(const delta of [{revision:'other'},{gapMs:null},{gapMs:1},{executions:2},{submissions:2},
     {competingClaims:1},{secondControllerExit:null},{after:{...guest.after,task:randomUUID()}},
     {after:{...guest.after,receipt:null}},{after:{...guest.after,boot:prior}},
     {before:{...guest.before,utc:now-220000},gapMs:200000}]){
   const invalid=await approvedPilot({...guest,...delta},'PASS')
   assert.equal((await invalid.report()).rebootVerified,false,JSON.stringify(delta))
   await invalid.advance()
  }
  assert.deepEqual(await counts(),{runs:2,live:0,starts:0})
  const verified=await approvedPilot(guest,'PASS')
  assert.equal((await verified.report()).rebootVerified,true)
  await race(verified.advance)
  assert.deepEqual(await counts(),{runs:4,live:1,starts:1})
  const current=await status()
  assert.equal(current.measurement,'MEASURING')
  assert.equal(current.previous.id,late.id)
  assert.equal(current.smoke.project,project)
  assert.ok((await get("SELECT completed FROM cycles WHERE kind='smoke'")).completed)
  // A reserved slot and the local lead-in are not measured model execution.
  await query(`INSERT INTO attempts(lease,task,actor,message,slots,seconds,usage)
   SELECT gen_random_uuid(),id,actor,message,1,duration,usage FROM tasks
   CROSS JOIN (VALUES (7,'{"executionMs":1250}'::jsonb),(10,'{}'::jsonb)) a(duration,usage)
   WHERE project=$1 AND step='produce'`,[current.plan.primary])
  const measured=(await status()).attempts
  assert.equal(Number(measured.ai_seconds),1.25,'RV08 exclude local and unknown execution')
  assert.equal(measured.ai_unmeasured,1)
  await query('UPDATE observation SET started=$1 WHERE closed IS NULL',[new Date(now-720*hour)])
  assert.equal((await status()).pending.reason,'COMPLETED')
  await race(approved.advance)
  await approved.advance()
  const done=await status()
  assert.equal(done.measurement,'CLOSED')
  assert.equal(done.previous.closeReason,'COMPLETED')
  assert.equal(done.previous.id,current.id)
  assert.deepEqual(await counts(),{runs:4,live:0,starts:1})
  const {pruneWatch}=await import('../watch.mjs')
  const history=await observation('history',150*24*hour)
  const base=now-150*24*hour
  for(const ms of [-1,0,tick,720*hour,720*hour+1]){
   const utc=base+ms
   await query("INSERT INTO cycles(kind,slot,started,info) VALUES ('watch',$1,$2,$3)",
    ['old'+ms,new Date(utc),{utc,mono:utc,boot:'x',ok:true,revision:'history'}])
  }
  await query('UPDATE control SET ai_paused=true')
  await advance()
  assert.equal((await pruneWatch(pool)).rowCount,2)
  assert.equal((await status()).pending.windows[2].confirmed,tick)
  await query('UPDATE control SET ai_paused=false')
  await advance()
  assert.equal((await pruneWatch(pool)).rowCount,0)
  const preserved=(await status()).previous
  assert.equal(preserved.id,history)
  assert.equal(preserved.windows[2].ok,3)
  assert.equal(preserved.windows[2].confirmed,tick)
  console.log(JSON.stringify({staleSubmissions:0,races:4,starts:1,unknown:w.unknown,longest:w.longest,guest:'simulated',cancelled:1}))
 }
}finally{mock.timers.reset();await close()}
