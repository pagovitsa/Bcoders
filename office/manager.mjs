import {prepare,remember,maintain,guidance,evolution} from './evolution.mjs'
import {qualified,certify,assurance,archives,archive,validity,release,parameters} from './evidence.mjs'
import {insights} from './insights.mjs'
import {needsPanel,select,sealVote,ballot,isPanel,design} from './panel.mjs'
import {operate,record,overview} from './operations.mjs'
import {intake,dossier,handbook,capability,edition,measured,validReview,decisionGate,isBuild,isAuthor,fingerprint} from './procedures.mjs'
import {createServer} from 'node:http'
import {createConnection} from 'node:net'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {pool,one,tx,revision,roles,lab} from '../current/runtime/db.mjs'
import {policy} from '../current/runtime/policy.mjs'
import {level} from '../current/runtime/level.mjs'
import {freshAI,disk} from '../current/runtime/queue.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {installing,inspect,retrySeconds} from '../current/runtime/account.mjs'
import {exchange,transportTimeout} from '../current/runtime/permit.mjs'
import {contractFor} from './pro/office.mjs'
import {build,publish,importApproved} from './quality.mjs'
import {activeProfile,activeBinding,assertActive,organize,addPanel,assignment,roster,board,workOrder,dispatchOrder,nextStage} from './company.mjs'

const questions=new Map([['Δείξε μου το αποτέλεσμα','show'],['Τι δουλεύεις τώρα;','status'],['Ποιοι συμμετέχουν;','team']])
const name=id=>roles.find(r=>r.id===id)?.role
const configured=s=>!s.paused&&!s.ai_paused&&(lab?s.profile==='local-test':!installing()&&s.profile==='local-pro'&&s.enabled_revision===revision&&level()==='L1')
const available=s=>configured(s)&&freshAI(s)
const latest=c=>one(c,`SELECT d.id,d.title,j.context->'route' route FROM office_deliveries d
 LEFT JOIN office_jobs j USING(id) ORDER BY d.created DESC LIMIT 1`)
async function reply(c,body,delivery=null){
 await c.query("INSERT INTO office_messages(id,role,body,delivery) VALUES($1,'manager',$2,$3)",[randomUUID(),body,delivery])
}
async function answer(c,kind){
 let project=await latest(c)
 if(project&&await validity(c,project.id,edition)==='stale'){
  if(kind==='show')return reply(c,'Η προηγούμενη πιστοποίηση έληξε. Χρειάζεται νέος έλεγχος.')
  project=null
 }
 if(kind==='show'){
  if(!project)return reply(c,'Δεν υπάρχει ακόμη εγκεκριμένη παράδοση.')
  return reply(c,project.title+' · Πραγματικές όψεις υπολογιστή και κινητού από την ελεγμένη έκδοση. Το ZIP περιλαμβάνει τον κώδικα και το αποτέλεσμα.',project.id)
 }
 const {current,next}=await workOrder(c)
 const status=[current,next].filter(Boolean).map(job=>{
  const team=kind==='team'?job.team.map(r=>r.name+' (#'+r.id+')').join(', '):job.worker
  return [(job===current?'Εκτελείται ':'Επόμενο ')+job.title,job.stage,team].filter(Boolean).join(' · ')+'.'
 }).join('\n')
 if(kind==='team'){
  if(status)return reply(c,'Επιλεγμένη ομάδα ανά εργασία\n'+status)
  if(project?.route)return reply(c,'Στο τελευταίο έργο επιλέχθηκαν '+[...new Set(project.route.map(s=>s.role))].join(', ')+'.')
  return reply(c,'Δεν έχει οριστεί νέα ομάδα. Δες τις διαθέσιμες ειδικότητες στην προβολή «Ομάδα».')
 }
 const s=await one(c,'SELECT * FROM control')
 const held=await one(c,"SELECT 1 FROM office_jobs WHERE state='held' AND NOT cancelled AND NOT context ? 'withdrawn' LIMIT 1")
 await reply(c,(status||'Δεν εκτελώ νέα εντολή.')+(held?' Υπάρχει εργασία που χρειάζεται έλεγχο.':'')+
  (!available(s)&&!current?' Δεν είναι διαθέσιμη νέα ανάθεση στο Pro. Τα μηνύματα αποθηκεύονται.':'')+
  (project?' Τελευταία ελεγμένη παράδοση · '+project.title+'.':''))
}

