import assert from 'node:assert/strict'
import test from 'node:test'
import {roles} from '../current/runtime/db.mjs'
import {activeProfile,activeBinding,organize,organizeLegacy,assertActive,assignment,roster,addPanel} from './company.mjs'
import {dossier,intake} from './procedures.mjs'

const id='613102bd-6170-4da5-8ac3-ae84e2966ad3'
const plan={mode:'A',intent:'create',coordination:'gm',risk:'internal',reason:'Διεπαφή',brief:'Αύξηση',title:'Μετρητής',
 teams:[{lead:26,question:'Ροή',workers:[]}],
 checks:[{id:'plus',action:'click',value:''},{id:'count',action:'text',value:'1'}]}
const context=(active,p=plan)=>({file:dossier(id,p.brief,intake({})),plan:p,...organize(p,active,id)})
function fixture(){
 const rows=roles.map(profile=>({id:profile.id,version:1,profile:{...profile},enabled:profile.id!==17}))
 return {rows,query:async()=>({rows})}
}

test('D047 single-screen A uses the first GM decision without bypassing review or QA',async()=>{
 const db=fixture()
 db.rows[25].enabled=false
 const active=await activeProfile(db)
 const single={...plan,teams:[]}
 const x=JSON.parse(JSON.stringify(context(active,single)))
 assert.deepEqual(x.team,[])
 assert.deepEqual(x.route.map(r=>[r.key,r.id,r.kind]),[
  ['manager',1,'Pro'],['author',27,'Pro'],['critique',36,'Pro'],['quality',38,'local']])
 assert.deepEqual(x.decision,{brief:plan.brief,reason:plan.reason})
 for(const r of x.route.slice(1))assert.equal(assertActive(x,id,active,r.key).id,r.id)
 for(const bad of [{mode:'Z'},{coordination:'project-lead'},{risk:'restricted'},{brief:' '},{reason:' '},{checks:[]}]){
  assert.throws(()=>organize({...single,...bad},active,id))
 }
 assert.throws(()=>organizeLegacy(single))
 assert.throws(()=>organize(plan,active,id))
 assert.throws(()=>assertActive({...x,decision:{...x.decision,brief:'tampered'}},id,active,'author'))
 assert.throws(()=>assertActive({...x,route:x.route.filter(s=>s.id!==36)},id,active,'quality'))
 assert.throws(()=>assertActive(x,id,active,'synthesis'))
 for(const role of [1,27,36,38]){
  db.rows[role-1].enabled=false
  const missing=await activeProfile(db)
  assert.throws(()=>assertActive(x,id,missing,'author'))
  assert.throws(()=>organize(single,missing,id))
  db.rows[role-1].enabled=true
 }
})

test('eight candidates use all 51 sources once without inheriting their permissions',async()=>{
 const db=fixture()
 const active=await activeProfile(db)
 assert.deepEqual(active.roles.map(r=>r.key),['gm','lead','design','frontend','backend','qa','review','ops'])
 assert.deepEqual(active.roles.map(r=>r.id),[1,26,17,27,29,38,36,48])
 assert.deepEqual(active.roles.flatMap(r=>r.sources).sort((a,b)=>a-b),roles.map(r=>r.id))
 assert.deepEqual(active.leadIds,[26])
 assert.deepEqual(active.catalog.map(([key,,lead])=>[key,lead]),[[26,26],[29,26]])
 assert.equal(active.roles.find(r=>r.id===17).available,false)
 assert.equal((await roster(db)).length,51)
 assert.equal((await roster(db))[16].available,false)
 db.rows[16].enabled=true
 assert.equal((await roster(db))[16].available,true)
 assert.deepEqual((await activeProfile(db)).leadIds,[26,17])
})

test('A binds intake, director, advice and delivery to the same project and criteria',async()=>{
 const active=await activeProfile(fixture())
 const x=JSON.parse(JSON.stringify(context(active)))
 assert.equal(assertActive({},id,active,'manager').id,1)
 assert.equal(assertActive({...activeBinding(id),file:x.file},id,active,'manager').id,1)
 assert.throws(()=>assertActive({file:x.file},id,active,'manager'))
 assert.throws(()=>assertActive({},id,active,'author'))
 assert.deepEqual(x.route.map(r=>r.id),[1,26,1,27,36,38])
 for(const r of x.route.slice(1))assert.equal(assertActive(x,id,active,r.key).id,r.id)
 assert.equal(assignment(x,'lead0',active,id).task,plan.teams[0].question)
 assert.throws(()=>assignment(x,'lead0',active,'foreign'),/έργο/)
 const change={...plan,intent:'revise'}
 const base='1837ae71-774c-4faa-af12-bbbdd430122d'
 const y={...context(active,change),base,file:dossier(id,change.brief,intake({base,digest:'c'.repeat(64)}))}
 assert.equal(assertActive(y,id,active,'author').id,27)
 assert.throws(()=>assertActive({...y,base:id},id,active,'author'),/βάση/)
})

