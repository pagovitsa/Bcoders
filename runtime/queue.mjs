import {randomUUID} from 'node:crypto'
import {statfsSync} from 'node:fs'
import {readFileSync,existsSync} from 'node:fs'
const availableMiB=()=>Number(readFileSync('/proc/meminfo','utf8').match(/MemAvailable:\s+(\d+)/)[1])/1024
import {pool,boss,tx,db,one,event,revision,lab,file} from './db.mjs'
import {hash,call} from './rpc.mjs'
import {manager,allowed,steps,reviewValid,policy,demoGoals} from './policy.mjs'
import {convene} from './proposals.mjs'
import {sendPro} from './permit.mjs'
import {level} from './level.mjs'
import {integrate} from './proposal.mjs'

const lock=c=>one(c,'SELECT * FROM control FOR UPDATE')
const jobSql='SELECT r.*, b.fixture,b.goal,b.profile,b.criteria FROM runs r JOIN briefs b USING(project,version)'
const job=(c,id)=>one(c,jobSql+' WHERE project=$1 FOR UPDATE OF r',[id])
const current=async(c,task)=>one(c,'SELECT *,deadline>clock_timestamp() AS fresh FROM tasks WHERE id=$1 FOR UPDATE',[task])
const bump=c=>c.query('UPDATE control SET version=version+1')
const changedRevision='Η έκδοση της υπηρεσίας άλλαξε. Απαιτείται επανέλεγχος.'
export function disk(){
 const {bavail,bsize}=statfsSync('/var/lib/bc-core')
 return Math.floor(bavail*bsize/1048576)
}
async function schedule(c,j,t,delay=0){
 const msg=await boss.send(t.step,{task:t.id},{db:db(c),priority:j.priority,startAfter:delay})
 if(!msg)throw Error('queue')
 await c.query("UPDATE tasks SET message=$2,state='ready',lease=null,deadline=null WHERE id=$1",[t.id,msg])
 await c.query("UPDATE runs SET status='queued', step=$2,reason='',updated=clock_timestamp() WHERE project=$1",[j.project,t.step])
}
async function next(c,j,step,input,depends=null){
 const spec=steps[step]
 const t=await one(c,"INSERT INTO tasks(id,project,version,generation,step,actor,role_id,skill,input_hash,depends,state) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'waiting') RETURNING *",
 [randomUUID(),j.project,j.version,j.generation,step,spec.actor,spec.role,spec.skill,input,depends])
 await schedule(c,j,t)
}
export async function submit(c,control,req){
 const {fixture:requested='brief',priority=5}=req
 const demo=Object.hasOwn(demoGoals,requested)?demoGoals[requested]:undefined
 const goal=req.goal===undefined?demo:req.goal?.trim()
 if(typeof goal!=='string'||!Number.isInteger(priority)||priority<0||priority>9)throw Error('brief')
 const custom=demo!==undefined&&goal!==demo
 const fixture=custom?'brief':requested
 const plan=manager(goal,fixture,control.profile)
 const project='p-'+req.requestId
 const criteria={revision,smoke:req.smoke===true,tests:fixture==='hotel'?'hotel-v1':fixture==='hotel-full'?'booking-v1':'custom',approvals:plan.approval,limits:plan.limits}
 await c.query('INSERT INTO briefs(project,version,goal,fixture,profile,criteria) VALUES($1,1,$2,$3,$4,$5)',[project,goal,fixture,control.profile,criteria])
 const j=await one(c,"INSERT INTO runs(project,version,status,priority,plan,step) VALUES ($1,1,'queued',$2,$3,'produce') RETURNING *",[project,priority,plan])
 await event(c,project,'GM',plan.rationale,{limits:plan.limits,structure:plan.structure})
 if(fixture==='brief'){
   const reason=custom?'Ο στόχος διαφέρει από το demo '+requested+'. Απαιτείται ξεχωριστή ανάθεση και λειτουργική δοκιμή.':'Απαιτείται σύμβαση ελέγχου για νέο τύπο έργου.'
   await c.query("UPDATE runs SET status='held',reason=$2 WHERE project=$1",[project,reason])
 }else await next(c,j,'produce',hash(goal))
 return project
}
export async function command(req){
 if(!req||typeof req.action!=='string'||typeof req.project!=='string'||!Number.isSafeInteger(req.version)||typeof req.requestId!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(req.requestId))throw Error('invalid')
 return tx(async c=>{
  const ctrl=await lock(c)
  if(ctrl.version!==req.version)throw Error('stale')
  const {action:a,project:p}=req
  await c.query('INSERT INTO commands(id,action,project) VALUES($1,$2,$3)',[req.requestId,a,p])
  let result=p
  if(a==='submit'){
   policy()
   if(ctrl.paused||p!=='all')throw Error('paused')
   result=await submit(c,ctrl,req)
  }else if(['pro-pause','pro-resume'].includes(a)&&p==='all'){
   await c.query('UPDATE control SET ai_paused=$1,next_check=NULL',[a==='pro-pause'])
   if(a==='pro-pause')await revoke(c,null,true)
  }else if(['pause','resume'].includes(a)){
   const paused=a==='pause'
   const scope=p==='all'?null:p
   if(!scope)await c.query('UPDATE control SET paused=$1',[paused])
   else if(!(await c.query("UPDATE runs SET paused=$2 WHERE project=$1 AND status NOT IN ('cancelled','done')",[scope,paused])).rowCount)throw Error('scope')
   if(paused)await revoke(c,scope,false)
  }else{
   const j=await job(c,p)
   if(!j||['done','cancelled'].includes(j.status))throw Error('state')
   if(a==='cancel'){
    await revoke(c,p,false)
    await c.query("UPDATE runs SET status='cancelled',reason='Ακύρωση από ιδιοκτήτη' WHERE project=$1",[p])
    await c.query("UPDATE tasks SET state='cancelled' WHERE project=$1 AND state NOT IN ('failed','cancelled','accepted')",[p])
   }else if(a==='priority'&&Number.isInteger(req.priority)&&req.priority>=0&&req.priority<=9){
    await c.query('UPDATE runs SET priority=$2 WHERE project=$1',[p,req.priority])
    const t=await one(c,"SELECT * FROM tasks WHERE project=$1 AND state='ready'",[p])
    if(t){await boss.cancel(t.step,t.message,{db:db(c)});await schedule(c,{...j,priority:req.priority},t)}
   }else if(a==='review'&&j.status==='failed'&&j.fixture!=='brief'&&!ctrl.paused&&!j.paused){
    await c.query('UPDATE runs SET generation=generation+1 WHERE project=$1',[p])
    await next(c,{...j,generation:j.generation+1},'produce',hash(j.goal))
   }else throw Error('operation')
  }
  await event(c,result==='all'?null:result,'owner',a)
  await bump(c)
  return result
 })
}
async function revoke(c,scope,aiOnly){
 const jobs=(await c.query("SELECT t.*,b.profile FROM tasks t JOIN briefs b USING(project,version) WHERE ($1::text IS NULL OR project=$1) AND state IN ('running','ready') AND (NOT $2 OR (step='produce' AND profile='local-pro'))",[scope,aiOnly])).rows
 for(const t of jobs){
   await boss.cancel(t.step,t.message,{db:db(c)})
   const lost=t.profile==='local-pro'&&t.step==='produce'&&t.state==='running'&&
     (await one(c,'SELECT active_ai FROM control')).active_ai===t.lease
   await hold(c,t,lost?'Άγνωστη έκβαση Codex':'Παύση ιδιοκτήτη',lost)
 }
}
async function hold(c,t,reason,lost=false){
 await c.query("UPDATE attempts SET finished=now(),outcome=$2 WHERE lease=$1 AND finished IS NULL",[t.lease,lost?'reconcile':'paused'])
 await c.query("UPDATE tasks SET state=$2,deadline=NULL,lease=NULL WHERE id=$1",[t.id,lost?'reconcile':'paused'])
 await c.query("UPDATE runs SET status='held',reason=$2 WHERE project=$1",[t.project,reason])
}
async function artifact(c,t,step){
 return one(c,"SELECT o.*,t.actor FROM outputs o JOIN tasks t ON t.id=o.task WHERE t.project=$1 AND t.version=$2 AND t.generation=$3 AND t.step=$4 AND t.state='accepted'",[t.project,t.version,t.generation,step])
}
export async function claim(step){
 return tx(async c=>{
  const ctrl=await lock(c)
  if(ctrl.paused)return
  policy()
  const capacity=await one(c,"SELECT count(*)::int AS busy, count(*) FILTER(WHERE step IN ('build','produce'))::int AS prod FROM tasks WHERE state='running'")
  if(capacity.busy>=2||(['build','produce'].includes(step)&&capacity.prod>=1))return
  if(step==='build'&&(disk()<2048||availableMiB()<900))return
  const [msg]=await boss.fetch(step,{db:db(c)})
  if(!msg)return
  const t=await current(c,msg.data.task)
  if(!t||t.state!=='ready'||t.step!==step||t.message!==msg.id){
    await boss.complete(step,msg.id,null,{db:db(c)});return
  }
  const j=await job(c,t.project)
  if(j.criteria.revision!==revision){
    await boss.cancel(step,msg.id,{db:db(c)})
    await hold(c,t,changedRevision)
    return
  }
  const real=step==='produce'&&j.profile==='local-pro'&&!(j.criteria.smoke&&j.generation===1)
  if(!allowed(ctrl,j)||!await one(c,'SELECT 1 FROM roles WHERE id=$1 AND version=$2 AND enabled',[t.role_id,t.role_version])||
     j.version!==t.version||t.generation!==j.generation||t.actor!==steps[step].actor||
     (real&&(ctrl.active_ai||!freshAI(ctrl)||ctrl.next_check>new Date()))){
    await boss.cancel(step,msg.id,{db:db(c)})
    await hold(c,t,'Αναμονή εξουσιοδότησης ή ορίου')
    return
  }
  if(t.depends&&!await one(c,"SELECT 1 FROM outputs o JOIN tasks t ON o.task=t.id WHERE o.task=$1 AND t.project=$2 AND t.version=$3 AND t.state='accepted' AND o.digest=$4",[t.depends,t.project,t.version,t.input_hash]))throw Error('dependency')
  if(real&&!(await one(c,'SELECT pg_try_advisory_xact_lock(27003) AS free')).free){
    await boss.cancel(step,msg.id,{db:db(c)})
    await hold(c,t,'Η θέση είναι απασχολημένη')
    return
  }
  const lease=randomUUID()
  await c.query("UPDATE tasks SET state='assigned',lease=$2,attempts=attempts+1,deadline=clock_timestamp()+interval '60 seconds' WHERE id=$1",[t.id,lease])
  await c.query("UPDATE tasks SET state='running' WHERE id=$1",[t.id])
  await c.query("INSERT INTO attempts(lease,task,actor,message,slots) VALUES($1,$2,$3,$4,1)",[lease,t.id,t.actor,t.message])
  if(real)await c.query('UPDATE control SET active_ai=$1',[lease])
  await c.query("UPDATE runs SET status='running',updated=clock_timestamp() WHERE project=$1",[j.project])
  await event(c,t.project,t.actor,'Ανάθεση '+t.step,{lease,generation:t.generation})
  await bump(c)
  return {...t,lease,j,real}
 })
}
export async function renew(t){
 return pool.query("UPDATE tasks SET deadline=clock_timestamp()+interval '60 seconds' WHERE id=$1 AND lease=$2 AND actor=$3 AND state='running' AND deadline>clock_timestamp()",[t.id,t.lease,t.actor])
}
async function execute(t){
 const {fixture,goal}=t.j
 if(t.step==='produce'){
  try{await convene(t)}catch{return {ok:false,started:false,allowed:false,reasons:['PLAN_HOLD'],reason:'Αδυναμία επαλήθευσης προτάσεων',transient:true}}
  if(t.real){
   const ctrl=await one(pool,'SELECT * FROM control')
   if(lab||!freshAI(ctrl)||ctrl.active_ai!==t.lease||!allowed(ctrl,t.j)||
     !(await renew(t)).rowCount)return {started:false,allowed:false,reasons:['RECHECK'],reason:'Επανέλεγχος'}
   const previous=await one(pool,`SELECT t.step FROM tasks t WHERE project=$1 AND generation=$2 AND state='failed' LIMIT 1`,[t.project,t.generation-1])
   const feedback=previous?.step==='quality'?'Previous build did not meet the external quality contract. Check test ids, default state, dynamic totals and keyboard.':previous?'Previous proposal or compilation failed. Use strict TypeScript with no unchecked array indexes.':''
   const spec=(fixture==='hotel-full'?file('booking-contract.txt'):file('contract.txt'))+'\n'+feedback
   return sendPro({action:'exec',attempt:t.lease,project:t.project,goal:goal+'\n'+spec+'\nRevision '+t.generation,expected:8,kind:'project'})
  }
  return call('author',{fixture,defect:t.generation===1&&fixture==='hotel'})
 }
 if(t.step==='release')return {ok:true}
 const src=await artifact(pool,t,'produce')
 if(hash(src.data)!==src.digest)throw Error('source')
 if(t.step==='build')return call('build',{fixture,source:src.data.toString()})
 const a=await artifact(pool,t,'build')
 if(hash(a.data)!==a.digest)throw Error('digest')
 return call(t.actor,{fixture,sourceHash:src.digest,hash:a.digest,artifact:a.data.toString('base64')})
}