export async function enqueue({id,text,options},channel='message'){
 const spec=intake(options)
 if(spec?.scope==='fullstack'&&!lab)return 403
 if(!spec||(channel!=='project'&&options!==undefined))return 400
 if(!['design','message','project'].includes(channel))return 400
 if(typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||typeof text!=='string'||!text.trim()||[...text].length>3000||text.includes('\0'))return 400
 return tx(async c=>{
  await c.query('SELECT pg_advisory_xact_lock(27005)')
  if(channel==='design'){
   if(await one(c,'SELECT 1 FROM office_messages WHERE id=$1',[id]))return 409
   const note=await one(c,'INSERT INTO office_design_notes(id,body) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id',[id,text])
   return note||(await one(c,'SELECT body FROM office_design_notes WHERE id=$1',[id]))?.body===text?200:409
  }
  if(await one(c,'SELECT 1 FROM office_design_notes WHERE id=$1',[id]))return 409
  const project=channel==='project'
  const file=project?dossier(id,text,spec):null
  if(project&&spec.base&&await validity(c,spec.base,edition)==='stale')return 409
  if(project&&spec.base&&!await one(c,'SELECT 1 FROM office_deliveries WHERE id=$1 AND digest=$2',[spec.base,spec.digest]))return 409
  const added=await one(c,"INSERT INTO office_messages(id,role,body) VALUES($1,'owner',$2) ON CONFLICT DO NOTHING RETURNING id",[id,text])
  if(!added){
   const old=await one(c,'SELECT role,body,EXISTS(SELECT 1 FROM office_project_requests WHERE id=$1) AS project FROM office_messages WHERE id=$1',[id])
   if(project&&!await one(c,"SELECT 1 FROM office_jobs WHERE id=$1 AND context->'file'=$2::jsonb",[id,JSON.stringify(file)]))return 409
   return old.role==='owner'&&old.body===text&&old.project===project?200:409
  }
  if(project)await c.query('INSERT INTO office_project_requests(id) VALUES($1)',[id])
  const quick=!project&&questions.get(text.trim())
  if(quick)await answer(c,quick)
  else {
   const hold=project&&capability(spec)
   await c.query("INSERT INTO office_jobs(id,state,stage,context) VALUES($1,$2,'manager',$3)",[id,hold?'held':'queued',project?{...activeBinding(id),file,hold:hold||undefined}:{}])
   if(project)await record(c,id,hold?'scope-hold':'intake',{edition,platform:spec.platform,scope:spec.scope,briefHash:file.briefHash})
  }
  return 200
 })
}
async function state(){
 const s=await one(pool,'SELECT * FROM control')
 const office=await board(), job=office.current||office.next
 const {excluded,...proof}=await assurance(pool,edition,handbook.version)
 const ops=await overview()
 ops.archives=await archives(pool,edition)
 ops.bases=ops.bases.filter(b=>!excluded.includes(b.id))
 const messages=(await pool.query('SELECT id,role,body AS text,at,delivery FROM office_messages ORDER BY seq DESC LIMIT 80')).rows.reverse()
 for(const m of messages)if(excluded.includes(m.delivery))m.delivery=null
 return {fullstackLab:!!lab,messages,ops,evolution:await evolution(pool),assurance:proof,insights:await insights(pool,excluded),busy:!!job,activity:job?.stage||'',available:available(s)&&ops.ai?.allowed===true,office,
  notes:(await pool.query('SELECT id,body AS text,created AS at FROM office_design_notes ORDER BY seq DESC LIMIT 50')).rows}
}
const files={'desktop.png':'desktop','mobile.png':'mobile','project.zip':'archive'}
export async function http(req,res){
 const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
 try {
  if(req.method==='GET'&&req.url==='/office/state')return send(200,await state())
  if(req.method==='POST'&&['/office/message','/office/design','/office/project','/office/control'].includes(req.url)){
   let body=''
   req.setEncoding('utf8')
   for await (const chunk of req){body+=chunk;if(body.length>24000)return send(413,{})}
   let parsed
   try{parsed=JSON.parse(body)}catch{return send(400,{})}
   const status=req.url==='/office/control'?await operate(parsed):await enqueue(parsed,req.url.slice('/office/'.length))
   return send(status,{ok:status===200})
  }
  const historical=/^\/office\/archive\/([a-f0-9-]{36})\/project\.zip$/.exec(req.url)
  if(req.method==='GET'&&historical){
   const row=await archive(pool,edition,historical[1])
   if(!row||hash(row.archive)!==row.digest)return send(409,{})
   res.writeHead(200,{'Content-Length':row.archive.length})
   return res.end(row.archive)
  }
  const found=/^\/office\/delivery\/([a-f0-9-]{36})\/(desktop\.png|mobile\.png|project\.zip)$/.exec(req.url)
  if(req.method==='GET'&&found){
   const row=await one(pool,`SELECT d.${files[found[2]]} AS data,v.kind,d.digest,d.archive
    FROM office_deliveries d JOIN office_validity($1,$2,$3,$4) v USING(id) WHERE d.id=$5`,[...parameters(edition),found[1]])
   if(row&&(row.kind==='stale'||hash(row.archive)!==row.digest))return send(409,{})
   if(row){res.writeHead(200,{'Content-Length':row.data.length});return res.end(row.data)}
  }
  send(404,{})
 }catch{send(503,{})}
}