test('historic, unscoped, extra and cross-team assignments fail closed',async()=>{
 const db=fixture()
 db.rows[16].enabled=true
 const active=await activeProfile(db)
 const withWorker=(lead,role)=>({...plan,teams:[{lead,question:'Ροή',workers:[{role,task:'Σχήμα'}]}]})
 const previous={...plan,coordination:'project-lead',teams:[{lead:15,workers:[],question:'Ροή'}]}
 assert.deepEqual(organizeLegacy(previous).route.map(r=>r.id),[1,2,15,1,27,36,38])
 assert.throws(()=>organize(plan))
 assert.throws(()=>organize(plan,undefined,id))
 assert.throws(()=>organize(previous,active,id))
 assert.throws(()=>organize({...plan,teams:previous.teams},active,id))
 for(const r of roles.filter(r=>r.id!==29))assert.throws(()=>organize(withWorker(26,r.id),active,id))
 assert.throws(()=>organize(withWorker(17,29),active,id))
 const x=context(active,withWorker(26,29))
 assert.deepEqual(x.team,[26,29])
 assert.equal(assertActive(x,id,active,'w0_0').id,29)
 assert.throws(()=>assertActive({...x,...organizeLegacy(plan)},id,active,'author'))
})

test('resume verifies the full route, order, actions, criteria and version',async()=>{
 const active=await activeProfile(fixture())
 const x=context(active)
 for(const change of [
  x=>x.orgVersion=3,x=>x.profileVersion++,x=>x.profileHash='old',x=>x.projectId='foreign',x=>x.file.id='foreign',
  x=>x.file.edition='old',x=>x.file.scope='backend',x=>x.order=5,x=>x.criteriaHash='other',
  x=>x.plan.checks[1].value='50',x=>x.team.push(15),x=>x.route.push(x.route[1]),x=>x.route.splice(-2,1),
  x=>x.route[1].task='other',x=>x.route[1].id=29,x=>x.route.at(-1).id=36,x=>x.route.at(-1).kind='Pro',
  x=>x.route.at(-1).deps=[],x=>x.route.reverse()
 ]){
  const y=structuredClone(x)
  change(y)
  assert.throws(()=>assertActive(y,id,active,'author'),String(change))
 }
 assert.throws(()=>assertActive(x,id,active,'manager'))
 assert.throws(()=>assertActive(x,id,active,'candidate0'))
 assert.throws(()=>assertActive(x,id,{...active,version:2},'quality'))
})

test('a fresh read catches missing, disabled, superseded or mismatched identities',async()=>{
 const db=fixture()
 const x=context(await activeProfile(db))
 for(const idToDisable of [1,26,27,36,38]){
  const row=db.rows[idToDisable-1]
  row.enabled=false
  const active=await activeProfile(db,true)
  assert.throws(()=>assertActive(x,id,active,'lead0'),/διαθέσιμη/)
  assert.throws(()=>organize(plan,active,id),/διαθέσιμη/)
  row.enabled=true
 }
 db.rows[28].enabled=false
 assert.equal(assertActive(x,id,await activeProfile(db),'lead0').id,26)
 db.rows[35].profile.reviewer=36
 db.rows.push({...db.rows[37],version:2})
 db.rows.splice(26,1)
 const updated=await activeProfile(db)
 assert.deepEqual(updated.roles.filter(r=>r.available).map(r=>r.id),[1,26,48])
})

test('Z requires two available equal teams and preserves the blinded review after restart',async()=>{
 const db=fixture()
 const z={...plan,mode:'Z',teams:[...plan.teams,{lead:17,question:'Εναλλακτική',workers:[]}],
  checks:[...plan.checks,{id:'detail',action:'benefit',value:'Επόμενο'}]}
 const initial=await activeProfile(db)
 assert.throws(()=>organize(z,initial,id),/διαθέσιμη/)
 db.rows[16].enabled=true
 const active=await activeProfile(db)
 const uneven=structuredClone(z)
 uneven.teams[0].workers.push({role:29,task:'Μοντέλο'})
 assert.throws(()=>organize(uneven,active,id),/ίσου μεγέθους/)
 const x=context(active,z)
 assert.equal(assertActive(x,id,active,'candidate1').id,27)
 x.trial0={eligible:true,source:'one',benefit:1}
 x.trial1={eligible:true,source:'two',benefit:1}
 assert.throws(()=>assertActive(x,id,active,'synthesis'))
 addPanel(x)
 const recovered=JSON.parse(JSON.stringify(x))
 assert.equal(assertActive(recovered,id,active,'panel0').id,36)
 assert.equal(assertActive(recovered,id,active,'trial0').id,38)
 recovered.route.find(r=>r.key==='candidate0').deps=['lead2']
 assert.throws(()=>assertActive(recovered,id,active,'panel1'))
})
