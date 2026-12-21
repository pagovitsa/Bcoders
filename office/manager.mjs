import {createServer} from 'node:http'
import {createConnection} from 'node:net'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {pool,one,tx,revision,roles,lab} from '../current/runtime/db.mjs'
import {policy} from '../current/runtime/policy.mjs'
import {level} from '../current/runtime/level.mjs'
import {freshAI} from '../current/runtime/queue.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {installing,inspect} from '../current/runtime/account.mjs'
import {exchange,transportTimeout} from '../current/runtime/permit.mjs'
import {contractFor} from './pro/office.mjs'
import {build,publish,importApproved} from './quality.mjs'
import {directory,organize,assignment,roster,board,stageName,nextStage,checkDigest} from './company.mjs'

const stages={manager:'Ανάλυση εντολής',first:'Πρώτη πρόταση',second:'Δεύτερη πρόταση',decision:'Σύγκριση προτάσεων',author:'Ανάπτυξη Next.js',quality:'Build και ανεξάρτητος έλεγχος'}
const questions=new Map([['Δείξε μου το αποτέλεσμα','show'],['Τι δουλεύεις τώρα;','status'],['Ποιοι συμμετέχουν;','team']])
const name=id=>roles.find(r=>r.id===id)?.role
const configured=s=>!lab&&!installing()&&!s.paused&&!s.ai_paused&&s.profile==='local-pro'&&s.enabled_revision===revision&&level()==='L1'
const available=s=>configured(s)&&s.ai.allowed===true&&Date.parse(s.ai.expiresAt)>Date.now()
const current=c=>one(c,`SELECT stage,state,context->'team' team,context->'plan'->>'title' title,context->'route' route
 FROM office_jobs WHERE state IN ('queued','running') ORDER BY created LIMIT 1`)
const latest=c=>one(c,'SELECT id,title,digest,evidence FROM office_deliveries ORDER BY created DESC LIMIT 1')
async function reply(c,body,delivery=null){
 await c.query("INSERT INTO office_messages(id,role,body,delivery) VALUES($1,'manager',$2,$3)",[randomUUID(),body,delivery])
}
async function answer(c,kind){
 const project=await latest(c)
 if(kind==='show'){
  if(!project)return reply(c,'Δεν υπάρχει ακόμη εγκεκριμένη παράδοση.')
  return reply(c,project.title+' · Πραγματικές όψεις υπολογιστή και κινητού από την ελεγμένη έκδοση. Το ZIP περιλαμβάνει τον κώδικα και το αποτέλεσμα.',project.id)
 }
 const job=await current(c)
 if(kind==='team'){
  if(job?.team)return reply(c,'Συντονίζω τις ειδικότητες '+job.team.map(name).join(', ')+'. Ο έλεγχος της εφαρμογής και ο έλεγχος ακεραιότητας εκτελούνται χωριστά.')
  if(!job&&project?.evidence.team)return reply(c,'Στο τελευταίο έργο συμμετείχαν '+project.evidence.team.map(name).join(', ')+'.')
  return reply(c,'Δεν έχει οριστεί νέα ομάδα. Υπάρχουν '+roles.length+' καταγεγραμμένοι ρόλοι. Επιλέγω ειδικότητες ανάλογα με την εντολή.')
 }
 const s=await one(c,'SELECT * FROM control')
 const held=await one(c,"SELECT 1 FROM office_jobs WHERE state='held' AND NOT context ? 'withdrawn' LIMIT 1")
 const status=job?(job.title||'Νέα εντολή')+' · '+(stageName(job,job.stage)||stages[job.stage])+(job.state==='running'?' σε εξέλιξη.':' σε αναμονή.'):'Δεν εκτελώ νέα εντολή.'
 await reply(c,status+(held?' Υπάρχει εργασία που χρειάζεται έλεγχο.':'')+
  (!available(s)?' Η χρήση του Pro βρίσκεται σε παύση. Τα μηνύματα αποθηκεύονται.':'')+
  (project?' Τελευταία ελεγμένη παράδοση · '+project.title+'.':''))
}

