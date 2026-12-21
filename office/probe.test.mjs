import assert from 'node:assert/strict'
import test from 'node:test'
import {execution,outcome,quotaStops,request,verify} from './probe.mjs'
import {contractFor} from './pro/office.mjs'
import {proposal} from './pro/protocol.mjs'
import {hash} from '../current/runtime/rpc.mjs'

const now=Date.UTC(2026,11,22)
const ai={allowed:true,reasons:[],auth:'chatgpt',plan:'pro',reserve:0,
 checkedAt:new Date(now).toISOString(),confirmedAt:new Date(now-3000).toISOString(),
 expiresAt:new Date(now+100000).toISOString(),remaining:1,
 windows:[{remaining:1,usedPercent:99,resetsAt:null},{remaining:90,usedPercent:10,resetsAt:now/1000+120}]}
const source='"use client"; export default function Studio(){return <main>Δοκιμή</main>}'

test('only an explicit single flag can arm the fixed research request',()=>{
 assert.equal(execution([]),false)
 assert.equal(execution(['--preflight']),false)
 assert.equal(execution(['--execute']),true)
 for(const args of [['--exec'],['--execute','--execute'],['--execute','--lab=x'],['--execute','extra']])
  assert.throws(()=>execution(args))
 const req=request()
 assert.equal(req.kind,'research')
 assert.equal(req.expected,8)
 assert.ok(!('office' in req))
 assert.equal(contractFor(req).proposal,proposal)
 assert.equal(req.goal,request().goal)
 assert.notEqual(req.attempt,request().attempt)
})

test('a positive official allowance needs no extra percentage threshold, but must be current and consistent',()=>{
 assert.deepEqual(quotaStops(ai,now),[])
 const empty={remaining:0,windows:[{remaining:0,usedPercent:100,resetsAt:null}]}
 assert.deepEqual(quotaStops({...ai,...empty},now),['QUOTA_HOLD'])
 for(const override of [{auth:'api'},{plan:'other'},{allowed:false},{confirmedAt:null},{expiresAt:ai.checkedAt},
  {remaining:null},{remaining:90},{windows:[]},{windows:[{...ai.windows[0],resetsAt:now/1000}]}])
  assert.ok(quotaStops({...ai,...override},now).length)
 for(const when of [now-1,now+60000])assert.ok(quotaStops(ai,when).length)
 assert.deepEqual(quotaStops({allowed:false,reasons:['CREDIT_HOLD','private text']},now),['CREDIT_HOLD','QUOTA_UNKNOWN'])
})

test('only a canonical completed turn or explicit non-start can release the Pro slot',()=>{
 const good={...ai,started:true,source,phase:'completed',thread:request().attempt,after:ai}
 const denied={started:false,allowed:false,reasons:['CREDIT_HOLD']}
 assert.equal(outcome(good,now),'checking')
 assert.equal(outcome({...good,after:{allowed:false,reasons:['QUOTA_HOLD']}},now),'checking')
 assert.equal(outcome(denied,now),'rejected')
 for(const bad of [null,{}, {...good,source:JSON.stringify({source})},{...good,source:'invalid'},
  {...good,thread:null},{...good,phase:'message'},{...good,after:null},{...good,started:false},{...good,auth:'api'},
  {...good,after:{allowed:true,reasons:[]}},{...good,remaining:90},
  {...good,after:{allowed:true,reasons:['QUOTA_UNKNOWN']}},{...denied,started:true},{...denied,source}])
  assert.equal(outcome(bad,now),'held')
})

test('negative control must fail on exactly the changed expectation in all three views on the same bytes',async()=>{
 const archive=Buffer.from('fixture')
 const digest=hash(archive),sourceHash=hash(source)
 let positive,grants=0
 const permit=async()=>{grants++}
 const compile=async({author,plan})=>{
  assert.equal(author.source,source)
  positive=structuredClone(plan.checks)
  return {archive,digest,sourceHash,review:4,qa:3*(4+positive.length)}
 }
 const negative=async(zip,d,h,wrong)=>{
  assert.equal(zip,archive)
  assert.equal(d,digest)
  assert.equal(h,sourceHash)
  assert.deepEqual(positive.slice(0,-1),wrong.slice(0,-1))
  assert.equal(positive.at(-1).value,'4 kg')
  assert.equal(wrong.at(-1).value,'8 kg')
  return {failure:'Υπολογιστής · Αστοχία στο βήμα 9. Κινητό · Αστοχία στο βήμα 9. Tablet · Αστοχία στο βήμα 9.'}
 }
 const result=await verify(source,permit,compile,negative)
 assert.equal(grants,2)
 assert.deepEqual(result,{state:'passed',digest,qa:39,review:4,negativeDetected:true})
 for(const response of [{},{failure:'Αστοχία στο βήμα 9.'},{failure:'unrelated failure'}])
  assert.equal((await verify(source,permit,compile,async()=>response)).state,'failed')
 await assert.rejects(verify(source,permit,async input=>({...await compile(input),sourceHash:digest}),negative),/binding/)
 await assert.rejects(verify(source,async()=>{throw Error('expired')},compile,negative),/expired/)
})

test('unanswered QA socket retries identical bytes, never retries a failing verdict',async()=>{
 const {inspectViews}=await import('./quality.mjs')
 const input={artifact:'same'}
 const delays=[]
 const send=async value=>{
  assert.equal(value,input)
  if(!delays.length)throw Object.assign(Error('reset'),{code:'ECONNRESET'})
  if(delays.length===1)throw Error('qa-incomplete')
  return {passed:false}
 }
 assert.deepEqual(await inspectViews(input,send,async n=>delays.push(n)),{passed:false})
 assert.deepEqual(delays,[500,1500])
 await assert.rejects(inspectViews(input,async()=>{throw Error('qa-timeout')},assert.fail),/qa-timeout/)
 let attempts=0
 await assert.rejects(inspectViews(input,async()=>{attempts++;throw Error('qa-incomplete')},async()=>{}),/qa-incomplete/)
 assert.equal(attempts,5)
 assert.equal(execution(['--replace-lost-build']),true)
})
