// Private-lab fixture. The owner UI, queue, contracts, builds and ZIP checks
// are real. Role responses (including critique) are scripted, never Pro calls.
import assert from 'node:assert/strict'
import {execFile,execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createServer,get} from 'node:http'
import {promisify} from 'node:util'
import {pool,one,lab} from '../current/runtime/db.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {initLab} from './lab-db.mjs'
import {activeBinding} from './company.mjs'
import {authorize,claim,finish,http,initialize,prompt,runBuild} from './manager.mjs'
import {contractFor} from './pro/office.mjs'
import {edition,fingerprint,handbook} from './procedures.mjs'
import {validity} from './evidence.mjs'

const out='/tmp/eight-demo'
const socketPath=out+'/manager.sock'
const projects=['repairs','library']
const sequence=['manager','lead0','synthesis','author','critique','quality']
const roles=[1,26,1,27,36,38]
const write=(name,data)=>writeFileSync(out+'/'+name,data,{mode:0o600,flag:'wx'})
const load=name=>readFileSync(out+'/'+name)

async function download(id,digest) {
 assert.equal(await validity(pool,id,edition),'current')
 const request=get({socketPath,path:'/office/delivery/'+id+'/project.zip'})
 const [response]=await once(request,'response')
 assert.equal(response.statusCode,200)
 const chunks=[]
 for await(const chunk of response) chunks.push(chunk)
 const zip=Buffer.concat(chunks)
 assert.equal(hash(zip),digest)
 return zip
}

async function take(id,stage) {
 if(stage!=='quality') {
  const simulated={allowed:true,auth:'chatgpt',plan:'pro',checkedAt:new Date().toISOString()}
  await pool.query('UPDATE control SET ai=$1,measured_at=now(),next_check=NULL WHERE active_ai IS NULL AND profile=\'local-test\'',[simulated])
 }
 const job=await claim()
 assert.equal(job?.id,id,stage)
 assert.equal(job.stage,stage)
 return job
}

async function answer(id,stage,office,reply) {
 const job=await take(id,stage)
 const req=await prompt(job)
 assert.equal(req.office,office)
 if(office!=='conversation')assert.doesNotMatch(req.goal,/PRIVATE-NOTE|PRIVATE-CHAT/)
 let source
 await authorize(req,async()=>{
  source=contractFor(req).proposal(JSON.stringify(reply(req)))
 })
 assert(source)
 await finish(job,{allowed:true,started:true,source,thread:randomUUID(),after:{allowed:true,reasons:[]}})
 assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,null)
}