export async function enqueue({id,text},channel='message'){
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
  const added=await one(c,"INSERT INTO office_messages(id,role,body) VALUES($1,'owner',$2) ON CONFLICT DO NOTHING RETURNING id",[id,text])
  if(!added){
   const old=await one(c,'SELECT role,body,EXISTS(SELECT 1 FROM office_project_requests WHERE id=$1) AS project FROM office_messages WHERE id=$1',[id])
   return old.role==='owner'&&old.body===text&&old.project===project?200:409
  }
  if(project)await c.query('INSERT INTO office_project_requests(id) VALUES($1)',[id])
  const quick=!project&&questions.get(text.trim())
  if(quick)await answer(c,quick)
  else await c.query("INSERT INTO office_jobs(id,state,stage) VALUES($1,'queued','manager')",[id])
  return 200
 })
}
async function state(){
 const s=await one(pool,'SELECT * FROM control')
 const job=await current(pool)
 const messages=(await pool.query('SELECT id,role,body AS text,at,delivery FROM office_messages ORDER BY seq DESC LIMIT 80')).rows.reverse()
 return {messages,busy:!!job,activity:job?(stageName(job,job.stage)||stages[job.stage]):'',available:available(s),office:await board(),
  notes:(await pool.query('SELECT id,body AS text,created AS at FROM office_design_notes ORDER BY seq DESC LIMIT 50')).rows}
}
const files={'desktop.png':'desktop','mobile.png':'mobile','project.zip':'archive'}
export async function http(req,res){
 const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
 try {
  if(req.method==='GET'&&req.url==='/office/state')return send(200,await state())
  if(req.method==='POST'&&['/office/message','/office/design','/office/project'].includes(req.url)){
   let body=''
   req.setEncoding('utf8')
   for await (const chunk of req){body+=chunk;if(body.length>24000)return send(413,{})}
   const status=await enqueue(JSON.parse(body),req.url.slice('/office/'.length))
   return send(status,{ok:status===200})
  }
  const found=/^\/office\/delivery\/([a-f0-9-]{36})\/(desktop\.png|mobile\.png|project\.zip)$/.exec(req.url)
  if(req.method==='GET'&&found){
   const row=await one(pool,'SELECT '+files[found[2]]+' AS data FROM office_deliveries WHERE id=$1',[found[1]])
   if(row){res.writeHead(200,{'Content-Length':row.data.length});return res.end(row.data)}
  }
  send(404,{})
 }catch{send(503,{})}
}

