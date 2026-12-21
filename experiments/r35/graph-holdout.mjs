import {recall} from '../../office/recall.mjs'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'

const uuid=n=>'01cdef00-fedc-b234-b567-'+String(n).padStart(12,'0')
const version='a'.repeat(64),now=Date.parse('2026-12-21T11:00:00Z')
const q={job:uuid(100),role:27,issue:'persistence',version,now,limit:8}
const f=(n,role,change={})=>({id:uuid(n),role,job:q.job,issue:q.issue,version,skill:'tab-sync',
 outcome:'failure',proof:n.toString(16).padStart(64,'0'),at:new Date(now-n*1000).toISOString(),
 expires:new Date(now+60000).toISOString(),...change})
const cases=[
 [[f(1,27),f(2,38),f(3,36,{skill:'layout'}),f(4,38,{job:uuid(200)})],[1,2]],
 [[f(5,27),f(6,38,{version:'b'.repeat(64)}),f(7,38,{issue:'layout'})],[5]],
 [[f(8,27,{expires:new Date(now).toISOString()}),f(9,38)],[]],
 [[f(10,27),f(11,38),f(12,38,{outcome:'revoked',proof:f(11,38).proof})],[10]],
 [[f(13,27),f(14,38),f(15,27,{outcome:'revoked',proof:f(13,27).proof})],[]],
 [[f(16,27,{outcome:'repair'}),f(17,38,{outcome:'success'}),f(18,36,{outcome:'repair'}),f(19,38,{proof:f(17,38).proof})],[16,17,18]],
 [[f(20,27),f(21,38,{at:new Date(now+10000).toISOString()}),f(22,38,{expires:'invalid'})],[20]],
 [[f(23,38),f(24,27,{job:uuid(200)})],[]],
 [[f(25,27),f(26,38),f(27,38,{job:uuid(200),proof:f(25,27).proof,outcome:'revoked'})],[25,26]],
 [[f(28,27),f(29,38,{skill:'build'}),f(30,27,{skill:'build'}),f(31,38)],[28,29,30,31]]
]
for(const mode of ['direct','graph']){
 let useful=0,returned=0,expected=0
 const ms=[]
 for(const [sample,truth] of cases){
  const wanted=new Set(truth.map(uuid))
  const result=recall(sample,q,mode)
  assert.deepEqual(result,recall([...sample].reverse(),q,mode))
  assert.equal(new Set(result.map(x=>x.proof)).size,result.length)
  assert(result.every(x=>wanted.has(x.id)))
  const directIds=new Set([1,5,10,16,20,25,28,30].map(uuid))
  assert.deepEqual(new Set(result.map(x=>x.id)),new Set([...wanted].filter(id=>mode==='graph'||directIds.has(id))))
  useful+=result.filter(x=>wanted.has(x.id)).length;returned+=result.length;expected+=wanted.size
  for(let i=0;i<101;i++){
   const start=performance.now()
   recall(sample,q,mode)
   ms.push(performance.now()-start)
  }
 }
 console.log(JSON.stringify({mode,cases:cases.length,expected,useful,returned,medianMs:ms.sort((a,b)=>a-b)[Math.floor(ms.length/2)]}))
}
