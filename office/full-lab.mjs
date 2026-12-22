// Synthetic office exercises only. This module is never installed by stage.sh.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {lab,one,pool,tx} from '../current/runtime/db.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {edition} from './procedures.mjs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {enqueue,initialize,http} from './manager.mjs'
import {operate,record} from './operations.mjs'
import {initLab} from './lab-db.mjs'

const [, ,action,suite]=process.argv
assert.equal(lab,'lab_hq0000000099')
assert.ok(['transfer','maintenance','stock','eight'].includes(suite))
const plan=readFileSync(suite==='eight'?'/study/eight/plan.json':'/study/'+suite+'.json','utf8')
const config=JSON.parse(plan)
const file='/tmp/manager/request.json'
const prior=action==='revise'||(action==='finish'&&config.releases.length>1)
const brief=config.releases[prior?1:0].brief
const text=typeof brief==='string'?JSON.parse(readFileSync('/study/'+brief,'utf8')).goal.replace(/^> /,''):brief.goal||brief.change
assert.ok(text)
const base=prior?readFileSync('/tmp/manager/first.pass','utf8'):null
const options={scope:'fullstack',platform:'web',fullstack:{
 mode:prior?'revise':config.import?'import':'create',suite,digest:base??config.approved??null}}
const read=()=>JSON.parse(readFileSync(file,'utf8'))
async function browser(input){
 const server=createServer(http)
 try{
  server.listen('/tmp/manager/lab.sock')
  await once(server,'listening')
  const child=spawn('python3',['-IB','/study/qa/handoff.py'],{
   stdio:['pipe','pipe','inherit'],env:{...process.env,HOME:'/tmp/manager',PLAYWRIGHT_BROWSERS_PATH:'/opt/bcoders/browsers'}})
  const ended=once(child,'close')
  child.stdin.end(JSON.stringify(input))
  let output=''
  for await(const chunk of child.stdout)output+=chunk
  assert.equal((await ended)[0],0)
  return output.trim()
 }finally{server.close()}
}
async function locked(c,id){
 const control=await one(c,'SELECT paused FROM control FOR UPDATE')
 assert.equal(control.paused,false)
 const job=await one(c,`SELECT j.*,m.body FROM office_jobs j JOIN office_project_requests r USING(id)
 JOIN office_messages m USING(id) WHERE j.id=$1 AND j.state='held' AND NOT j.paused
 AND NOT j.cancelled AND NOT j.context ? 'withdrawn' FOR UPDATE OF j`,[id])
 assert.ok(job)
 if(suite==='eight'){
  const {checkProfile}=await import('/study/eight/profile.mjs')
  await checkProfile(c,job,config,prior?1:0)
 }
 const f=job.context.file
 assert.equal(f.scope,'fullstack')
 assert.equal(f.id,id)
 assert.equal(f.edition,edition)
 assert.equal(f.briefHash,hash(text))
 assert.equal(job.body,text)
 assert.deepEqual(f.fullstack,options.fullstack)
 return job
}
async function claim(id){
 return tx(async c=>{
  await locked(c,id)
  if(prior){
   const parent=await one(c,'SELECT source FROM lab_packages WHERE job=$1 AND suite=$2',[read().project,suite])
   assert.equal(parent?.source,base)
  }
  const lease=randomUUID()
  const row=await one(c,`UPDATE office_jobs SET lease=$2,deadline=clock_timestamp()+interval '9 minutes'
     WHERE id=$1 AND (lease IS NULL OR deadline<clock_timestamp()) RETURNING version`,[id,lease])
  assert.ok(row)
  const request={id,project:prior?read().project:id,base,lease,version:row.version,suite,plan:hash(plan)}
  await record(c,id,'lab-claim',request)
  return request
 })
}
async function accept(request,proof){
 return tx(async c=>{
  const {id,lease,version}=request
  const job=await locked(c,id)
  assert.deepEqual(request,{id,project:prior?read().project:id,base,lease:job.lease,version:job.version,suite,plan:hash(plan)})
  const claimRow=await one(c,"SELECT data FROM office_records WHERE job=$1 AND version=$2 AND kind='lab-claim'",[id,version])
  assert.deepEqual(request,claimRow?.data)
  assert.deepEqual(proof.request,request)
  assert.match(proof.source,/^[a-f0-9]{64}$/)
  const phase=prior?'second':'first'
  assert.deepEqual(proof.inventory,JSON.parse(readFileSync('/tmp/manager/'+phase+'.inventory','utf8')))
  assert.deepEqual(proof.inventory.checks,config.releases[prior?1:0].checks)
  const zip=readFileSync('/tmp/manager/'+phase+'.zip')
  assert.equal(hash(zip),proof.archive)
  assert.equal(readFileSync('/tmp/manager/'+phase+'.pass','utf8'),proof.source)
  const result=await one(c,`UPDATE office_jobs SET lease=NULL,deadline=NULL,state='done',
    context=context||jsonb_build_object('labProof',$4::jsonb)
    WHERE id=$1 AND lease=$2 AND version=$3 AND deadline>clock_timestamp() RETURNING version`,
    [id,lease,version,proof])
  assert.ok(result)
  await c.query('INSERT INTO lab_packages(job,suite,source,archive) VALUES($1,$2,$3,$4)',[id,suite,proof.source,zip])
  await record(c,id,'synthetic-qa',proof)
  await c.query("INSERT INTO office_messages(id,role,body) VALUES($1,'manager',$2)",[randomUUID(),'Ολοκληρώθηκε η συνθετική δοκιμή '+suite+' · '+proof.archive])
 })
}
try {
 if(action==='start'){
  await initLab()
  await initialize(pool)
  await pool.query('CREATE TABLE lab_packages(job uuid PRIMARY KEY REFERENCES office_jobs, suite text NOT NULL, source text NOT NULL, archive bytea NOT NULL)')
 }
 if(action==='start'||action==='revise'){
  const submit=async()=>{
   const id=randomUUID()
   assert.equal(await enqueue({id,text,options},'project'),200)
   return id
  }
  assert.equal(await enqueue({id:randomUUID(),text,options},'message'),400)
  const cancelled=await claim(await submit())
  assert.equal(await operate({id:cancelled.id,version:cancelled.version,action:'cancel'}),200)
  await assert.rejects(claim(cancelled.id),assert.AssertionError)
  const request=await claim(await browser({text,options}))
  await assert.rejects(claim(request.id),assert.AssertionError)
  writeFileSync(file,JSON.stringify(request),{flag:prior?'w':'wx',mode:0o600})
  console.log('GM CLAIM',suite,request.id)
 }else{
  assert.ok(['finish','checkpoint'].includes(action))
  const request=read()
  const proof=JSON.parse(readFileSync('/tmp/manager/proof.json'))
  for(const change of [{lease:randomUUID()},{version:0},{suite:'other'},{project:randomUUID()}])
   await assert.rejects(accept({...request,...change},proof),assert.AssertionError)
  await assert.rejects(accept(request,{...proof,archive:'0'.repeat(64)}),assert.AssertionError)
  await accept(request,proof)
  await assert.rejects(accept(request,proof),assert.AssertionError)
  assert.equal((await one(pool,"SELECT count(*)::int AS n FROM office_records WHERE kind='synthetic-qa'")).n,prior?2:1)
  assert.equal(hash((await one(pool,'SELECT archive FROM lab_packages WHERE job=$1',[request.id])).archive),proof.archive)
  await browser({proof:proof.archive})
  console.log('PASS GM synthetic QA',suite,proof.archive)
 }
}finally{await pool.end()}
