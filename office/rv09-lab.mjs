// Database and message paths are real. No dispatcher, model or external service.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {pool,one} from '../current/runtime/db.mjs'
import {initLab} from './lab-db.mjs'
import {initialize,enqueue} from './manager.mjs'
import {operate} from './operations.mjs'
import {board,activeBinding} from './company.mjs'

await initLab()
await initialize(pool)
const route=[
 ['manager',1,'Σχεδιασμός'],['lead0',26,'Πρόταση'],['synthesis',1,'Σύνθεση'],
 ['author',27,'Υλοποίηση'],['critique',36,'Ανασκόπηση'],['quality',38,'Δοκιμή']
].map(([key,id,label])=>({key,id,label,role:'Ρόλος '+id,kind:id===38?'local':'Pro'}))
async function seed(title,stage,state,steps=route){
 const id=randomUUID()
 assert.equal(await enqueue({id,text:title},'project'),200)
 const context={...activeBinding(id),plan:{title},team:[26],route:steps}
 const {version}=await one(pool,`UPDATE office_jobs SET stage=$2,state=$3,context=context||$4::jsonb
  WHERE id=$1 RETURNING version`,[id,stage,state,context])
 return {id,version}
}
async function ask(text){
 assert.equal(await enqueue({id:randomUUID(),text}),200)
 return (await one(pool,"SELECT body FROM office_messages WHERE role='manager' ORDER BY seq DESC LIMIT 1")).body
}
const a=await seed('Α','author','running')
const older=await seed('Δ','lead0','queued')
const backend={key:'w0_0',id:29,role:'Ρόλος 29',label:'Δεδομένα',kind:'Pro'}
const b=await seed('Β','lead0','queued',[route[0],backend,...route.slice(1)])
assert.equal((await board()).next.id,older.id)
assert.equal(await operate({...b,action:'urgent'}),200)
assert.equal((await board()).project.id,a.id)
const status=await ask('Τι δουλεύεις τώρα;')
assert.match(status,/Εκτελείται Α · Υλοποίηση/)
assert.match(status,/Επόμενο Β · Πρόταση/)
const team=await ask('Ποιοι συμμετέχουν;')
for(const id of [1,26,27,36,38])assert(team.includes('Ρόλος '+id+' (#'+id+')'))
assert.match(team,/Επόμενο Β .*Ρόλος 29/)
assert.doesNotMatch(team,/Εκτελείται Α .*Ρόλος 29/)
const attempts=[
 ['manager',{thread:randomUUID(),accepted:true}],
 ['lead0',{thread:randomUUID(),accepted:true}],
 ['author',{accepted:false,reasons:['NOT_CONNECTED']}],
 ['quality',{failure:'Δοκιμή απέτυχε'}],
 ['quality',{deferred:true}]
]
for(const [stage,result] of attempts)await pool.query(
 'INSERT INTO office_attempts(lease,job,stage,ended,result) VALUES($1,$2,$3,now(),$4)',[randomUUID(),a.id,stage,result])
const view=await board()
assert.equal(view.current.id,a.id)
assert.equal(view.current.stage,'Υλοποίηση')
assert.equal(view.next.id,b.id)
assert.equal(view.next.stage,'Πρόταση')
assert.deepEqual(view.current.team.map(r=>r.id),[1,26,27,36,38])
assert.deepEqual(view.next.team.map(r=>r.id),[1,29,26,27,36,38])
assert.equal(view.catalog.length,51)
assert.equal(view.specialties.length,8)
assert.equal(view.specialties.find(r=>r.id===17).available,false)
assert.equal(view.project.matchesProfile,true)
assert.equal(view.project.simulated,true)
assert.equal(view.project.calls,2)
assert.equal(view.project.localChecks,1)
assert.equal(view.project.pending.length,3)
assert.deepEqual(view.project.steps.map(s=>s.executions),[1,1,0,0,0,1])
assert.equal(view.project.steps.find(s=>s.key==='quality').state,'pending')
assert.equal(await operate({...a,action:'pause'}),200)
assert.equal((await board()).current,null)
assert.doesNotMatch(await ask('Τι δουλεύεις τώρα;'),/Εκτελείται Α/)
const qa=await seed('Γ','quality','queued')
assert.equal((await board()).next.id,qa.id)
assert.match(await ask('Τι δουλεύεις τώρα;'),/Επόμενο Γ · Δοκιμή/)
assert.equal(await operate({...qa,action:'cancel'}),200)
assert.equal((await board()).next.id,b.id)
await pool.query("UPDATE office_jobs SET context=context||'{\"withdrawn\":true}' WHERE id=$1",[b.id])
assert.equal((await board()).next.id,older.id)
assert.equal(await operate({...older,action:'cancel'}),200)
assert.equal((await board()).next,null)
assert.doesNotMatch(await ask('Τι δουλεύεις τώρα;'),/Επόμενο Β/)
console.log('PASS RV09 current/next, priority, stage, route, attempts, gates, pause, cancel and withdrawal')
await pool.end()
