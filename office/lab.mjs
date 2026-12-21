// Run as bc-core inside an empty, disposable database owned by the test operator.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {pool,one,lab,file,tx,roles} from '../current/runtime/db.mjs'
import {initialize,enqueue,recover,finish,prompt} from './manager.mjs'
import {contractFor} from './pro/office.mjs'
import {build,inspectZip} from './quality.mjs'
import {organize,board} from './company.mjs'

assert.match(lab||'',/^lab_[a-z0-9]{6,20}$/)
assert.equal((await one(pool,"SELECT to_regclass('public.control') missing")).missing,null)
await pool.query(file('db/001.sql'))
for(const role of roles)await pool.query('INSERT INTO roles VALUES($1,1,$2,false)',[role.id,role])
await initialize(pool)
await initialize(pool)
const id=randomUUID()
const ticket={id,text:'Δοκιμή σε ανεξάρτητη βάση'}
const note={id:randomUUID(),text:'LOCAL-DESIGN-ONLY'}
assert.equal(await enqueue(note,'design'),200)
assert.equal(await enqueue(note,'design'),200)
assert.equal(await enqueue(note,'project'),409)
assert.equal(await enqueue(note,'message'),409)
assert.equal(await enqueue(note,'other'),400)
const idle=await board()
assert.equal(idle.catalog.length,51)
assert.equal(idle.project,null)
assert(!JSON.stringify(idle).includes(note.text))
const dispatch=()=>enqueue(ticket,'project')
assert.deepEqual(await Promise.all([dispatch(),dispatch()]),[200,200])
assert.equal(await enqueue(ticket,'message'),409)
assert.equal(await enqueue(ticket,'design'),409)
assert.equal(await enqueue({...ticket,text:'διαφορετική εντολή'}),409)
const count=async table=>Number((await one(pool,'SELECT count(*) n FROM '+table)).n)
assert.equal(await count('office_jobs'),1)
assert.equal(await count('office_messages'),1)
assert.equal(await count('office_design_notes'),1)
assert.equal(await count('office_project_requests'),1)
const job=()=>one(pool,'SELECT j.*,m.body,m.seq FROM office_jobs j JOIN office_messages m USING(id) WHERE j.id=$1',[id])
async function take(){
 const lease=randomUUID()
 const j=await job()
 assert.equal(j.state,'queued')
 await tx(async c=>{
  if(j.stage!=='quality')await c.query('UPDATE control SET active_ai=$1',[lease])
  await c.query("UPDATE office_jobs SET state='running',lease=$1,deadline=now()+interval '60 seconds' WHERE id=$2",[lease,id])
  await c.query('INSERT INTO office_attempts(lease,job,stage) VALUES($1,$2,$3)',[lease,id,j.stage])
 })
 return job()
}
const plan={intent:'create',reply:'Δοκιμή',teams:[{lead:15,question:'Ροή',workers:[{role:16,task:'Αντίθεση'}]},{lead:26,question:'Διεπαφή',workers:[]}],
 mode:'A',reason:'Συνδυασμός',risk:'internal',coordination:'project-lead',title:'Δοκιμή',brief:'Αύξηση μετρητή',checks:[
 {id:'plus',action:'click',value:''},{id:'count',action:'text',value:'1'}]}
