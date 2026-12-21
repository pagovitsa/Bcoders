import {compare} from './selection.mjs'
import assert from 'node:assert/strict'

// Both runners see exactly the same 3 x 3 x 2 x 2 x 2 pairs.
const cases=[]
for(const a of [-1,0,1]) for(const b of [-1,0,1])
 for(const sa of [10,20]) for(const sb of [10,20]) for(const reverse of [false,true]){
  const item=(source,rank,bytes)=>rank<0?{source,attempt:source,eligible:false}:
   {source,attempt:source,eligible:true,benefit:rank,bytes}
  const pair=[item('1',a,sa),item('2',b,sb)]
  const want=a===-1&&b===-1?'hold':a>b||a===b&&sa<=sb?'1':'2'
  cases.push({pair:reverse?pair.reverse():pair,want})
 }
function actual(pair){
 const r=compare(pair)
 return r.hold?'hold':r.winner
}
if(process.argv.includes('--plain')){
 for(const {pair,want} of cases)assert.equal(actual(pair),want)
 console.log(cases.length)
}
const model={
 name:'Bcoders Z selection',
 assumptions:['Two already measured candidates, with distinct source hashes 1 and 2, both input orders.',
 'Eligibility, binary bonus, sizes 10 and 20 only. No queue, database, build or AI.'],
 init:()=>({winner:'pending'}),
 terminal:s=>s.winner!=='pending',
 actions:[{
  name:'select',
  params:()=>cases,
  pre:s=>s.winner==='pending',
  refuses:false,
  apply:(s,c)=>({winner:actual(c.pair)}),
  post:(before,after,c)=>after.winner===c.want||'wrong result, expected '+c.want,
 }],
 invariants:[{name:'known-outcome',holds:s=>['pending','hold','1','2'].includes(s.winner)||'unknown winner'}],
}
