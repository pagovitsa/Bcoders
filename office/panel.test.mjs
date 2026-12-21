import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ballot,select,needsPanel,sealVote} from './panel.mjs'

const trial={eligible:true,benefit:1,qa:18,verification:4,source:'one',attempt:'private',bytes:12}
function pair(){
 return {trial0:trial,trial1:{...trial,source:'two',attempt:'other',bytes:20},
  criteriaHash:'v1',plan:{brief:'Ροή'},route:[{key:'candidate0',deps:['lead1']},{key:'candidate1',deps:['lead0']}],
  lead0:{approach:'lead0 κείμενο',evidence:'one@two.example',risk:'απώλεια'},
  lead1:{approach:'team 2 σύμβολο',evidence:'https://example.net/',risk:'αντίθεση'}}
}
function vote(x,a,b){
 x.panel0=sealVote(x,'panel0',{pick:a,reason:'Evidence 1'},'a','t1')
 x.panel1=sealVote(x,'panel1',{pick:b,reason:'Evidence 2'},'b','t2')
 return select(x)
}
test('opposite ballots omit identity, eligibility internals and prior vote',()=>{
 const x=pair(),a=ballot(x,'panel0')
 vote(x,'right','left')
 const b=ballot(x,'panel1')
 assert.deepEqual(a.entries,b.entries.reverse())
 assert.doesNotMatch(JSON.stringify(b),/lead0|team|example|Evidence|source|bytes|private|attempt/)
})
test('concordant preferences can resolve a tie, position bias cannot',()=>{
 const x=pair()
 assert.equal(vote(x,'right','left').winner,'two')
 assert.equal(vote(x,'left','right').winner,'one')
 assert.equal(vote(x,'tie','tie').winner,'one')
 assert(vote(x,'left','left').hold)
 assert(vote(x,'right','tie').hold)
 assert(select(pair()).hold)
})
test('changed candidates, replay, altered reason and forged thread cannot settle a tie',()=>{
 for(const change of [x=>x.criteriaHash='v2',x=>x.lead0.risk='new',x=>x.panel0.reason='changed',
  x=>x.panel0.thread='t2',x=>x.trial1.attempt='another',x=>x.panel0.attempt='b']){
  const x=pair()
  vote(x,'right','left')
  change(x)
  assert(select(x).hold)
 }
 const x=pair()
 vote(x,'right','left')
 x.panel0=sealVote(x,'panel0',x.panel0,'a','t2')
 assert(select(x).hold)
})
test('identical anonymous entries cannot support a preference, same-source instability holds',()=>{
 const x=pair()
 x.lead0=x.lead1
 assert.equal(vote(x,'right','left').winner,'one')
 x.trial1.source='one'
 x.trial1.benefit=0
 assert(select(x).hold)
})
test('ineligibility or measured benefit precedes votes',()=>{
 for(const patch of [{eligible:false},{benefit:0}]){
  const x=pair()
  vote(x,'right','left')
  Object.assign(x.trial1,patch)
  assert(!needsPanel(x))
  assert.equal(select(x).winner,'one')
  assert.throws(()=>ballot(x,'panel1'))
 }
})