export async function finish(t,result){
 return tx(async c=>{
  const ctrl=await lock(c), cur=await current(c,t.id)
  if(!cur||cur.state!=='running'||cur.lease!==t.lease||!cur.fresh||cur.actor!==t.actor||
     cur.message!==t.message||cur.project!==t.project||cur.step!==t.step||cur.version!==t.version||
     cur.generation!==t.generation||cur.input_hash!==t.input_hash||t.actor!==steps[cur.step].actor)throw Error('stale')
  const j=await job(c,t.project)
  if(!allowed(ctrl,j)||j.generation!==t.generation||j.version!==t.version||j.step!==cur.step||j.status!=='running')throw Error('stale')
  const real=cur.step==='produce'&&j.profile==='local-pro'&&!(j.criteria.smoke&&j.generation===1)
  if(real && ctrl.active_ai!==cur.lease)throw Error('slot')
  const settle=await boss.complete(t.step,t.message,null,{db:db(c)})
  if(settle.affected!==1)throw Error('queue acknowledgement')
  await bump(c)
  let data=null,info={revision,origin:j.profile==='local-test'||(j.criteria.smoke&&j.generation===1)?'SIMULATED_AI':'CODEX_PRO'}
  const usage={}
  let failureReason
  let ok=result?.ok===true
  if(real){
   const probe=result||{}
   const {source,after,thread}=probe
   if(probe.started===true&&Number.isSafeInteger(probe.executionMs)&&probe.executionMs>=0)usage.executionMs=probe.executionMs
   ok=result?.allowed===true&&result.started===true&&typeof source==='string'&&
     typeof thread==='string'&&after&&typeof after.allowed==='boolean'&&Array.isArray(after.reasons)
   const unconfirmed=!ok&&!(result?.started===false&&result.allowed===false&&Array.isArray(result.reasons)&&result.reasons.length>0)
   const {allowed,auth,plan,checkedAt,reasons,reason}=ok?after:probe
   const status={allowed,auth,plan,checkedAt,reasons,reason}
   if(unconfirmed)Object.assign(status,{allowed:false,reason:'Άγνωστη έκβαση. Απαιτείται συμφωνία.',reasons:['RECONCILE']})
   await c.query("UPDATE control SET active_ai=$1,ai=$2,measured_at=now(),next_check=CASE WHEN $3 THEN NULL ELSE now()+interval '5 minutes' END",
      [unconfirmed?t.lease:null,status,ok])
   if(!ok){
     Object.assign(usage,{thread:thread||null,reasons:status.reasons||['UNCERTAIN'],
       failureCode:probe.failureCode,phase:probe.phase,elapsedMs:probe.elapsedMs,resultPresent:probe.resultPresent})
     if(unconfirmed||probe.failureCode!=='NOT_CONNECTED'){
       await c.query("UPDATE attempts SET usage=$2,seconds=extract(epoch from clock_timestamp()-started) WHERE lease=$1",[t.lease,usage])
       await hold(c,t,status.reason||'Αβέβαιη έκβαση Codex',unconfirmed)
       return
     }
     // A connection failure ends this attempt. Only an explicit review can resubmit it.
     failureReason=status.reason
   }
   info={...info,thread:thread||null}
  }
  if(ok&&t.step==='produce'){
    ok=typeof result.source==='string'&&Buffer.byteLength(result.source)<=131072&&result.source.includes('Studio')
    if(ok){
      try{
        const code=real?integrate(j.fixture,result.source):result.source
        data=Buffer.from(code)
      }
      catch(error){
        info.rejection=error.message==='proposal'?'TIP_FORMAT':'INTEGRATION'
        ok=false
      }
    }
  }else if(ok&&t.step==='build'){
    data=Buffer.from(result.artifact,'base64')
    ok=data.length>100&&hash(data)===result.hash
  }else if(ok&&['quality','verify'].includes(t.step)){
    const build=await artifact(c,t,'build')
    if(result.hash!==build.digest||hash(build.data)!==build.digest||!Number.isInteger(result.checks))throw Error('wrong artifact')
    ok=result.passed===true&&result.checks>0&& (t.step!=='quality'||result.checks>=(j.fixture==='hotel-full'?17:42))
    info={...info,checks:result.checks,passed:ok,hash:result.hash,details:result.details||{}}
    await c.query('INSERT INTO reviews VALUES($1,$2,$3,$4,$5,$6)',[t.id,build.task,build.digest,t.actor,ok,info])
  }
  const done=await one(c,"UPDATE attempts SET finished=clock_timestamp(),outcome=$2,usage=usage||$3::jsonb,seconds=extract(epoch from clock_timestamp()-started) WHERE lease=$1 AND finished IS NULL RETURNING seconds",[t.lease,ok?'accepted':'failed',usage])
  if(!done)throw Error('attempt')
  const transient=!ok&&result?.transient===true&&!real&&cur.attempts<3
  const state=ok?'accepted':transient?'retry':'failed'
  if(!(await c.query('UPDATE tasks SET state=$2 WHERE id=$1 AND deadline>clock_timestamp() AND lease=$3',[t.id,state,t.lease])).rowCount)throw Error('late')
  await event(c,j.project,t.actor,ok?'Επιβεβαίωση '+t.step:'Απόρριψη '+t.step,{...info,seconds:done.seconds})
  if(!ok){
    if(transient)return schedule(c,j,t,2**cur.attempts+Math.random())
    const revise=['quality','build'].includes(t.step)&&t.generation<3&&
       (j.profile==='local-pro'||(j.fixture==='hotel'&&j.generation===1))
    if(revise){
      await c.query('UPDATE runs SET generation=generation+1 WHERE project=$1',[j.project])
      await event(c,j.project,'GM','Νέα έκδοση μετά από απόρριψη. Οι προηγούμενες κρίσεις δεν μεταφέρονται.')
      return next(c,{...j,generation:j.generation+1},'produce',hash(j.goal))
    }
    await c.query("UPDATE runs SET status='failed',reason=$2,updated=now() WHERE project=$1",[j.project,failureReason||'Αποτυχία ελέγχου '+t.step])
    return
  }
  const digest=hash(data||JSON.stringify(info))
  await c.query('INSERT INTO outputs(task,lease,digest,data,info) VALUES($1,$2,$3,$4,$5)',[t.id,t.lease,digest,data,info])
  if(t.step!=='release')return next(c,j,steps[t.step].next,digest,t.id)
  const build=await artifact(c,t,'build'), source=await artifact(c,t,'produce')
  const votes=(await c.query("SELECT r.*,t.actor,t.project,t.version,t.generation FROM reviews r JOIN tasks t ON r.task=t.id WHERE r.artifact=$1 AND t.state='accepted'",[build.task])).rows
  if(j.plan.decision?.revision!==revision||j.criteria.revision!==revision||source.info.revision!==revision||build.info.revision!==revision||
    votes.some(v=>v.evidence.revision!==revision))throw Error('release changed')
  if(!reviewValid(j,build,votes)||hash(build.data)!==build.digest||hash(source.data)!==source.digest)throw Error('approval')
  const receipt=randomUUID()
  const seconds=await one(c,'SELECT sum(seconds) AS total FROM attempts a JOIN tasks t ON a.task=t.id WHERE t.project=$1',[j.project])
  const manifest={...info,receipt,project:j.project,brief:j.version,generation:t.generation,hash:build.digest,
    source:source.digest,decision:j.plan.decision,lock:hash(file('template/package-lock.json')),reviews:votes,seconds:seconds.total,criteria:j.criteria,
    scope:'Ιδιωτική συνθετική δοκιμή χωρίς παραγωγικά δεδομένα',instructions:'Δες START.txt στο πακέτο.'}
  await c.query('INSERT INTO deliveries(project,version,generation,task,artifact,receipt,manifest) VALUES($1,$2,$3,$4,$5,$6,$7)',
    [j.project,j.version,j.generation,t.id,build.task,receipt,manifest])
  await c.query("UPDATE runs SET status='done',updated=now() WHERE project=$1",[j.project])
  await event(c,j.project,'GM','Ιδιωτική παράδοση με δύο διακριτούς μηχανικούς ελέγχους.',{receipt})
 })
}
export async function recover(){
 return tx(async c=>{
  const ctrl=await lock(c)
  if(ctrl.paused)return
  const list=(await c.query("SELECT * FROM tasks WHERE state='paused' OR (state='running' AND deadline<=clock_timestamp()) ORDER BY created FOR UPDATE")).rows
  for(const t of list){
    const j=await job(c,t.project)
    if(j.version!==t.version||j.generation!==t.generation||j.step!==t.step)continue
    const changed=j.criteria.revision!==revision
    if(!allowed(ctrl,j)&&!(changed&&t.state==='running'&&j.status==='running'))continue
    const ai=t.step==='produce'&&j.profile==='local-pro'&&!(j.criteria.smoke&&j.generation===1)
    if(t.state==='running'){
     await boss.cancel(t.step,t.message,{db:db(c)})
     await hold(c,t,ai?'Συμφωνία εκκρεμούς κλήσης':changed?changedRevision:'Ληγμένη ανάθεση',ai)
     await event(c,t.project,'controller','Ανάκτηση ληγμένης ανάθεσης')
     if(ai||changed){await bump(c);continue}
    }
    if(ai&&(ctrl.active_ai||!freshAI(ctrl)||ctrl.next_check>new Date()))continue
    if(t.attempts>=3&&!ai){
      await c.query("UPDATE tasks SET state='failed' WHERE id=$1",[t.id])
      await c.query("UPDATE runs SET status='failed',reason='Εξάντληση ορίου ανάκτησης' WHERE project=$1",[t.project])
    }else await schedule(c,j,t)
    await bump(c)
  }
 })
}
export async function work(t){
 const timer=setInterval(()=>renew(t).catch(()=>{}),15000)
 try {
   let result
   try {result=await execute(t)}catch(e){result={ok:false,transient:['ECONNRESET','EAGAIN'].includes(e.code)}}
   await finish(t,result)
 }finally{clearInterval(timer)}
}
export async function delivery(id){
 const row=await one(pool,'SELECT d.manifest,o.data,o.digest FROM deliveries d JOIN outputs o ON o.task=d.artifact WHERE d.project=$1',[id])
 if(!row||row.digest!==row.manifest.hash||hash(row.data)!==row.digest)throw Error('missing')
 return row
}

export function freshAI(ctrl){
 const age=Date.now()-new Date(ctrl.measured_at).getTime()
 return (lab||(!existsSync('/etc/bcoders/installer')&&ctrl.enabled_revision===revision&&level()==='L1'))&&ctrl.ai.allowed===true&&
  ctrl.ai.auth==='chatgpt'&&ctrl.ai.plan==='pro'&&age>=0&&age<60000
}