async function claim(){
 return tx(async c=>{
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  if(s.paused)return
  const job=await one(c,"SELECT j.*,m.body,m.seq FROM office_jobs j JOIN office_messages m USING(id) WHERE state='queued' ORDER BY created LIMIT 1 FOR UPDATE OF j")
  if(!job)return
  const ai=job.stage!=='quality'
  if(ai){
   if(!configured(s)||s.active_ai||s.next_check>new Date())return
   if(!freshAI(s))return 'refresh'
   if(!(await one(c,'SELECT pg_try_advisory_xact_lock(27003) AS free')).free)return
   policy()
  }
  job.lease=randomUUID()
  if(ai)await c.query('UPDATE control SET active_ai=$1',[job.lease])
  await c.query("UPDATE office_jobs SET state='running',lease=$2,deadline=clock_timestamp()+interval '10 minutes' WHERE id=$1",[job.id,job.lease])
  await c.query("INSERT INTO office_attempts(lease,job,stage) VALUES($1,$2,$3)",[job.lease,job.id,job.stage])
  return job
 })
}
async function authorize(req,ack){
 await tx(async c=>{
  policy()
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  if(!configured(s)||s.active_ai!==req.attempt)throw Error('disabled')
  if(!await one(c,"SELECT 1 FROM office_jobs WHERE id=$1 AND state='running' AND lease=$2 AND deadline>clock_timestamp()+interval '3 seconds' FOR UPDATE",[req.project.slice(7),req.attempt]))throw Error('stale')
  await ack()
 })
}
export async function prompt(job){
 const {stage,context:x}=job
 const project=await latest(pool)
 let data,previous,projectRequest
 const brief=x.plan?.brief?.slice(0,1600)
 if(stage==='manager'){
  projectRequest=await one(pool,'SELECT id FROM office_project_requests WHERE id=$1',[job.id])
  const history=projectRequest?[]:(await pool.query(`SELECT role,left(body,280) AS text FROM office_messages
   WHERE seq<$1 AND at>coalesce((SELECT max(a.ended) FROM office_attempts a WHERE a.result->>'ownerCancelled'='true'),'-infinity')
   ORDER BY seq DESC LIMIT 5`,[job.seq])).rows.reverse()
  data={message:job.body,...(projectRequest?directory:{}),history,last:project?.title}
 }else if(x.route&&stage!=='author'){
  data=assignment(x,stage)
 }else if(stage==='first'||stage==='second'){
  data={brief,role:name(x.team[stage==='first'?0:1]),checks:x.plan.checks}
 }else if(stage==='decision'){
  data={brief,proposals:[x.first,x.second].map(p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v.slice(0,720)])))}
 }else{
  data={brief:x.decision.brief.slice(0,1800),goal:brief,checks:x.plan.checks,feedback:x.feedback}
  if(x.author)previous=x.author.source
  else if(x.plan.intent==='revise'){
   if(!project||project.id!==x.base)throw Error('missing-base')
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
 const office=stage==='manager'?(projectRequest?'director':'conversation'):x.route&&!['author','synthesis'].includes(stage)?'proposal':['first','second'].includes(stage)?'proposal':stage
 const req={action:'exec',kind:'project',office,project:'office-'+job.id,attempt:job.lease,expected:8,goal:JSON.stringify(data)}
 if(previous)req.previous=previous
 contractFor(req)
 return req
}
async function execute(job){
 if(job.context.route&&checkDigest(job.context.plan.checks)!==job.context.criteriaHash)return job.stage==='quality'?null:{invalid:true}
 if(job.stage==='quality')return build(job.context)
 let req
 try{req=await prompt(job)}catch{return {invalid:true}}
 const sock=createConnection('/run/bc-pro.sock')
 sock.setTimeout(transportTimeout,()=>sock.destroy(Error('timeout')))
 try{
  await once(sock,'connect')
  return await exchange(sock,req,authorize)
 }finally{sock.destroy()}
}
export async function finish(job,result){
 await tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  const live=await one(c,"SELECT deadline>clock_timestamp() AS valid FROM office_jobs WHERE id=$1 AND lease=$2 AND state='running' FOR UPDATE",[job.id,job.lease])
  const local=job.stage==='quality'
  if(!live||(!local&&ctrl.active_ai!==job.lease))throw Error('ownership')
  let state='queued', stage=job.stage, context=job.context
  let receipt={}
  if(local){
   if(!live.valid||ctrl.paused)receipt={deferred:true}
   else if(!result||result.failure){
    context.repairs=(context.repairs||0)+1
    context.feedback=result?.failure||'Ο ανεξάρτητος έλεγχος δεν ολοκληρώθηκε.'
    receipt={failure:context.feedback}
    if(result?.failure&&context.repairs<=2)stage='author'
    else {state='held';await reply(c,'Κράτησα το έργο για έλεγχο χωρίς να το παραδώσω. '+context.feedback)}
   }else{
    state='done'
    const title=context.plan.title.slice(0,160)
    const binding={job:job.id,attempt:job.lease,criteria:checkDigest(context.plan.checks),artifact:result.digest,source:result.sourceHash}
    if(context.route&&binding.criteria!==context.criteriaHash)throw Error('criteria')
    await publish(c,job.id,title,result,{origin:'CODEX_PRO',team:context.team,decision:context.decision,checks:context.plan.checks,binding,
     approvals:[{service:'bc-office-qa',checks:result.qa},{service:'bc-review',checks:result.review}]})
    receipt={digest:result.digest,checks:result.qa+result.review}
    await reply(c,title+' · Πέρασε '+result.qa+' ελέγχους σε υπολογιστή και κινητό και '+result.review+' ελέγχους ακεραιότητας. '+context.decision.reason.slice(0,750),job.id)
   }
  }else{
   const ok=result?.allowed===true&&result.started===true&&typeof result.source==='string'&&typeof result.thread==='string'&&typeof result.after?.allowed==='boolean'&&Array.isArray(result.after.reasons)
   const rejected=result?.started===false&&result.allowed===false&&Array.isArray(result.reasons)&&result.reasons.length>0
   const invalid=result?.invalid||(rejected&&result.reasons.includes('INVALID_REQUEST'))
   const uncertain=!ok&&!rejected&&!result?.invalid
   const status=ok?result.after:rejected?result:result?.invalid?ctrl.ai:{allowed:false,reason:'Απαιτείται συμφωνία.',reasons:['RECONCILE']}
   if(invalid)await c.query('UPDATE control SET active_ai=NULL')
   else await c.query("UPDATE control SET active_ai=$1,ai=$2,measured_at=now(),next_check=CASE WHEN $3 THEN NULL ELSE now()+interval '5 minutes' END",[uncertain?job.lease:null,status,ok])
   receipt={thread:result?.thread,usage:result?.usage,reasons:status.reasons,failureCode:result?.failureCode}
   if(uncertain||invalid||!live.valid){
    state='held'
    if(ok)context.pending=JSON.parse(result.source)
    await reply(c,'Η εντολή σταμάτησε για έλεγχο. Δεν θα επαναλάβω αυτόματα την κλήση.')
   }else if(ok){
    const value=JSON.parse(result.source)
    if(stage==='manager'){
     context.plan=value
     if(['create','revise'].includes(value.intent)){
      if(value.intent==='revise')context.base=(await latest(c))?.id
      if(value.teams){
       try{
        if(!await one(c,'SELECT 1 FROM office_project_requests WHERE id=$1',[job.id]))throw Error('Δεν υπάρχει ρητή ανάθεση έργου.')
        Object.assign(context,organize(value))
       }
       catch(e){state='held';context.hold=e.message;await reply(c,'Η παραγωγή έμεινε σε αναμονή. '+context.hold)}
       if(context.route){
        stage=nextStage(context,'manager')
        await reply(c,value.reply+'\n'+value.teams.map(t=>[t.lead,...t.workers.map(w=>w.role)].map(name).join(' · ')).join('\n'))
       }
      }else throw Error('missing-teams')
     }else{
      state='done'
      if(value.intent==='reply')await reply(c,value.reply)
      else await answer(c,value.intent)
     }
    }else if(context.route){
     context[stage]=value
     if(stage==='synthesis'){
      context.decision=value
      await reply(c,value.reason+'\n'+value.alternative+'\n'+value.rollback)
     }
     stage=nextStage(context,stage)
    }else{
     context[stage]=value
     if(stage==='decision')await reply(c,'Επέλεξα την πρόταση '+(value.choice+1)+'. '+value.reason.slice(0,900))
     stage=({first:'second',second:'decision',decision:'author',author:'quality'})[stage]
    }
   }
  }
  await c.query('UPDATE office_attempts SET ended=clock_timestamp(),result=$2 WHERE lease=$1',[job.lease,receipt])
  await c.query('UPDATE office_jobs SET state=$2,stage=$3,context=$4,deadline=NULL,lease=NULL WHERE id=$1',[job.id,state,stage,context])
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
   const local=job.stage==='quality'
   await c.query('UPDATE office_jobs SET state=$2,lease=NULL,deadline=NULL WHERE id=$1',[job.id,local?'queued':'held'])
   await c.query("UPDATE office_attempts SET ended=now(),result=$2 WHERE lease=$1",[job.lease,{interrupted:true}])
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
 createServer(http).listen({fd:3})
 while(true){
  const job=await claim()
  if(job==='refresh')await inspect('check',true).catch(()=>delay(10000))
  else if(job)await finish(job,await execute(job).catch(()=>null))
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
