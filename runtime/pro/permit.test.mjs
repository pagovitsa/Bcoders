import test from 'node:test'
import assert from 'node:assert/strict'
import {Duplex} from 'node:stream'
import {exchange} from '../permit.mjs'

const pre=['--version','login','app-server']
const flow=[...pre,'exec',...pre]
function stream(sequence,issued,reply={allowed:true,started:true}){
 let n=0
 const send=(s,msg)=>s.push(JSON.stringify(msg)+'\n')
 const next=s=>n===sequence.length?send(s,reply):send(s,{requestStart:sequence[n]})
 return new Duplex({read(){},write(data,enc,done){
  if(data.toString()==='go\n'){
    issued.push(sequence[n++])
    send(this,{spawned:true})
  }
  next(this)
  done()
 }})
}
test('T22 · permit each CLI operation exactly once and deny duplicated or premature exec',async()=>{
 for(const steps of [flow,['exec'],[...pre,'exec','exec'],pre]){
  const issued=[]
  const result=exchange(stream(steps,issued),{action:'exec'},(_,grant)=>grant())
  if(steps===flow)assert.deepEqual(await result,{allowed:true,started:true})
  else await assert.rejects(result)
  assert.ok(issued.filter(v=>v==='exec').length<=1)
 }
})
test('T22 · pause after delayed preflight prevents exec and a later pause prevents post-check',async()=>{
 for(const cutoff of [3,4]){
   const issued=[]
   await assert.rejects(exchange(stream(flow,issued),{action:'exec'},async(_,grant)=>{
    if(issued.length===cutoff)throw Error('paused')
    await grant()
   }),/paused/)
   assert.deepEqual(issued,flow.slice(0,cutoff))
 }
})

test('T22 · retain complete work on failed post-login, never trust contradictory no-start',async()=>{
 const done={allowed:true,started:true,after:{allowed:false,reasons:['AUTH_REQUIRED']}}
 const run=row=>exchange(stream(flow.slice(0,6),[],row),{action:'exec'},(_,grant)=>grant())
 assert.deepEqual(await run(done),done)
 await assert.rejects(run({...done,started:false,allowed:false}),/ambiguous/)
})