async function demonstrate(project,version) {
 assert(projects.includes(project)&&[1,2].includes(version))
 const {assignment,revise}=await import('./demo8/'+project+'.mjs')
 const {command,title,brief,checks,approach,evidence,risk}=assignment(version)
 const first=version===2 ? JSON.parse(load(project+'-v1.json')) : null
 const base=first?.id??null, baseDigest=first?.digest??null
 const intent=first?'revise':'create'
 const input={text:command,base,digest:baseDigest,exercise_chat:project==='repairs'&&!first}
 const {stdout}=await promisify(execFile)('python3',['-IB','demo8/owner.py',JSON.stringify(input)])
 const {id,chat,wrongDigestRejected}=JSON.parse(stdout)
 assert.equal(wrongDigestRejected,!!first)
 if(input.exercise_chat) {
  assert(chat)
  await answer(chat,'manager','conversation',()=>({intent:'reply',reply:'Η συζήτηση δεν δημιουργεί έργο.'}))
  assert.equal((await one(pool,'SELECT count(*)::int AS n FROM office_project_requests')).n,1)
  assert.equal((await one(pool,'SELECT count(*)::int AS n FROM office_jobs WHERE id<>$1',[id])).n,1)
 }
 const plan={intent,title,brief,checks,mode:'A',risk:'internal',coordination:'gm',
  reply:'Θα ελέγξω τη ροή σε υπολογιστή, tablet και κινητό.',
  reason:'Μία οθόνη με εξάρτηση από τοπική αποθήκευση. Ο επικεφαλής ορίζει τον τρόπο ανάκτησης.',
  teams:[{lead:26,question:'Πώς διατηρείται η επιλογή μετά από ανανέωση;',workers:[]}]}
 await answer(id,'manager','director',req=>{
  const goal=JSON.parse(req.goal)
  assert.equal(goal.message,command)
  assert.equal(goal.file.base,base)
  assert.equal(goal.file.digest,baseDigest)
  assert.equal(goal.lesson?.job,first?.id)
  assert(!goal.history)
  return plan
 })
 await answer(id,'lead0','proposal',()=>({approach,evidence,risk}))
 await answer(id,'synthesis','synthesis',()=>({brief,reason:approach,alternative:'Μόνο στη μνήμη χάνεται η αλλαγή με την ανανέωση.',
  rollback:first?'Διατήρησε το πρώτο ZIP αν αποτύχει η αλλαγή.':'Μην παραδώσεις χωρίς επιτυχή έλεγχο ανάκτησης.'}))
 let sourceHash
 await answer(id,'author','author',req=>{
  if(first)assert.equal(hash(req.previous),first.sourceHash)
  else assert.equal(req.previous,undefined)
  const source=first ? revise(req.previous) : readFileSync('demo8/'+project+'.tsx','utf8')
  sourceHash=hash(source)
  assert.notEqual(sourceHash,first?.sourceHash)
  return {source}
 })
 await answer(id,'critique','critique',req=>{
  assert.equal(hash(req.previous),sourceHash)
  return {verdict:'pass',finding:'Προσομοίωση ανασκόπησης πηγαίου κώδικα. Απαιτείται λειτουργικός έλεγχος.',reproduce:evidence}
 })
 const job=await take(id,'quality')
 const x=job.context
 assert.deepEqual(x.route.map(step=>step.key),sequence)
 assert.deepEqual(x.route.map(step=>step.id),roles)
 assert.deepEqual(x.plan,plan)
 assert.equal(x.file.briefHash,hash(command))
 assert.equal(x.criteriaHash,fingerprint(plan))
 const result=await runBuild(job)
 await finish(job,result)
 assert.equal(result?.failure,undefined)
 const delivery=await one(pool,`SELECT d.digest,d.evidence FROM office_deliveries d
  JOIN office_jobs j USING(id) WHERE d.id=$1 AND j.state='done'`,[id])
 assert(delivery)
 const {digest,evidence:proof}=delivery
 assert.equal(proof.origin,'SIMULATED_AI')
 assert.equal(proof.sourceHash,sourceHash)
 assert.deepEqual(proof.binding,{...activeBinding(id),job:id,attempt:job.lease,criteria:x.criteriaHash,source:sourceHash,artifact:digest})
 const zip=await download(id,digest)
 if(first) {
  assert.notEqual(first.digest,digest)
  assert((await download(base,baseDigest)).equals(load(project+'-v1.zip')))
 }
 const {rows:attempts}=await pool.query(`SELECT lease AS attempt,stage,result->>'thread' AS thread
  FROM office_attempts WHERE job=$1 AND ended IS NOT NULL AND NOT revoked ORDER BY started`,[id])
 assert.deepEqual(attempts.map(a=>a.stage),sequence)
 for(const [i,a] of attempts.entries())a.role=x.route[i].id
 const receipt={project,version,id,intent,base,baseDigest,command,brief,checks,plan,comparison:handbook.comparison,
  edition,profileVersion:x.profileVersion,profileHash:x.profileHash,origin:proof.origin,
  digest,sourceHash,criteriaHash:x.criteriaHash,briefHash:x.file.briefHash,attempts,
  qa:proof.qa,review:proof.review,approvals:proof.approvals,wrongDigestRejected,baseRecovered:!!first}
 const name=project+'-v'+version
 write(name+'.zip',zip)
 write(name+'.json',JSON.stringify(receipt,null,2)+'\n')
 console.log('PASS',name,'SIMULATED_AI',intent,proof.qa,proof.review,digest,sourceHash)
}

assert.match(lab||'',/^lab_hq[0-9]{10}$/)
assert(existsSync('/run/p1-lab')&&!existsSync('/run/bc-pro.sock'))
const [,script,db,project,version]=process.argv
assert.equal(db,'--lab='+lab)
if(!project) {
 await initLab()
 await initialize(pool)
 await pool.end()
 mkdirSync(out,{mode:0o700})
 for(const name of projects)for(const number of [1,2]) {
  // A fresh Node process, browser and gateway per submission. No author memory is reused.
  execFileSync(process.execPath,[script,db,name,String(number)],{stdio:'inherit'})
 }
} else {
 const server=createServer(http)
 server.listen(socketPath)
 await once(server,'listening')
 try {await demonstrate(project,Number(version))}
 finally {server.close();await pool.end()}
}
