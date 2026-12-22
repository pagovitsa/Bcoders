import assert from 'node:assert/strict'
import test from 'node:test'
import {summarize} from './insights.mjs'

const cards=new Map([
 [1,{role:'General Manager',method:'Συντονισμός'}],
 [27,{role:'Μηχανικός διεπαφών',method:'Διεπαφή'}],
 [38,{role:'Έλεγχος ροών',method:'Δοκιμή'}]
])
const route=[
 {key:'manager',id:1},{key:'synthesis',id:1},{key:'author',id:27},
 ...['trial0','trial1','quality'].map(key=>({key,id:38,kind:'local'}))
]

test('one project per delivery, one observation per completed attempt, no additional metrics',()=>{
 const attempts=[
  {stage:'manager',accepted:true},
  {stage:'synthesis',accepted:true},
  {stage:'author',skill:'focus',accepted:false},
  {stage:'author',skill:'focus',accepted:true},
  {stage:'quality',checks:0},
  {stage:'quality',checks:22}
 ]
 const {roles,...report}=summarize([{mode:'A',route,delivered:true,repairs:1,attempts}],cards)
 const counts={projects:1,delivered:1,innovation:0,opportunities:0}
 assert.deepEqual(report,{days:30,...counts,repairs:1,
  modes:[{mode:'A',...counts}]})
 assert.equal(roles.length,3)
 assert.deepEqual(roles.find(r=>r.role===cards.get(1).role),
  {role:'General Manager',skill:'Συντονισμός',attempts:2,accepted:2})
 assert.deepEqual(roles.find(r=>r.role===cards.get(27).role),
  {role:'Μηχανικός διεπαφών',skill:'Εστίαση',attempts:2,accepted:1})
 assert.deepEqual(roles.find(r=>r.role===cards.get(38).role),
  {role:'Έλεγχος ροών',skill:'Δοκιμή',attempts:2,accepted:1})
})

test('only a delivered Z winner with a matching eligible trial confirms a benefit',()=>{
 const trial={source:'w',eligible:true,benefit:1}
 const z={route,mode:'Z',delivered:true,winner:'w',source:'w',trials:[trial]}
 const report=summarize([
  {...z,attempts:[{stage:'trial0',eligible:false},{stage:'trial1',eligible:true}]},
  {...z,delivered:false},
  {...z,winner:'other'},
  {...z,trials:[{...trial,eligible:false}]},
  {...z,trials:[{...trial,source:'other'},{...trial,benefit:0}]},
  {...z,mode:'A'}
 ],cards)
 assert.deepEqual(report.modes,[
  {mode:'A',projects:1,delivered:1,opportunities:0,innovation:0},
  {mode:'Z',projects:5,delivered:4,opportunities:4,innovation:1}
 ])
 assert.equal(report.opportunities,4)
 assert.equal(report.innovation,1)
 assert.equal(report.roles[0].accepted,1)
})

test('attempts before planning count without leaking text or metadata',()=>{
 const privateText='PRIVATE-TEXT'
 const report=summarize([
  {route:null,mode:'Z',attempts:[{stage:'manager',thread:privateText,get input(){throw Error('unexpected access')}}]},
  {mode:privateText,route:[{key:'worker',id:27,role:privateText,task:privateText}],attempts:[
   {stage:'worker',skill:privateText,accepted:'true'},
   {stage:'worker',skill:'__proto__'},
   {stage:'worker',skill:'panel',accepted:true},
   {stage:privateText,skill:privateText}
  ]},
  {attempts:null}
 ],cards)
 assert(!JSON.stringify(report).includes(privateText))
 assert.equal(report.projects,3)
 assert.deepEqual(report.modes,[])
 assert.equal(report.roles.find(r=>r.role==='General Manager').attempts,1)
 assert.equal(report.roles.find(r=>r.skill==='Διεπαφή').accepted,0)
 assert.equal(report.roles.find(r=>r.skill==='Ομάδα κριτών').accepted,1)
})
