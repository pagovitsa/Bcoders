import test from 'node:test'
import assert from 'node:assert/strict'
import {Duplex} from 'node:stream'
import {currentGrant} from './gate.mjs'
import {exchange} from '../permit.mjs'
import {readFileSync} from 'node:fs'
import {turnTimeout} from './gate.mjs'
import {transportTimeout} from '../permit.mjs'

test('T22 · a long turn still fits both account checks, service lifetime and queue lease',()=>{
 const lifetime=name=>Number(readFileSync(new URL('../ops/bc-'+name+'@.service',import.meta.url),'utf8')
   .match(/^RuntimeMaxSec=(\d+)$/m)[1])*1000
 const pro=lifetime('pro'), egress=lifetime('egress')
 assert.ok(turnTimeout>170000)
 assert.ok(turnTimeout+2*(3500+5000+15000)+15000<=pro)
 assert.ok(pro<egress&&egress<transportTimeout&&transportTimeout<600000)
})

const pre=['--version','login','app-server']
const flow=[...pre,'exec',...pre]
function stream(sequence,issued,reply={allowed:true,started:true}){
 let n=0
 const send=(s,msg)=>s.push(JSON.stringify(msg)+'\n')
 const next=s=>n===sequence.length?send(s,reply):send(s,{requestStart:sequence[n]})
 return new Duplex({read(){},write(data,enc,done){
  if('until' in JSON.parse(data.toString())){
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

test('T22 · a stalled receiver cannot use a stale grant after owner pause',()=>{
 const line=JSON.stringify({until:10750})
 assert.equal(currentGrant(line,10000),true)
 assert.equal(currentGrant(line,10750),false)
 assert.equal(currentGrant(line,12500),false)
 assert.equal(currentGrant(line,9999),false)
})

test('T22 · two synthetic requests queue behind one occupied slot and enter separately',async()=>{
 const {spawn}=await import('node:child_process')
 const {once}=await import('node:events')
 const {mkdtempSync,rmSync}=await import('node:fs')
 const dir=mkdtempSync('/tmp/bc-slot-')
 const start=()=>{
   const p=spawn('/usr/bin/flock',['-w','3',dir+'/cli',process.execPath,'-e',
     "console.log(Date.now());setTimeout(()=>console.log(Date.now()),200)"],{stdio:['ignore','pipe','inherit']})
   let out=''
   p.stdout.on('data',d=>out+=d)
   return {p,result:once(p,'close').then(([code])=>{assert.equal(code,0);return out.trim().split(/\s+/).map(Number)})}
 }
 try{
  const owner=start()
  await once(owner.p.stdout,'data')
  const waiting=start()
  const [[a,b],[c,d]]=await Promise.all([owner.result,waiting.result])
  assert.ok(a<b&&b<=c&&c<d)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
