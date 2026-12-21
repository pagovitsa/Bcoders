// R34.8 is an operator action. Nothing in the Manager or either queue schedules it.
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {createConnection} from 'node:net'
import {hostname,userInfo} from 'node:os'
import {installing} from '../current/runtime/account.mjs'
import {lab,one,pool,revision,tx} from '../current/runtime/db.mjs'
import {level} from '../current/runtime/level.mjs'
import {exchange,transportTimeout} from '../current/runtime/permit.mjs'
import {policy} from '../current/runtime/policy.mjs'
import {disk,freshAI} from '../current/runtime/queue.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {failure,status,validateRequest} from './pro/policy.mjs'
import {proposal} from './pro/protocol.mjs'
import {build,inspectZip} from './quality.mjs'

const checks=[
 {id:'total',action:'text',value:'0 kg'},
 {id:'paper',action:'keyboard'},
 {id:'total',action:'text',value:'2 kg'},
 {id:'paper',action:'click'},
 {id:'total',action:'text',value:'4 kg'},
 {id:'total',action:'reload'},
 {id:'total',action:'text',value:'4 kg'},
 {id:'total',action:'second-tab'},
 {id:'total',action:'text',value:'4 kg'}
]
const goal=[
 'Συνθετικό ελληνικό πρωτότυπο «Ανακύκλωση χαρτιού». Μία προσβάσιμη οθόνη για κινητό, tablet και υπολογιστή.',
 'Δείξε το βάρος της συλλογής αποκλειστικά ως αριθμό, κενό και kg σε data-testid="total". Αρχική τιμή 0 kg.',
 'Το κουμπί «Προσθήκη 2 κιλών» με data-testid="paper" προσθέτει 2 kg με κάθε πάτημα ή Enter.',
 'Αποθήκευσε το σύνολο τοπικά ώστε να διατηρείται σε ανανέωση και νέο άνοιγμα καρτέλας.',
 'Χρησιμοποίησε μόνο HTML χωρίς SVG ή URL, native button μόνο με onClick και πρόσβαση σε localStorage μετά την προσάρτηση του component.',
 'Αυστηρό TypeScript, μόνο React, ενσωματωμένο στυλ, χωρίς δίκτυο, εξωτερικά στοιχεία ή πραγματικά δεδομένα.'
].join(' ')
export function request(){
 const req={action:'exec',project:'r34-paper',attempt:randomUUID(),kind:'research',expected:8,goal}
 validateRequest(req)
 return req
}

const percent=n=>Number.isInteger(n)&&n>=0&&n<=100
const codes=ai=>Array.isArray(ai?.reasons)?ai.reasons.map(message=>
 typeof message==='string'?failure({message},'QUOTA_UNKNOWN'):'QUOTA_UNKNOWN'):[]
export function quotaStops(ai,now=Date.now()){
 const stops=codes(ai)
 if(ai?.allowed!==true||!Array.isArray(ai.reasons))return stops.length?stops:['QUOTA_UNKNOWN']
 if(ai.auth!=='chatgpt'||ai.plan!=='pro')stops.push('AUTH_REQUIRED')
 if(!(Date.parse(ai.confirmedAt)<=now&&Date.parse(ai.expiresAt)>now))stops.push('CREDIT_HOLD')
 const age=now-Date.parse(ai.checkedAt)
 if(!(age>=0&&age<60000)||!percent(ai.remaining)||
    !Array.isArray(ai.windows)||!ai.windows.length||
    !ai.windows.every(w=>percent(w?.remaining)&&w.usedPercent===100-w.remaining&&
     (w.resetsAt===null||Number.isSafeInteger(w.resetsAt)&&w.resetsAt*1000>now))||
    ai.remaining!==Math.min(...ai.windows.map(w=>w.remaining)))stops.push('QUOTA_UNKNOWN')
 else if(ai.remaining===0)stops.push('QUOTA_HOLD')
 return stops
}

