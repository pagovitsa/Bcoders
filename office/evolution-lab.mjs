import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {file,lab,one,pool,tx} from '../current/runtime/db.mjs'
import {initialize} from './manager.mjs'
import {parameters} from './evidence.mjs'
import {edition} from './procedures.mjs'
import {prepare,remember,maintain,guidance,evolution} from './evolution.mjs'
import {study} from './study-fixture.mjs'
import {profile} from './development.mjs'

assert.match(lab||'',/^lab_[a-z0-9]{6,20}$/)
assert.equal((await one(pool,"SELECT to_regclass('public.control') missing")).missing,null)
import {initLab} from './lab-db.mjs'
await initLab()
await initialize(pool)
await initialize(pool)
const context=(action='reload',intent='create')=>({file:{edition},route:[{id:27,key:'author'},{id:38,key:'quality'}],
 plan:{intent,mode:'A',checks:[{action},{action:'text'}]}})
const create=async x=>{
 const id=randomUUID()
 await pool.query("INSERT INTO office_messages(id,role,body) VALUES($1,'owner','SYNTHETIC-NOT-FOR-OUTPUT')",[id])
 await pool.query("INSERT INTO office_jobs(id,state,stage,context) VALUES($1,'queued','author',$2)",[id,x])
 return {id,context:x}
}
const attempt=async(job,stage,ended=true)=>{
 const lease=randomUUID()
 await pool.query('INSERT INTO office_attempts(lease,job,stage,ended) VALUES($1,$2,$3,CASE WHEN $4 THEN clock_timestamp() END)',
  [lease,job.id,stage,ended])
 return {...job,stage,lease}
}
async function fail(job,fixture){
 const turn=await attempt(job,'quality')
 await tx(c=>remember(c,turn,job.context,{failure:'Αστοχία στο βήμα 2.'},fixture))
 return turn
}
async function assign(job){
 const next=await attempt(job,'author',false)
 await prepare(pool,next)
 return next
}
const counts=()=>evolution(pool)
const a=await create(context())
const original=await fail(a)
await fail(a)
await fail(await create(context('reload','revise')))
assert.equal((await counts()).candidates.length,0)
const b=await create(context())
await fail(b,study())
let stats=await counts()
assert.equal(stats.active,1)
const {card}=await one(pool,"SELECT card FROM office_development WHERE issue='persistence'")
assert.equal(card.base,27)
assert.equal(card.reviewer,40)
assert.equal(card.digest,profile('persistence').digest)
assert.equal(await one(pool,'SELECT 1 FROM office_memory($1,$2,$3,false)',parameters(edition).slice(0,3)),undefined)
assert.equal(stats.candidates[0].projects,2)
assert.equal(stats.candidates[0].occurrences,3)
assert(!JSON.stringify(stats).includes('SYNTHETIC'))
const aTurn=await assign(a)
const own=await guidance(pool,aTurn)
assert.equal(own.instruction,profile('persistence').instruction)
assert.equal(own.direct,2)
assert.equal(own.related,2)
const fresh=await create(context())
const writer=await assign(fresh)
const advice=await guidance(pool,writer)
assert.equal(advice.direct,0)
assert.equal(advice.related,0)
assert.equal(advice.instruction,own.instruction)
assert.equal((await one(pool,'SELECT applied FROM office_recall WHERE attempt=$1',[writer.lease])).applied,false)
writer.hasGuidance=true
await pool.query('UPDATE office_attempts SET ended=clock_timestamp() WHERE lease=$1',[writer.lease])
await remember(pool,writer,fresh.context,{accepted:true,thread:randomUUID()})
assert.equal(fresh.context.writers.author.skill,profile('persistence').skill)
await fail(fresh)
assert.equal((await counts()).rollbacks,1)
assert.equal((await guidance(pool,await assign(fresh))).instruction,undefined)
await assert.rejects(pool.query("UPDATE office_development SET status='trial' WHERE issue='persistence'"),/closed-version/)
console.log('PASS two original projects required, fixed role, trial, scoped retrieval, rollback and terminal guard')

const badStudy=study('keyboard')
badStudy.pairs[1].candidate.quality=9
const k=await create(context('keyboard'))
await fail(k,badStudy)
await fail(await create(context('keyboard')),badStudy)
assert.equal((await counts()).candidates.find(r=>r.version===profile('keyboard').skill.slice(6,14)).status,'rejected')
assert.equal((await guidance(pool,await assign(k))).instruction,undefined)
const c=await create(context('click'))
const d=await create(context('click'))
const insufficient=study('interaction')
insufficient.pairs.pop()
await fail(c,insufficient)
const removable=await fail(d,insufficient)
assert.equal((await counts()).open,1)
const pending=await assign(d)
await pool.query(`INSERT INTO office_observations(job,attempt,stage,role,version,skill,issue,proof,outcome)
 SELECT job,attempt,stage,role,version,skill,issue,proof,'revoked' FROM office_observations
 WHERE attempt=$1 AND role=27`,[removable.lease])
assert.equal(await guidance(pool,pending),undefined)
await maintain(pool)
stats=await counts()
assert.equal(stats.open,0)
assert.equal(stats.candidates.find(r=>r.version===profile('interaction').skill.slice(6,14)).projects,1)
assert.equal(stats.candidates.find(r=>r.version===profile('interaction').skill.slice(6,14)).status,'expired')
await pool.query("UPDATE office_jobs SET cancelled=true,state='held' WHERE id=$1",[a.id])
assert.equal(await guidance(pool,aTurn),undefined)
await pool.query("UPDATE office_observations SET expires=now()-interval '1 second' WHERE job=$1",[b.id])
assert.equal(await one(pool,'SELECT 1 FROM office_memory($1,$2,$3,$4) WHERE job=$5',[...parameters(edition),b.id]),undefined)
assert.equal((await one(pool,"SELECT count(*)::int n FROM office_development_events")).n,5)
assert.equal((await one(pool,"SELECT count(*)::int n FROM office_deliveries")).n,0)
console.log('PASS worse skill rejected, insufficient evidence shadowed, revoked/expired/cancelled excluded, no releases')
await pool.end()
