// Run as bc-core inside an empty, disposable database owned by the test operator.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {pool,one,lab,file,tx} from '../current/runtime/db.mjs'
import {initialize,enqueue,recover,finish,prompt} from './manager.mjs'
import {contractFor} from './pro/office.mjs'
import {build,inspectZip} from './quality.mjs'

assert.match(lab||'',/^lab_[a-z0-9]{6,20}$/)
assert.equal((await one(pool,"SELECT to_regclass('public.control') missing")).missing,null)
await pool.query(file('db/001.sql'))
await initialize(pool)
await initialize(pool)
const id=randomUUID()
const ticket={id,text:'Δοκιμή σε ανεξάρτητη βάση'}
assert.deepEqual(await Promise.all([enqueue(ticket),enqueue(ticket)]),[200,200])
assert.equal(await enqueue({...ticket,text:'διαφορετική εντολή'}),409)
const count=async table=>Number((await one(pool,'SELECT count(*) n FROM '+table)).n)
assert.equal(await count('office_jobs'),1)
assert.equal(await count('office_messages'),1)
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
const plan={intent:'create',reply:'Δοκιμή',roles:[5,27],title:'Δοκιμή',brief:'Αύξηση μετρητή',checks:[
 {id:'plus',action:'click',value:''},{id:'count',action:'text',value:'1'}]}
const answer=async(stage,data)=>{
 const j=await take()
 assert.equal(j.stage,stage)
 const req=await prompt(j)
 if(stage==='second')assert(!req.goal.includes('first-only'))
 if(stage==='decision')assert(!req.goal.includes('"role"'))
 const source=contractFor(req).proposal(JSON.stringify(data))
 await finish(j,{allowed:true,started:true,source,thread:randomUUID(),after:{allowed:true,reasons:[]}})
 assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,null)
 await assert.rejects(finish(j,null),/ownership/)
}
await answer('manager',plan)
for(const stage of ['first','second'])await answer(stage,{approach:stage+'-only',evidence:'click and count',risk:'overflow'})
await answer('decision',{choice:1,reason:'explicit counter',brief:plan.brief})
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
const change={...await job(),lease:randomUUID(),stage:'author',context:{plan:{...plan,intent:'revise'},base:id,decision:{brief:plan.brief}}}
assert.equal((await prompt(change)).previous,code)
await assert.rejects(prompt({...change,context:{...change.context,base:randomUUID()}}),/missing-base/)
await enqueue({id:randomUUID(),text:'Δείξε μου το αποτέλεσμα'})
assert.equal((await one(pool,'SELECT delivery FROM office_messages ORDER BY seq DESC LIMIT 1')).delivery,id)
const other=randomUUID()
const invalid=randomUUID()
await enqueue({id:invalid,text:'Μόνιμα άκυρο αίτημα'})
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
console.log('PASS isolated office, simulated AI, real build, faulty counter rejected, corrected release',result.qa,result.review)
await pool.end()