// Core submissions lock control. Office intake locks 27005. Keep both through the spawn acknowledgement.
const officePending=`SELECT 1 FROM office_jobs WHERE state='running' OR
  (state IN ('queued','held') AND NOT cancelled AND NOT context ? 'withdrawn') LIMIT 1`
const runPending="SELECT 1 FROM runs WHERE status IN ('queued','running','held') LIMIT 1"
async function guard(c,lease=null,beforeExec=true,replaceLost=false){
 policy()
 const s=await one(c,'SELECT * FROM control FOR UPDATE')
 const locks=await one(c,'SELECT pg_try_advisory_xact_lock(27003) AS slot, pg_try_advisory_xact_lock(27005) AS intake')
 const reasons=[]
 if(lab||installing()||s.profile!=='local-pro'||s.enabled_revision!==revision||level()!=='L1')reasons.push('CONFIG_HOLD')
 if(s.paused||s.ai_paused||s.next_check>new Date())reasons.push('PAUSED')
 if(!s.heartbeat||s.heartbeat>Date.now()+1000||Date.now()-s.heartbeat>=30000)reasons.push('HEARTBEAT')
 if(!locks.slot||!locks.intake||s.active_ai!==lease)reasons.push('SLOT_BUSY')
 if(beforeExec){
  if(await one(c,officePending))reasons.push('OFFICE_PENDING')
  if(await one(c,runPending))reasons.push('RUN_PENDING')
  if(disk()<2048)reasons.push('DISK')
  reasons.push(...quotaStops(s.ai))
  if(!freshAI(s))reasons.push('NO_FRESH_ALLOW')
 }
 if(lease){
  if(!await one(c,`SELECT 1 FROM office_probe WHERE lease=$1 AND revision=$2 AND state='running'
   AND deadline>clock_timestamp()+interval '3 seconds' FOR UPDATE`,[lease,revision]))reasons.push('STALE')
 }else if(replaceLost){
  if(!await one(c,`SELECT 1 FROM office_probe WHERE state='failed' AND ended IS NOT NULL AND candidate IS NULL
   AND archive IS NULL AND evidence->>'failure'='LOCAL_CHECK' AND evidence->>'origin'='CODEX_PRO'
   AND NOT EXISTS(SELECT 1 FROM office_probe_incident)`))reasons.push('NO_LOST_BUILD')
 }else if(await one(c,'SELECT 1 FROM office_probe'))reasons.push('ALREADY_CLAIMED')
 return {reasons,remaining:percent(s.ai?.remaining)?s.ai.remaining:null}
}

async function archiveIncident(c){
 // Move the entire terminal v1 row to a write-once history slot in this transaction.
 const moved=await c.query(`WITH prior AS (DELETE FROM office_probe WHERE state='failed' AND ended IS NOT NULL
  AND candidate IS NULL AND archive IS NULL AND evidence->>'failure'='LOCAL_CHECK'
  AND evidence->>'origin'='CODEX_PRO' RETURNING *)
  INSERT INTO office_probe_incident(receipt) SELECT to_jsonb(prior) FROM prior`)
 if(moved.rowCount!==1)throw Error('incident')
}
export async function rehearseIncident(){
 if(!lab)throw Error('lab-only')
 return tx(archiveIncident)
}
async function start(req,execute,replaceLost=false){
 return tx(async c=>{
  const report=await guard(c,null,true,replaceLost)
  if(!execute||report.reasons.length)return report
  if(replaceLost)await archiveIncident(c)
  await c.query(`INSERT INTO office_probe(lease,revision,state,deadline,evidence)
   VALUES($1,$2,'running',clock_timestamp()+interval '10 minutes',$3)`,
   [req.attempt,revision,{...report,goal:hash(goal),checks:hash(JSON.stringify(checks)),kind:req.kind,expected:req.expected}])
  const claimed=await c.query('UPDATE control SET active_ai=$1 WHERE active_ai IS NULL',[req.attempt])
  if(claimed.rowCount!==1)throw Error('slot')
  return report
 })
}

