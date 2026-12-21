import {test} from 'node:test'
import assert from 'node:assert/strict'
import {assess,category,profile,experiments} from './development.mjs'
import {study} from './study-fixture.mjs'
test('frozen studies cannot grant a trial after a fault or a missed check',()=>{
 const rows=experiments()
 assert.deepEqual(rows.map(r=>r.status),['rejected','rejected'])
 assert.deepEqual(rows[0].recovery,[0,3])
 assert.deepEqual(rows[1].second,[14,15,3,3])
 assert.deepEqual(rows[0].reference,[21,15,3,3,3])
})
test('failure classes are determined by trusted checks',()=>{
 const steps=['keyboard','text','reload','text','click','text'].map(action=>({action}))
 assert.deepEqual(steps.map((_,i)=>category('Αστοχία στο βήμα '+(i+1)+'.',steps)),
  ['keyboard','keyboard','persistence','persistence','interaction','interaction'])
 assert.equal(category('Αποτυχία build Next.js',[]),'build')
 assert.equal(category('Αστοχία διάταξης ή προσβασιμότητας',[]),'layout')
 for(const invalid of ['__proto__','review','policy','none','admin','toString'])assert.equal(profile(invalid),null)
})
test('promotion requires two independent domains with a real gain and hard veto',()=>{
 const decide=s=>assess('persistence',s).status
 assert.equal(decide(study()),'trial')
 assert.equal(decide(null),'shadow')
 const one=study()
 one.pairs.pop()
 assert.equal(decide(one),'shadow')
 const tied=study()
 for(const p of tied.pairs)p.candidate.innovation=1
 assert.equal(decide(tied),'shadow')
 for(const change of [s=>s.role=1,s=>s.guide=profile('keyboard').digest,s=>s.pairs[0].transfer=true,s=>s.pairs[1].transfer=false,
  s=>s.pairs[0].recovery={total:3,baseline:3,candidate:2},s=>s.pairs[1].domain=s.pairs[0].domain,
  s=>s.pairs[0].hidden=false,s=>s.pairs[0].candidate.quality=9,s=>s.pairs[0].candidate.innovation=0,
  s=>s.pairs[1].judge=s.pairs[0].baseline.author,s=>s.pairs[0].candidate.author=s.pairs[0].judge,
  s=>s.pairs[1].candidate.artifact=s.pairs[0].candidate.artifact,s=>s.pairs[1].candidate.budget=profile('layout').digest,
  s=>s.pairs[1].controlDetected=false,s=>s.pairs[1].project=s.pairs[0].project]){
  const altered=study()
  change(altered)
  assert.notEqual(decide(altered),'trial')
 }
})