function verifiedStep(job,profile){
 if(job.context.file&&!qualified())throw Error('Απαιτείται έλεγχος έκδοσης.')
 return assertActive(job.context,job.id,profile,job.stage)
}
function officeRole(stage,project){
 if(stage==='manager')return project?'director':'conversation'
 if(isPanel(stage))return 'panel'
 if(isAuthor(stage))return 'author'
 return ['critique','synthesis'].includes(stage)?stage:'proposal'
}
export async function claim(){
 return tx(async c=>{
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  if(s.paused)return
  const job=await one(c,`SELECT j.*,m.body,m.seq FROM office_jobs j JOIN office_messages m USING(id)
   WHERE state='queued' AND NOT paused AND NOT cancelled AND NOT context ? 'withdrawn'
   ORDER BY ${dispatchOrder} LIMIT 1 FOR UPDATE OF j`)
  if(!job)return
  const ai=!isBuild(job.stage)
  const profile=await activeProfile(c,true)
  let step
  try{step=verifiedStep(job,profile)}catch(error){
   await c.query("UPDATE office_jobs SET state='held',context=context||$2::jsonb WHERE id=$1",[job.id,{hold:error.message}])
   await record(c,job.id,'version-hold',{reason:error.message})
   return
  }
  if(!ai&&!lab&&disk()<1024)return
  if(ai){
   if(!configured(s)||s.active_ai||s.next_check>new Date())return
   if(!freshAI(s))return 'refresh'
   if(!(await one(c,'SELECT pg_try_advisory_xact_lock(27003) AS free')).free)return
   policy()
  }
  job.lease=randomUUID()
  if(ai)await c.query('UPDATE control SET active_ai=$1',[job.lease])
  const live=await one(c,"UPDATE office_jobs SET state='running',lease=$2,deadline=clock_timestamp()+interval '10 minutes' WHERE id=$1 RETURNING version",[job.id,job.lease])
  job.version=live.version
  await c.query("INSERT INTO office_attempts(lease,job,stage,job_version) VALUES($1,$2,$3,$4)",[job.lease,job.id,job.stage,job.version])
  if(job.context.file)await record(c,job.id,'assigned',{...activeBinding(job.id),attempt:job.lease,stage:step.key,role:step.id,edition,
   criteria:job.context.criteriaHash,briefHash:job.context.file.briefHash})
  await prepare(c,job)
  return job
 })
}
export async function authorize(req,ack){
 await tx(async c=>{
  policy()
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  if(!configured(s)||s.active_ai!==req.attempt||!qualified())throw Error('disabled')
  const profile=await activeProfile(c,true)
  const live=await one(c,`SELECT j.id,j.context,j.stage FROM office_jobs j JOIN office_attempts a ON a.job=j.id AND a.lease=j.lease
    WHERE j.id=$1 AND NOT paused AND NOT cancelled AND state='running' AND j.lease=$2
    AND a.job_version=j.version AND a.stage=j.stage AND NOT a.revoked AND a.ended IS NULL
    AND deadline>clock_timestamp()+interval '3 seconds' FOR UPDATE OF j,a`,[req.project.slice(7),req.attempt])
  if(!live||isBuild(live.stage)||req.office!==officeRole(live.stage,!!live.context.file))throw Error('stale')
  verifiedStep(live,profile)
  contractFor(req)
  const data=JSON.parse(req.goal)
  if(req.office==='director'&&(!isDeepStrictEqual(data.catalog,profile.catalog)||
     !isDeepStrictEqual(data.leadIds,profile.leadIds)||!isDeepStrictEqual(data.file,live.context.file)))throw Error('stale')
  if(req.office==='proposal'&&!isDeepStrictEqual(data,JSON.parse(JSON.stringify(
    assignment(live.context,live.stage,profile,live.id)))))throw Error('stale')
  await ack()
 })
}
export async function prompt(job){
 const {stage,context:x}=job
 const profile=await activeProfile(pool)
 verifiedStep(job,profile)
 let data,previous,projectRequest
 const brief=x.plan?.brief?.slice(0,1600)
 if(stage==='manager'){
  projectRequest=await one(pool,'SELECT id FROM office_project_requests WHERE id=$1',[job.id])
  if(projectRequest){
   if(x.file?.edition!==edition||x.file.briefHash!==hash(job.body)||x.file.id!==job.id||capability(x.file))throw Error('wrong-file')
   const lesson=x.file.base?await one(pool,'SELECT observed FROM office_lessons WHERE job=$1 AND edition=$2',[x.file.base,edition]):null
   data={message:job.body,catalog:profile.catalog,leadIds:profile.leadIds,handbook,file:x.file,lesson:lesson?.observed}
  }else{
   const history=(await pool.query(`SELECT left(body,280) AS text FROM office_messages
    WHERE role='owner' AND seq<$1 AND NOT EXISTS(SELECT 1 FROM office_project_requests p WHERE p.id=office_messages.id)
    AND at>coalesce((SELECT max(a.ended) FROM office_attempts a WHERE a.result->>'ownerCancelled'='true'),'-infinity')
    ORDER BY seq DESC LIMIT 4`,[job.seq])).rows.reverse()
   data={message:job.body,history}
  }
 }else if(isPanel(stage)){
  data=ballot(x,stage)
 }else if(x.route&&!isAuthor(stage)){
  data=assignment(x,stage,profile,job.id)
  if(stage==='critique'){previous=x.author.source;data.sourceHash=hash(previous)
   data.allowPolish=x.plan.mode==='A'&&!x.polish&&!x.repairs
   data.polishTarget=x.polish?.target}
 }else{
  const draft=stage.startsWith('candidate')?x[x.route.find(r=>r.key===stage).deps[0]]:x.decision
  data={brief:(draft.approach||draft.brief).slice(0,1800),goal:brief,checks:x.plan.checks,feedback:x.feedback,target:x.file?.target}
  data.direction=design(x.route?.find(r=>r.key===stage)?.skill)
  data.polishTarget=x.polish?.target
  data.memory=await guidance(pool,job)
  if(x.author)previous=x.author.source
  else if(x.plan.intent==='revise'){
   const project=await one(pool,'SELECT id,digest,evidence FROM office_deliveries WHERE id=$1 AND digest=$2',[x.file?.base,x.file?.digest])
   if(!project||project.id!==x.base||await validity(pool,project.id,edition)==='stale')throw Error('missing-base')
   const digest=project.evidence.sourceHash
   const row=project.evidence.legacy
    ?await one(pool,"SELECT convert_from(data,'UTF8') AS source FROM outputs WHERE digest=$1 LIMIT 1",[digest])
    :await one(pool,"SELECT context->'author'->>'source' AS source FROM office_jobs WHERE id=$1 AND state='done'",[project.id])
   if(!row?.source||hash(row.source)!==digest)throw Error('source-mismatch')
   previous=row.source
  }
 }
 const size=()=>Buffer.byteLength(JSON.stringify(data))
 if(size()>16384&&data.history)data.history=[]
 const office=officeRole(stage,!!projectRequest)
 const req={action:'exec',kind:'project',office,project:'office-'+job.id,attempt:job.lease,expected:8,goal:JSON.stringify(data)}
 if(previous)req.previous=previous
 contractFor(req)
 if(stage==='author')job.hasGuidance=!!data.memory
 return req
}
export function buildKey({id,lease,stage,context:x}){
 if(!isBuild(stage)||!lease||!id)throw Error('unowned-build')
 const author=stage==='quality'?x.author:x['candidate'+stage.at(-1)]
 return hash(JSON.stringify([id,lease,stage,fingerprint(x.plan),hash(author.source),release]))
}
export async function runBuild(job){
 const {stage,context:x}=job
 verifiedStep(job,await activeProfile(pool))
 const key=buildKey(job)
 if(stage==='quality'&&!validReview(x))return null
 const author=stage==='quality'?x.author:x['candidate'+stage.at(-1)]
 return {...await build({author,plan:x.plan}),key}
}
export async function execute(job,simulation){
 const x=job.context
 if(x.route&&(!x.file||x.file.edition!==edition||fingerprint(x.plan)!==x.criteriaHash))return isBuild(job.stage)?null:{invalid:true}
 if(isBuild(job.stage))return runBuild(job)
 let req
 try{req=await prompt(job)}catch{return {invalid:true}}
 let sock,connected=false,granted=false
 try{
  sock=lab?simulation():createConnection('/run/bc-pro.sock')
  sock.setTimeout(transportTimeout,()=>sock.destroy(Error('timeout')))
  await once(sock,'connect')
  connected=true
  const result=await exchange(sock,req,(input,ack,command)=>authorize(input,async()=>{
   if(command==='exec')granted=true
   await ack()
  }))
  if(!granted){
   if(result?.allowed===false&&result.started===false&&Array.isArray(result.reasons)&&result.reasons.length&&
      result.reasons.every(code=>typeof code==='string'&&/^[A-Z_]{1,48}$/.test(code)))return result
   return {allowed:false,started:false,reasons:['PRE_EXEC_FAILED']}
  }
  if(result?.allowed!==true||result.started!==true||result.phase!=='completed'||result.invalid||
     !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(result.thread)||
     !Array.isArray(result.after?.reasons)||result.after.allowed!==(result.after.reasons.length===0))return null
  contractFor(req).proposal(result.source)
  return result
 }catch{
  return granted?null:{allowed:false,started:false,reasons:[connected?'PRE_EXEC_FAILED':'NOT_CONNECTED']}
 }finally{sock?.destroy()}
}
function rollbackPolish(x,reason){
 const p=x.polish
 p.phase='reverted'
 p.reason=reason
 x.author=p.original
 if(p.writer)x.writers.author=p.writer
 x.critique=p.critique
 x.reviewed=p.baseline.source
 x.feedback='Επαναφορά της ελεγμένης βάσης. '+reason
}
// A revision inherits only the exact, still eligible parent that supplied its source.
async function validParent(c,{base,digest}){
 const row=await one(c,`SELECT id FROM office_deliveries WHERE id=$1 AND digest=$2
  AND encode(sha256(archive),'hex')=digest FOR SHARE`,[base,digest])
 if(!row)return false
 await c.query(`SELECT 1 FROM office_certificates k JOIN office_jobs j ON j.id=k.job
  JOIN office_attempts a ON a.lease=k.attempt WHERE k.job=$1 FOR SHARE OF k,j,a`,[base])
 return ['current','legacy'].includes(await validity(c,base,edition))
}
export async function finish(job,result){
 await tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  const profile=await activeProfile(c,true)
  const parentOK=job.stage!=='quality'||!job.context.file?.base||await validParent(c,job.context.file)
  const live=await one(c,`SELECT j.stage,j.paused,j.cancelled,j.context,deadline>clock_timestamp() AS valid,
    a.revoked OR a.job_version IS DISTINCT FROM j.version AS revoked
    FROM office_jobs j JOIN office_attempts a ON a.job=j.id AND a.lease=j.lease AND a.stage=j.stage
    WHERE id=$1 AND j.lease=$2 AND state='running' AND a.ended IS NULL FOR UPDATE OF j,a`,[job.id,job.lease])
  const local=isBuild(job.stage)
  if(!live||live.stage!==job.stage||(!local&&ctrl.active_ai!==job.lease))throw Error('ownership')
  let state='queued', stage=job.stage, context=live.context
  const stopped=live.revoked||live.cancelled||live.paused||ctrl.paused||(!local&&!configured(ctrl))
  let unsafe=!parentOK
  if(unsafe)context.hold='Η έγκριση της αρχικής έκδοσης δεν ισχύει πλέον.'
  try{verifiedStep({...job,context},profile)}catch(error){unsafe=true;context.hold=error.message}
  let receipt={}
  if(local){
   if(live.cancelled||unsafe){state='held';receipt={discarded:true}}
   else if(!live.valid||stopped)receipt={deferred:true,revoked:live.revoked}
   else if(result&&result.key!==buildKey({...job,context})){
    state='held'
    context.hold='Η απόδειξη ανήκει σε διαφορετική δοκιμή.'
    receipt={discarded:true,failure:context.hold}
   }
   else if(stage.startsWith('trial')&&result){
    const candidate=context['candidate'+stage.at(-1)]
    receipt=context[stage]=measured(result,candidate.source,job.lease)
    if(stage==='trial1'){
     if(needsPanel(context))addPanel(context)
     else{
      context.selection=select(context)
      if(context.selection.hold){state='held';context.hold=context.selection.hold}
     }
    }
    if(state!=='held')stage=nextStage(context,stage)
   }
   else if(context.polish?.phase==='recheck'&&(!result||result.failure)){
    receipt={failure:result?.failure||'Αποτυχία επανελέγχου'}
    rollbackPolish(context,receipt.failure)
    stage='quality'
   }
   else if(!result||result.failure){
    if(context.polish?.phase==='baseline')delete context.polish
    context.repairs=(context.repairs||0)+1
    context.feedback=result?.failure||'Ο ανεξάρτητος έλεγχος δεν ολοκληρώθηκε.'
    receipt={failure:context.feedback}
    if(!context.polish&&result?.failure&&stage==='quality'&&context.plan.mode==='A'&&context.repairs<=2)stage='author'
    else {state='held';await reply(c,'Κράτησα το έργο για έλεγχο χωρίς να το παραδώσω. '+context.feedback)}
   }else if(!decisionGate(context,result)){
    state='held'
    context.hold='Η έγκριση, το αποτέλεσμα ή η έκδοση δεν αντιστοιχεί στην τελική δοκιμή.'
    receipt={failure:context.hold}
   }else if(context.polish?.phase==='baseline'){
    receipt={...measured(result,context.author.source,job.lease),checks:result.qa+result.review}
    Object.assign(context.polish,{baseline:receipt,original:context.author,writer:context.writers?.author,critique:context.critique,phase:'recheck'})
    context.feedback=context.polish.target
    stage='author'
   }else{
    if(context.polish?.phase==='recheck')context.polish.phase='kept'
    state='done'
    const title=context.plan.title.slice(0,160)
    const binding={...activeBinding(job.id),job:job.id,attempt:job.lease,criteria:fingerprint(context.plan),artifact:result.digest,source:result.sourceHash}
    if(context.route&&binding.criteria!==context.criteriaHash)throw Error('criteria')
    await publish(c,job.id,title,result,{qualification:release,polish:context.polish&&{phase:context.polish.phase,baseline:context.polish.baseline.source,reason:context.polish.reason},
     panel:context.panel0?[context.panel0.binding,context.panel1.binding]:undefined,origin:lab?'SIMULATED_AI':'CODEX_PRO',edition,platform:context.file.platform,selection:context.selection,
     trials:context.selection?[context.trial0,context.trial1]:[],reviewed:context.reviewed,team:context.team,decision:context.decision,checks:context.plan.checks,binding,
     approvals:[{service:'bc-office-qa',checks:result.qa},{service:'bc-review',checks:result.review}]})
    await certify(c,job.id,edition,job.lease)
    const lesson={job:job.id,mode:context.plan.mode,platform:context.file.platform,repairs:context.repairs||0,
     checks:result.qa,review:result.review,source:result.sourceHash,roleIds:context.team}
    await c.query('INSERT INTO office_lessons(job,edition,observed) VALUES($1,$2,$3)',[job.id,edition,lesson])
    receipt={digest:result.digest,checks:result.qa+result.review}
    const z=context.plan.mode==='Z'
    const extra=z?(result.benefit?' Επιβεβαιώθηκε το πρόσθετο όφελος.':' Το πρόσθετο όφελος δεν επιβεβαιώθηκε σε όλες τις οθόνες.'):''
    await reply(c,title+' · Πέρασε '+(result.qa-(z?3:0))+' υποχρεωτικούς ελέγχους και '+result.review+' ελέγχους ακεραιότητας.'+extra+' '+[...context.decision.reason].slice(0,750).join(''),job.id)
   }
  }else{
   let value
   try{value=JSON.parse(result?.source)}catch{}
   const ok=result?.allowed===true&&result.started===true&&value&&typeof value==='object'&&!Array.isArray(value)&&typeof result.thread==='string'&&!!result.thread&&typeof result.after?.allowed==='boolean'&&Array.isArray(result.after.reasons)
   const rejected=result?.started===false&&result.allowed===false&&Array.isArray(result.reasons)&&result.reasons.length>0
   const invalid=result?.invalid||(rejected&&result.reasons.includes('INVALID_REQUEST'))
   const uncertain=!ok&&!rejected&&!result?.invalid
   const status=ok?result.after:rejected?result:result?.invalid?ctrl.ai:{allowed:false,reason:'Απαιτείται συμφωνία.',reasons:['RECONCILE']}
   if(invalid)await c.query('UPDATE control SET active_ai=NULL WHERE active_ai=$1',[job.lease])
   else await c.query("UPDATE control SET active_ai=$1,ai=$2,measured_at=now(),next_check=now()+$3*interval '1 second' WHERE active_ai=$4",
    [uncertain?job.lease:null,status,ok||uncertain?null:retrySeconds,job.lease])
   receipt={thread:result?.thread,reasons:rejected?result.reasons:status.reasons,failureCode:result?.failureCode,
    reconcile:uncertain,revoked:live.revoked}
   if(rejected){
    state='held'
    context.hold='Η εκτέλεση δεν ξεκίνησε. '+result.reasons.join(', ')
   }
   if(stopped||unsafe){
    receipt.discarded=true
    if(ok&&!live.cancelled&&!unsafe)context.pending=value
    if(live.cancelled||uncertain||unsafe||ok||invalid)state='held'
    if(!live.cancelled&&!unsafe)context.hold='Παύση κατά την εκτέλεση. Απαιτείται έλεγχος πριν από νέα κλήση.'
   }else if(uncertain||invalid||!live.valid){
    state='held'
    if(ok)context.pending=value
    await reply(c,'Η εντολή σταμάτησε για έλεγχο. Δεν θα επαναλάβω αυτόματα την κλήση.')
   }else if(ok){
    receipt.accepted=true
    receipt.validResponse=true
    if(stage==='manager'){
     context.plan=value
     if(['create','revise'].includes(value.intent)){
      if(value.intent==='revise')context.base=context.file?.base
      if(value.teams){
       try{
        if(!await one(c,'SELECT 1 FROM office_project_requests WHERE id=$1',[job.id]))throw Error('Δεν υπάρχει ρητή ανάθεση έργου.')
        if(!context.file||context.file.edition!==edition||!!context.file.base!==(value.intent==='revise'))throw Error('Η εντολή δεν αντιστοιχεί στην έκδοση του έργου.')
        Object.assign(context,organize(value,profile,job.id))
       }
       catch(e){state='held';context.hold=e.message;await reply(c,'Η παραγωγή έμεινε σε αναμονή. '+context.hold)}
       if(context.route){
        stage=nextStage(context,'manager')
        const staffing=value.teams.length
         ?value.teams.map(t=>[t.lead,...t.workers.map(w=>w.role)].map(name).join(' · ')).join('\n')
         :context.route.slice(1).map(s=>s.role).join(' → ')
        await reply(c,value.reply+'\n'+staffing)
       }
      }else throw Error('missing-teams')
     }else{
      state='done'
      if(value.intent==='reply')await reply(c,value.reply)
      else await answer(c,value.intent)
     }
    }else if(context.route){
     context[stage]=isPanel(stage)?sealVote(context,stage,value,job.lease,result.thread):value
     if(stage==='panel1'){
      context.selection=select(context)
      if(context.selection.hold){state='held';context.hold=context.selection.hold}
     }
     if(stage==='synthesis'){
      context.decision=value
      if(context.plan.mode==='Z'){
       const chosen=[context.candidate0,context.candidate1].find(a=>hash(a.source)===context.selection.winner)
       context.author=chosen
       value.reason=context.selection.reason+' '+value.reason
      }
      await reply(c,value.reason+'\n'+value.alternative+'\n'+value.rollback)
     }
     if(stage==='critique'){
      context.reviewed=hash(context.author.source)
      context.reviewPolicy=edition
      if(value.verdict==='hold'){
       state='held';context.hold='Εκκρεμές εύρημα ελέγχου · '+value.finding
      }else if(context.polish?.phase==='recheck'&&(value.verdict!=='pass'||context.reviewed===context.polish.baseline.source)){
       rollbackPolish(context,value.finding)
       stage='quality'
      }else if(value.verdict==='polish'&&context.plan.mode==='A'&&!context.polish&&!context.repairs){
       context.polish={phase:'baseline',target:[...value.finding+' '+value.reproduce].slice(0,800).join('')}
       stage='quality'
      }else if(value.verdict!=='pass'){
       context.feedback=[value.finding,value.anchor,value.reproduce,'Αναμενόμενο '+value.expected,
        'Πρόβλεψη '+value.predicted,'Αντιπαράδειγμα '+value.control].join('\n')
       context.repairs=(context.repairs||0)+1
       if(value.verdict==='repair'&&context.plan.mode==='A'&&context.repairs<=2)stage='author'
       else{state='held';context.hold='Εκκρεμές εύρημα ελέγχου · '+value.finding}
      }else stage='quality'
     }else stage=nextStage(context,stage)
    }else throw Error('missing-route')
   }
  }
  if(!local){
   receipt.skill=job.context.polish?.phase==='recheck'?'polish':job.stage==='critique'?'review':context.route?.find(r=>r.key===job.stage)?.skill
   if(state==='held'||receipt.discarded)receipt.accepted=false
  }
  await c.query('UPDATE office_attempts SET ended=clock_timestamp(),result=$2 WHERE lease=$1',[job.lease,receipt])
  if(!stopped&&!unsafe&&live.valid&&(!local||result&&(result.failure||receipt.checks||receipt.eligible)))await remember(c,job,context,receipt)
  await c.query('UPDATE office_jobs SET state=$2,stage=$3,context=$4,deadline=NULL,lease=NULL WHERE id=$1',[job.id,state,stage,context])
  if(context.file)await record(c,job.id,state,{stage:job.stage,next:stage,attempt:job.lease,criteria:context.criteriaHash,edition,
   failure:receipt.failure,discarded:receipt.discarded,digest:receipt.digest})
 })
}