async function invoke(req){
 const sock=createConnection('/run/bc-pro.sock')
 sock.setTimeout(transportTimeout,()=>sock.destroy(Error('timeout')))
 let grants=0
 try{
  await once(sock,'connect')
  return await exchange(sock,req,(_,ack)=>tx(async c=>{
   // The three post-turn commands obtain a new measurement after the cached one may have aged out.
   const gate=await guard(c,req.attempt,grants<4)
   if(gate.reasons.length)throw Error(grants<4?'refused-before-spawn':'stopped')
   await ack()
   grants++
  }))
 }catch(error){
  if(error.message==='refused-before-spawn'&&grants<4)return status(['CONFIG_HOLD'],{started:false})
  throw error
 }finally{sock.destroy()}
}

export function outcome(row,now=Date.now()){
 if(row?.started===false&&row.allowed===false&&codes(row).length&&!('source' in row)&&!row.thread)return 'rejected'
 if(row?.allowed!==true||row.started!==true||row.phase!=='completed'||
    typeof row.thread!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(row.thread)||
    typeof row.source!=='string'||!row.source.isWellFormed()||
    !Array.isArray(row.after?.reasons)||row.after.allowed!==(row.after.reasons.length===0)||
    quotaStops(row,Date.parse(row.checkedAt)).length||Date.parse(row.checkedAt)>now||
    (row.after.allowed&&quotaStops(row.after,now).length))return 'held'
 try{proposal(JSON.stringify({source:row.source}))}catch{return 'held'}
 return 'checking'
}

async function settle(lease,row){
 return tx(async c=>{
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  const run=await one(c,`SELECT deadline>clock_timestamp() AS fresh FROM office_probe
   WHERE lease=$1 AND revision=$2 AND state='running' FOR UPDATE`,[lease,revision])
  if(!run||s.active_ai!==lease)throw Error('ownership')
  const state=run.fresh?outcome(row):'held'
  const ai=state==='checking'?(row.after.allowed?row.after:status(codes(row.after))):state==='rejected'?status(codes(row)):
   {allowed:false,reasons:['RECONCILE'],reason:'Αβέβαιη έκβαση έρευνας. Απαιτείται συμφωνία.'}
  const evidence={state,reasons:state==='held'?['RECONCILE',...codes(row)]:codes(ai)}
  if(state==='checking'){
   evidence.origin=lab?'SIMULATED_AI':'CODEX_PRO'
   evidence.source=hash(row.source)
   evidence.before=percent(row.remaining)?row.remaining:null
   evidence.after=percent(ai.remaining)?ai.remaining:null
   if(Number.isSafeInteger(row.elapsedMs)&&row.elapsedMs>=0)evidence.elapsedMs=row.elapsedMs
   evidence.usage=Object.fromEntries(['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']
    .map(k=>[k,row.usage?.[k]]).filter(([,n])=>Number.isSafeInteger(n)&&n>=0))
  }
  const saved=await c.query(`UPDATE office_probe SET state=$2,evidence=evidence||$3::jsonb,candidate=$4,
   deadline=CASE WHEN $2='checking' THEN clock_timestamp()+interval '10 minutes' ELSE deadline END,
   ended=CASE WHEN $2='checking' THEN NULL ELSE clock_timestamp() END
   WHERE lease=$1 AND state='running' AND (deadline>clock_timestamp() OR $2='held')`,[lease,state,evidence,state==='checking'?row.source:null])
  if(saved.rowCount!==1)throw Error('expired')
  const updated=await c.query(`UPDATE control SET active_ai=$1,ai=$2,measured_at=now(),
   next_check=CASE WHEN $3 THEN NULL ELSE now()+interval '5 minutes' END WHERE active_ai=$4`,
   [state==='held'?lease:null,ai,ai.allowed,lease])
  if(updated.rowCount!==1)throw Error('ownership')
  return evidence
 })
}

