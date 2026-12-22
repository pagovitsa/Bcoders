import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {pool,one,lab,file} from '../current/runtime/db.mjs'
import {initialize} from './manager.mjs'
import {rehearse,request,rehearseIncident} from './probe.mjs'

assert.match(lab||'',/^lab_[a-z0-9]{6,20}$/)
assert.equal((await one(pool,"SELECT to_regclass('public.control') missing")).missing,null)
import {initLab} from './lab-db.mjs'
await initLab()
await initialize(pool)
const req=request()
const now=Date.now()
const ai={allowed:true,reasons:[],auth:'chatgpt',plan:'pro',reserve:0,
 checkedAt:new Date(now).toISOString(),confirmedAt:new Date(now-3000).toISOString(),
 expiresAt:new Date(now+100000).toISOString(),remaining:1,
 windows:[{remaining:1,usedPercent:99,resetsAt:null}]}
const source=`"use client"
import {useState,useEffect} from "react"
export default function Studio(){
 const [n,setN]=useState(0)
 useEffect(()=>{setN(Number(localStorage.getItem("paper")||0))},[])
 return <main><h1>Χαρτί</h1><p data-testid="total">{n} kg</p><button data-testid="paper" onClick={()=>{localStorage.setItem("paper",String(n+2));setN(n+2)}}>Προσθήκη 2 κιλών</button></main>
}`
const result=await rehearse(req,{...ai,started:true,source,phase:'completed',thread:randomUUID(),after:ai})
assert.equal(result.state,'passed',JSON.stringify(result))
const row=await one(pool,`SELECT evidence->>'origin' AS origin,active_ai,encode(sha256(archive),'hex') AS digest,
 (SELECT count(*)::int FROM office_jobs) AS jobs, (SELECT count(*)::int FROM office_deliveries) AS releases FROM office_probe,control`)
assert.deepEqual(row,{origin:'SIMULATED_AI',active_ai:null,digest:result.digest,jobs:0,releases:0})
await assert.rejects(rehearse(request(),null),{code:'23505'})
console.log('PASS isolated probe, singleton, no jobs/releases, source and artifact bound',result.qa,result.review,result.negativeDetected)
assert((await one(pool,'SELECT candidate FROM office_probe')).candidate===source)
await assert.rejects(rehearseIncident(),/incident/)
await pool.query(`UPDATE office_probe SET state='failed',candidate=null,archive=null,desktop=null,mobile=null,
 evidence='{"origin":"CODEX_PRO","failure":"LOCAL_CHECK","test":true}'`)
await rehearseIncident()
assert.equal((await one(pool,"SELECT receipt->>'lease' AS lease FROM office_probe_incident")).lease,req.attempt)
assert.equal(await one(pool,'SELECT 1 FROM office_probe'),undefined)
await assert.rejects(rehearseIncident(),/incident/)
const next=request()
assert.equal((await rehearse(next,null)).state,'held')
assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,next.attempt)
await assert.rejects(rehearseIncident(),/incident/)
console.log('PASS known lost build archived once, ambiguous outcome retained')
await pool.end()
