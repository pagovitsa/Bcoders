import assert from 'node:assert/strict'
import {coverage,interval} from '../watch.mjs'

const tick=300000,hour=3600000
const sample=(utc,ok=true)=>({revision:'r',utc,mono:utc,boot:'b',ok,ai:true})
function check(rows,end,unknown,longest,uncertain=false,hours=72){
 const w=coverage(rows,'r',0,end,hours)
 assert.equal(w.unknown,unknown)
 assert.equal(w.longest,longest)
 assert.equal(w.uncertain,uncertain)
 assert.ok(0<=w.longest&&w.longest<=w.unknown&&w.unknown<=w.elapsed)
 assert.equal(w.confirmed+w.unknown,w.elapsed)
 assert.ok(0<=w.ai&&w.ai<=w.confirmed)
 return w
}
const series=bits=>Array.from(bits,(v,i)=>sample(i*tick,v==='1'))
check(series('1001'),3*tick,900000,900000)
check(series('101101'),5*tick,1200000,600000)
check(series('10'),480000,480000,480000)
check([],tick,tick,tick)
check(series('111'),2*tick,0,0)
check(series('111').slice(1),3*tick,2*tick,tick)
check(series('101').slice(1),3*tick,3*tick,3*tick)
check([sample(0),sample(330000)],370000,70000,70000)
check([sample(0),sample(360001)],360001,360001,360001,true)
for(const changes of [{boot:'new'},{mono:tick-30001},{mono:0},{mono:null}]){
 check([sample(0),{...sample(tick),...changes}],tick,tick,tick,true)
}
for(const t of [tick,tick-1])check([...series('11'),sample(t),sample(2*tick)],2*tick,tick,tick,true)
check([sample(-1),sample(0),sample(tick+1)],tick,tick,tick,true)
check([sample(0),{...sample(tick),revision:'other'}],tick,tick,tick)
check([sample(0),{...sample(tick),ai:false}],tick,0,0)
const recent=utc=>({...sample(utc),connection:'confirmed',measuredAt:utc})
assert.equal(check([recent(0),recent(tick)],tick,0,0).ai,0)
assert.equal(check([recent(0),{...recent(59999),measuredAt:0}],59999,0,0).ai,59999)
assert.equal(check([recent(0),{...recent(60000),measuredAt:0}],60000,0,0).ai,0)
check([], -1,0,0,true)
check([sample(0),{...sample(tick/2),revision:'other'},sample(tick)],tick,tick,tick)
for(const index of [0,1]){
 const pair=fields=>series('11').map((s,i)=>i===index?{...s,...fields}:s)
 for(const mono of [null,'0',-1]){
  const rows=pair({mono})
  assert.equal(interval(...rows).unknown,tick)
  check(rows,tick,tick,tick,true)
 }
 assert.equal(check(pair({ok:'false'}),tick,tick,tick).ok,1)
 assert.equal(check(pair({ai:'false'}),tick,0,0).ai,0)
}
for(const hours of [72,168,720]){
 const end=hours*hour
 for(const delta of [-1,0,1]){
  const elapsed=Math.min(end,end+delta)
  const w=check([sample(end-tick),sample(end),sample(end+1)],end+delta,
   delta<0?elapsed:end-tick,delta<0?elapsed:end-tick,false,hours)
  assert.equal(w.complete,delta>=0)
  assert.equal(w.elapsed,elapsed)
  assert.equal(w.ai,delta>=0?tick:0)
 }
}