const answer=async(stage,data)=>{
 const j=await take()
 assert.equal(j.stage,stage)
 const req=await prompt(j)
 assert(!req.goal.includes(note.text))
 if(stage==='manager')assert.equal(req.office,'director')
 if(stage==='lead1')assert(!req.goal.includes('lead0-only'))
 if(stage==='synthesis')assert(!req.goal.includes('"role"'))
 const source=contractFor(req).proposal(JSON.stringify(data))
 await finish(j,{allowed:true,started:true,source,thread:randomUUID(),after:{allowed:true,reasons:[]}})
 assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,null)
 await assert.rejects(finish(j,null),/ownership/)
}
assert.throws(()=>organize({...plan,risk:'restricted'}))
assert.throws(()=>organize({...plan,teams:[plan.teams[0],plan.teams[0]]}))
assert.throws(()=>organize({...plan,mode:'Z'}))
assert.throws(()=>organize({...plan,teams:[{lead:15,question:'x',workers:[{role:38,task:'self-review'}]}]}))
await answer('manager',plan)
const staffed=await board()
assert.deepEqual(staffed.project.steps.map(s=>s.key),['manager','project','w0_0','lead0','lead1','synthesis','author','quality'])
assert.equal(staffed.project.steps[1].state,'queued')
assert(!JSON.stringify(staffed).includes('LOCAL-DESIGN-ONLY'))
for(const stage of ['project','w0_0','lead0','lead1'])await answer(stage,{approach:stage+'-only',evidence:'click and count',risk:'overflow'})
await answer('synthesis',{alternative:'other',rollback:'regression',reason:'explicit counter',brief:plan.brief})
const code=`"use client"
import {useState} from "react"
export default function Studio(){
 const [n,setN]=useState(0)
 return <main><h1>Μετρητής</h1><button data-testid="plus" onClick={()=>setN(n+1)}>Προσθήκη</button><p data-testid="count">{n}</p></main>
}`
await answer('author',{source:code})
await take()
await recover()
const before=await take()
const bad=await build({...before.context,author:{source:code.replace('n+1','n+2')}})
assert.match(bad.failure,/βήμα/)
await finish(before,bad)
assert.equal(await count('office_deliveries'),0)
await answer('author',{source:code})
const after=await take()
const result=await build(after.context)
assert.equal(result.failure,undefined)
await assert.rejects(inspectZip(result.archive,'0'.repeat(64),result.sourceHash,[]),/zip-integrity/)
await finish(after,result)
assert.equal(await count('office_deliveries'),1)
assert.equal((await job()).state,'done')
const delivery=(await board()).project
assert.equal(delivery.qa,result.qa)
assert.equal(delivery.review,4)
assert.equal(delivery.state,'done')
assert(!JSON.stringify(delivery).includes('export default'))
const change={...await job(),lease:randomUUID(),stage:'author',context:{plan:{...plan,intent:'revise'},base:id,decision:{brief:plan.brief}}}
assert.equal((await prompt(change)).previous,code)
await assert.rejects(prompt({...change,context:{...change.context,base:randomUUID()}}),/missing-base/)
await enqueue({id:randomUUID(),text:'Δείξε μου το αποτέλεσμα'})
assert.equal((await one(pool,'SELECT delivery FROM office_messages ORDER BY seq DESC LIMIT 1')).delivery,id)
const other=randomUUID()
const invalid=randomUUID()
await enqueue({id:invalid,text:'Μόνιμα άκυρο αίτημα'})
const chat=await prompt({id:invalid,lease:randomUUID(),stage:'manager',body:'Να το φτιάξουμε',seq:1000,context:{}})
assert.equal(chat.office,'conversation')
assert(!chat.goal.includes(note.text))
assert.throws(()=>contractFor(chat).proposal(JSON.stringify({intent:'create',reply:'OK'})),/INVALID_OUTPUT/)
assert.equal(JSON.parse(contractFor(chat).proposal(JSON.stringify({intent:'reply',reply:'OK'}))).reply,'OK')
await pool.query("UPDATE office_jobs SET state='running',lease=$1,deadline=now()+interval '60 seconds' WHERE id=$1",[invalid])
await pool.query('UPDATE control SET active_ai=$1,measured_at=NULL',[invalid])
await finish({id:invalid,lease:invalid,stage:'manager',context:{}},{allowed:false,started:false,reasons:['INVALID_REQUEST']})
assert.equal((await one(pool,'SELECT state FROM office_jobs WHERE id=$1',[invalid])).state,'held')
assert.deepEqual(await one(pool,'SELECT active_ai, measured_at FROM control'),{active_ai:null,measured_at:null})
await enqueue({id:other,text:'Διακοπή'})
await pool.query("UPDATE office_jobs SET state='running',lease=$2 WHERE id=$1",[other,other])
await pool.query('UPDATE control SET active_ai=$1',[other])
await recover()
assert.equal((await one(pool,'SELECT state FROM office_jobs WHERE id=$1',[other])).state,'held')
assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,other)
await pool.query("UPDATE office_jobs SET context=context||'{\"withdrawn\":true}' WHERE state='held'")
assert.equal((await board()).project.id,id)
const report=await one(pool,"SELECT count(*)::int n FROM office_deliveries")
assert.equal(report.n,1)
console.log('PASS isolated office, simulated AI, real build, faulty counter rejected, corrected release',result.qa,result.review)
await pool.end()
