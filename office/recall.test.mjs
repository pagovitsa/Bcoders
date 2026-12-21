import assert from 'node:assert/strict'
import test from 'node:test'
import {recall} from './recall.mjs'

const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const digest=n=>n.toString(16).padStart(64,'0')
const scope={job:uuid(900),role:27,issue:'persistence',version:digest(900)}
const query={...scope,now:Date.parse('2026-03-01T10:00:00Z')}
const row=(n,extra={})=>({...scope,id:uuid(n),proof:digest(n),skill:'tab-sync',
 outcome:'failure',at:'2026-03-01T09:00:00Z',expires:'2026-04-01T00:00:00Z',...extra})
const source=row(1,{note:'private text'})
const qa=row(2,{role:38,outcome:'repair',at:'2026-03-01T12:00:00+02:00'})
const ids=rows=>recall(rows,query).map(hit=>hit.id)

test('one shared skill edge, direct hits first, only evidence references leave the snapshot',()=>{
 const rows=[qa,source,row(3,{role:38,skill:'other'}),row(4,{role:39,issue:'interaction'})]
 const direct={id:uuid(1),proof:digest(1),issue:'persistence',role:27,distance:0,via:'direct'}
 const linked={id:uuid(2),proof:digest(2),issue:'persistence',role:38,distance:1,via:'skill'}
 assert.deepEqual(recall(rows,query,'direct'),[direct])
 assert.deepEqual(recall(rows,query),[direct,linked])
 assert.deepEqual(ids([qa]),[])
})

test('scope, expiry and malformed metadata block both seeds and linked evidence',()=>{
 for(const change of [
  {job:uuid(901)},{version:digest(901)},{issue:'keyboard'},{role:0},{role:'27'},
  {at:'2026-03-01T10:00:00.001Z'},{at:'2026-03-01T10:00:00.000001Z'},{expires:'2026-03-01T10:00:00Z'},
  {at:'2026-02-29'},{expires:null},{at:'yesterday'},{id:'private text'},
  {outcome:'unknown'},{skill:'tab sync'},{proof:'not a digest'},{proof:[digest(2)]}
 ]){
  assert.deepEqual(ids([{...source,...change},qa]),[])
  assert.deepEqual(ids([source,{...qa,...change}]),[source.id])
 }
})

test('revocations apply before expansion, regardless of record order and marker expiry',()=>{
 const marker=row(5,{outcome:'revoked',proof:source.proof,role:38,issue:'review',
  expires:'2026-03-01T09:30:00Z'})
 assert.deepEqual(ids([source,qa,marker]),[])
 assert.deepEqual(ids([marker,source,qa]),[])
 assert.deepEqual(ids([source,qa,{...marker,proof:qa.proof}]),[source.id])
 assert.deepEqual(ids([source,qa,{...marker,at:'invalid'}]),[])
 for(const change of [{job:uuid(901)},{version:digest(901)},{at:'2026-03-02'}]){
  assert.deepEqual(ids([source,qa,{...marker,...change}]),[source.id,qa.id])
 }
})

test('ranking and limits are independent of input order and repeated proof',()=>{
 const recent=row(9,{at:'2026-03-01T09:59:59Z',outcome:'success'})
 const rows=[qa,recent,source,row(3),row(4,{proof:source.proof})]
 const expected=[recent.id,source.id,uuid(3),qa.id]
 assert.deepEqual(ids(rows),expected)
 assert.deepEqual(ids(rows.reverse()),expected)
 const many=Array.from({length:30},(_,i)=>row(i))
 assert.equal(ids(many).length,5)
 // At saturation the five direct observations take precedence over a related QA witness.
 assert.deepEqual(ids([qa,...many.slice(5,10),row(88,{role:38,issue:'layout'})]),ids(many.slice(5,10)))
 assert.equal(recall(many,{...query,limit:100}).length,20)
 assert.deepEqual(recall(rows,{...query,limit:1}).map(hit=>hit.id),[recent.id])
})

test('invalid request cannot broaden retrieval',()=>{
 for(const change of [{role:0},{issue:'private'},{version:''},{job:'*'},{now:NaN},{limit:0}]){
  assert.deepEqual(recall([source,qa],{...query,...change}),[])
 }
 assert.deepEqual(recall([null,source],query,'other'),[])
})
