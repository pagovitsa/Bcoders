// Run from the pinned guest in a newly-created disposable database as bc-core.
import {spawnSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {lab,one,pool,file} from '/opt/bcoders/current/runtime/db.mjs'
import {claim,recover,initialize} from '/opt/bcoders/office/manager.mjs'
assert.match(lab||'',/^lab_hq[0-9]{10}$/)
assert.equal((await one(pool,'select current_database() name')).name,lab)
const mode=process.argv[3]
if(mode){
 const id=process.argv[4]
 const ticket=await claim()
 assert.equal(ticket.id,id)
 // Fixture insert with the actual table constraints. No generated code is run.
 const c=await pool.connect()
 await c.query('BEGIN')
 await c.query("INSERT INTO office_deliveries(id,title,digest,archive,desktop,mobile,evidence) VALUES($1,'test','test','a','b','c',$2)",[id,{origin:'SYNTHETIC'}])
 await c.query("UPDATE office_jobs SET state='done',lease=NULL,deadline=NULL WHERE id=$1",[id])
 await c.query("UPDATE office_attempts SET ended=clock_timestamp(),result='{}' WHERE lease=$1",[ticket.lease])
 if(mode==='after')await c.query('COMMIT')
 process.kill(process.pid,'SIGKILL')
}
assert.equal((await one(pool,"SELECT to_regclass('public.control') missing")).missing,null)
await pool.query(file('db/001.sql'))
await initialize(pool)
const create=async id=>{
 await pool.query("INSERT INTO office_messages(id,role,body) VALUES($1,'owner','test')",[id])
 await pool.query("INSERT INTO office_jobs(id,state,stage) VALUES($1,'queued','quality')",[id])
}
let before=0,after=0
for(const cut of ['before','after'])for(let i=0;i<5;i++){
 const id=randomUUID()
 await create(id)
 const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--lab='+lab,cut,id],{timeout:10000,encoding:'utf8'})
 assert.equal(child.signal,'SIGKILL',child.stderr)
 await recover()
 const count=async()=>Number((await one(pool,'SELECT count(*) n FROM office_deliveries WHERE id=$1',[id])).n)
 assert.equal(await count(),Number(cut==='after'))
 const got=(await Promise.all([claim(),claim()])).filter(Boolean)
 assert.equal(got.length,Number(cut==='before'))
 if(cut==='before'){
  assert.equal(got[0].id,id)
  await pool.query("UPDATE office_jobs SET state='held',lease=NULL,deadline=NULL WHERE id=$1",[id])
  before++
 }else after++
}
const id=randomUUID()
await create(id)
await pool.query("UPDATE office_jobs SET stage='author',state='running',lease=$1,deadline=now() WHERE id=$1",[id])
await pool.query('UPDATE control SET active_ai=$1',[id])
await recover()
assert.equal((await one(pool,'SELECT state FROM office_jobs WHERE id=$1',[id])).state,'held')
assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,id)
assert.equal(await claim(),undefined)
console.log(JSON.stringify({beforeCommitWithSingleReclaim:before,afterCommitNoReclaim:after,contenders:2,uncertainAI:'held',mockInsert:true}))
await pool.end()