export async function initialize(c){
 await c.query(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
}
export async function recover(){
 await tx(async c=>{
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  const jobs=await c.query("SELECT * FROM office_jobs WHERE state='running' FOR UPDATE")
  for(const job of jobs.rows){
   const local=isBuild(job.stage)
   const profile=await activeProfile(c,true)
   let hold
   try{verifiedStep(job,profile)}catch(error){hold=error.message}
   const resume=local&&!job.cancelled&&!hold
   await c.query('UPDATE office_jobs SET state=$2,context=context||$3::jsonb,lease=NULL,deadline=NULL WHERE id=$1',
    [job.id,resume?'queued':'held',{hold}])
   await c.query("UPDATE office_attempts SET ended=now(),result=$2 WHERE lease=$1 AND ended IS NULL",[job.lease,{interrupted:true,reconcile:!local}])
   if(!local){
    if(s.active_ai===job.lease)await c.query('UPDATE control SET ai=$1',[{allowed:false,reasons:['RECONCILE'],reason:'Αβέβαιη έκβαση'}])
    await reply(c,'Διακόπηκε μια κλήση στο Pro. Διατηρώ το ιστορικό και περιμένω έλεγχο της έκβασης.')
   }
  }
 })
}
async function main(){
 if(lab||process.env.LISTEN_FDS!=='1'||Number(process.env.LISTEN_PID)!==process.pid)throw Error('activation')
 const leader=await pool.connect()
 leader.on('error',()=>process.exit(1))
 if(!(await one(leader,'SELECT pg_try_advisory_lock(27004) AS ok')).ok)throw Error('duplicate')
 await initialize(leader)
 await roster(leader)
 await recover()
 let nextReview=0
 createServer(http).listen({fd:3})
 while(true){
  if(Date.now()>=nextReview){
   await maintain(leader)
   nextReview=Date.now()+60000
  }
  const job=await claim()
  if(job==='refresh')await inspect('check',true).catch(()=>delay(10000))
  else if(job)await finish(job,isBuild(job.stage)?await execute(job).catch(()=>null):await execute(job))
  else await delay(2400)
 }
}
if(import.meta.main){
 if(process.argv[2]==='--import'){
  await initialize(pool)
  console.log('Imported',await importApproved(pool))
  await pool.end()
 }else await main()
}