export async function verify(source,permit,compile,inspect){
 await permit()
 const result=await compile({author:{source},plan:{checks}})
 if(result.failure)return {state:'failed',failure:'BUILD_OR_QA'}
 const {archive,digest,sourceHash,qa,review}=result
 if(hash(source)!==sourceHash||hash(archive)!==digest||qa!==3*(4+checks.length)||review!==4)throw Error('binding')
 await permit()
 const wrong=checks.with(-1,{...checks.at(-1),value:'8 kg'})
 const negative=await inspect(archive,digest,sourceHash,wrong)
 const expected=['Υπολογιστής','Κινητό','Tablet'].map(view=>view+' · Αστοχία στο βήμα '+wrong.length+'.').join(' ')
 const detected=negative.failure===expected
 return {state:detected?'passed':'failed',digest,qa,review,negativeDetected:detected}
}

async function quality(lease,source){
 const sourceHash=hash(source)
 const permit=async()=>{
  policy()
  if(installing()||!await one(pool,`SELECT 1 FROM office_probe,control
    WHERE lease=$1 AND revision=$2 AND evidence->>'source'=$3 AND state='checking' AND deadline>clock_timestamp() AND NOT paused
    AND NOT EXISTS(${officePending}) AND NOT EXISTS(${runPending})`,[lease,revision,sourceHash]))throw Error('stopped')
 }
 let artifact
 const capture=async input=>(artifact=await build(input))
 const result=await verify(source,permit,capture,inspectZip).catch(()=>({state:'failed',failure:'LOCAL_CHECK'}))
 const files=artifact?.archive&&hash(artifact.archive)===artifact.digest?[artifact.archive,...artifact.images]:[null,null,null]
 const saved=await pool.query(`UPDATE office_probe SET state=$3,evidence=evidence||$4::jsonb,ended=clock_timestamp(),
  archive=$6,desktop=$7,mobile=$8
  WHERE lease=$1 AND revision=$2 AND state='checking' AND evidence->>'source'=$5 AND deadline>clock_timestamp()`,
  [lease,revision,result.state,result,sourceHash,...files])
 if(saved.rowCount!==1)throw Error('ownership')
 return result
}

// Lab has no path to invoke(). Exercise the same database and QA transitions on a synthetic answer.
export async function rehearse(req,row){
 if(!lab)throw Error('lab-only')
 const report=await start(req,false)
 if(!report.reasons.includes('CONFIG_HOLD'))throw Error('unexpected-grant')
 await tx(async c=>{
  await c.query(`INSERT INTO office_probe(lease,revision,state,deadline)
    VALUES($1,$2,'running',clock_timestamp()+interval '10 minutes')`,[req.attempt,revision])
  await c.query('UPDATE control SET active_ai=$1',[req.attempt])
 })
 const result=await settle(req.attempt,row)
 return result.state==='checking'?quality(req.attempt,row.source):result
}
export function execution(args){
 if(!args.length||args.length===1&&args[0]==='--preflight')return false
 if(args.length===1&&['--execute','--replace-lost-build'].includes(args[0]))return true
 throw Error('arguments')
}
async function main(){
 const execute=execution(process.argv.slice(2))
 if(lab||hostname()!=='bcoders-hq'||userInfo().username!=='bc-core'||process.execArgv.length)throw Error('operator')
 const req=request()
 const report=await start(req,execute,process.argv[2]==='--replace-lost-build')
 if(!execute||report.reasons.length)return {...report,state:report.reasons.length?'blocked':'ready'}
 const row=await invoke(req).catch(()=>null)
 const evidence=await settle(req.attempt,row)
 if(evidence.state!=='checking')return evidence
 return {...evidence,...await quality(req.attempt,row.source)}
}
if(import.meta.main){
 const result=await main().catch(()=>({state:'stopped',reasons:['CHECK_LEDGER']}))
 console.log(JSON.stringify(result))
 if(!['ready','passed'].includes(result.state))process.exitCode=1
 await pool.end()
}
