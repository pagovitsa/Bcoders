// Synthetic history in a disposable PostgreSQL lab. No model or worker calls.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {one,pool,tx} from '../current/runtime/db.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {initLab} from './lab-db.mjs'
import {initialize,enqueue,claim,prompt,authorize,buildKey,finish,recover,http} from './manager.mjs'
import {activeProfile,organize,organizeLegacy,roster} from './company.mjs'
import {operate} from './operations.mjs'
import {dossier,edition,intake} from './procedures.mjs'
import {parameters,archives} from './evidence.mjs'
import {publish} from './quality.mjs'

await initLab()
const registry=async()=> (await pool.query('SELECT * FROM roles ORDER BY id,version')).rows
const original=await registry()
assert.equal(original.length,51)
await initialize(pool)
const active=await activeProfile(pool)
assert.deepEqual(active.roles.map(r=>r.id),[1,26,17,27,29,38,36,48])
assert.deepEqual(active.leadIds,[26])
const job=id=>one(pool,'SELECT * FROM office_jobs WHERE id=$1',[id])
const ticket=()=>({id:randomUUID(),text:'Συνθετικό έργο'})
const submit=t=>enqueue(t,'project')
const plan=lead=>({intent:'create',reply:'Δοκιμή',mode:'A',reason:'Ροή',risk:'internal',coordination:'gm',
 title:'Μετρητής',brief:'Αύξηση',teams:[{lead,question:'Βήματα',workers:[]}],
 checks:[{id:'plus',action:'click',value:''},{id:'count',action:'text',value:'1'}]})
const response=lead=>({allowed:true,started:true,source:JSON.stringify(plan(lead)),thread:randomUUID(),after:{allowed:true,reasons:[]}})
async function take(id){
 const ai={allowed:true,auth:'chatgpt',plan:'pro',checkedAt:new Date().toISOString()}
 assert.equal((await pool.query('UPDATE control SET measured_at=now(),ai=$1 WHERE active_ai IS NULL',[ai])).rowCount,1)
 const claimed=await claim()
 assert.equal(claimed?.id,id)
 return claimed
}

// 15 was a legitimate lead. Even a result bypassing the model's output validator must fail at commit.
async function rejectNinth(){
 const t=ticket()
 assert.equal(await submit(t),200)
 const j=await take(t.id)
 const goal=JSON.parse((await prompt(j)).goal)
 assert.deepEqual(goal.leadIds,[26])
 assert(!goal.catalog.some(([id])=>id===15))
 await finish(j,response(15))
 const held=await job(t.id)
 assert.equal(held.state,'held')
 assert(held.context.hold)
 assert(!held.context.route)
 assert.equal(await claim(),undefined)
}
assert.deepEqual(organizeLegacy(plan(15)).team,[15])
await rejectNinth()

// Load old rows directly, never issue a new certificate for a historical fixture.
const old=[hash('old edition'),hash('old release'),hash('old suite'),true]
const current=parameters(edition)
async function seedJob({id,text},state,stage,context){
 await pool.query("INSERT INTO office_messages(id,role,body) VALUES($1,'owner',$2)",[id,text])
 await pool.query('INSERT INTO office_project_requests(id) VALUES($1)',[id])
 await pool.query('INSERT INTO office_jobs(id,state,stage,context) VALUES($1,$2,$3,$4)',[id,state,stage,context])
}
async function seed(kind){
 const {id,text}=ticket()
 const [ed,release,suite]=kind==='current'?current:old
 const attempt=randomUUID(), source='// '+kind, sourceHash=hash(source)
 const archive=execFileSync('python3',['-IB','-c',`import io,sys,zipfile
out=io.BytesIO()
with zipfile.ZipFile(out,'w') as z: z.writestr('page.tsx',sys.stdin.buffer.read())
sys.stdout.buffer.write(out.getvalue())`],{input:source})
 const digest=hash(archive)
 const p=plan(kind==='current'?26:15)
 const route=kind==='current'?organize(p,active,id):{...organizeLegacy(p),criteriaHash:hash('old criteria')}
 const file={...dossier(id,text,intake()),edition:ed}
 await seedJob({id,text},'done','quality',{...route,plan:p,file,author:{source}})
 await pool.query("INSERT INTO office_attempts(lease,job,stage,ended,result) VALUES($1,$2,'quality',now(),$3)",[attempt,id,{digest,checks:22}])
 const evidence={edition:ed,origin:'SIMULATED_AI',qualification:kind==='legacy'?undefined:release,
  binding:{job:id,attempt,criteria:route.criteriaHash,artifact:digest,source:sourceHash}}
 await publish(pool,id,kind,{archive,digest,sourceHash,images:[Buffer.alloc(0),Buffer.alloc(0)],qa:18,review:4},evidence)
 if(!['missing','legacy'].includes(kind))await pool.query(`INSERT INTO office_certificates
  (job,edition,release,suite,attempt,digest,evidence_hash,plan_hash,revoked,checks)
  SELECT d.id,$2,$3,$4,$5,d.digest,sha256(convert_to(d.evidence::text,'UTF8')),
   sha256(convert_to((j.context->'plan')::text,'UTF8')),$6,jsonb_build_object('passed',true,'fingerprint',$4::text)
  FROM office_deliveries d JOIN office_jobs j USING(id) WHERE d.id=$1`,[id,ed,release,suite,attempt,kind==='revoked'])
 return {kind,id,digest,archive}
}
const approved=await seed('approved'),revoked=await seed('revoked'),missing=await seed('missing')
const legacy=await seed('legacy'),live=await seed('current')
const mismatch=await seed('mismatch')
await pool.query("UPDATE office_certificates SET suite=repeat('0',64) WHERE job=$1",[mismatch.id])
const queued=ticket()
const oldFile={...dossier(queued.id,queued.text,intake()),edition:old[0]}
await seedJob(queued,'queued','manager',{file:oldFile})
const snapshot=async()=> (await pool.query(`SELECT d.*,to_jsonb(c) cert,to_jsonb(a) attempt,to_jsonb(j) job
 FROM office_deliveries d JOIN office_jobs j USING(id) JOIN office_attempts a ON a.job=d.id
 LEFT JOIN office_certificates c ON c.job=d.id ORDER BY d.id`)).rows
const before=await snapshot()
async function verify(c,params){
 const {rows}=await c.query('SELECT id,kind FROM office_validity($1,$2,$3,$4)',params)
 assert.deepEqual(Object.fromEntries(rows.map(r=>[r.id,r.kind])),{
  [approved.id]:params===old?'current':'stale',[live.id]:params===current?'current':'stale',
  [revoked.id]:'stale',[missing.id]:'stale',[legacy.id]:'legacy',[mismatch.id]:'stale'})
}
async function get(path,fixture,expected){
 let status,data
 await http({method:'GET',url:'/office/'+path+'/'+fixture.id+'/project.zip'},
  {writeHead(code){status=code},end(body){data=body}})
 assert.equal(status,expected,path+' '+fixture.kind)
 if(expected===200)assert.deepEqual(data,fixture.archive)
 else assert.deepEqual(JSON.parse(data),{})
}

await verify(pool,old)
const supersedeLead=c=>c.query('INSERT INTO roles SELECT id,2,profile,enabled FROM roles WHERE id=26 AND version=1')
// A newer role version invalidates the previously read roster. Fail after schema replay and undo both changes.
await assert.rejects(tx(async c=>{
 await initialize(c)
 await supersedeLead(c)
 assert.deepEqual((await activeProfile(c)).leadIds,[])
 await verify(c,current)
 throw Error('abort-transition')
}),/abort-transition/)
assert.deepEqual(await activeProfile(pool),active)
assert.deepEqual(await snapshot(),before)
// The profile is code-versioned. Read the same ledger as the new, previous and new release in turn.
for(const params of [current,old,current]){
 await initialize(pool)
 await verify(pool,params)
 assert.deepEqual(await snapshot(),before)
 assert.deepEqual(await registry(),original)
 assert.equal((await roster(pool)).length,51)
}
assert.deepEqual((await archives(pool,edition)).map(item=>item.id),[approved.id])
await get('archive',approved,200)
for(const fixture of [revoked,missing,legacy,live,mismatch])await get('archive',fixture,409)
for(const fixture of [approved,revoked,missing])await get('delivery',fixture,409)
for(const fixture of [legacy,live])await get('delivery',fixture,200)
assert.equal(await submit({...ticket(),options:{base:approved.id,digest:approved.digest}}),409)
assert.equal(await claim(),undefined)
assert.equal((await job(queued.id)).state,'held')
assert.deepEqual((await job(queued.id)).context.file,oldFile)
assert.equal(await submit(queued),409)
assert.equal(await one(pool,'SELECT 1 FROM office_attempts WHERE job=$1',[queued.id]),undefined)
await rejectNinth()
console.log('PASS Plan8 fresh and seeded history, rollback, 51 unchanged roles, original ZIP, revoked and missing certificates, old queue held')

const t=ticket()
assert.deepEqual(await Promise.all([submit(t),submit(t)]),[200,200])
assert.equal(await submit({...t,text:'Άλλη εντολή'}),409)
const control=(action,version)=>operate({action,version,id:t.id})
assert.equal(await control('pause',1),200)
assert.equal(await claim(),undefined)
assert.equal(await control('resume',1),409)
assert.equal(await control('resume',2),200)
const running=await take(t.id)
const req=await prompt(running)
let issued=0
await authorize(req,async()=>{issued++})
// A cached catalog loses validity even if the manager's own ID is unchanged.
await pool.query('UPDATE roles SET enabled=false WHERE id=29')
await assert.rejects(authorize(req,async()=>{issued++}),/stale/)
await pool.query('UPDATE roles SET enabled=true WHERE id=29')
assert.equal(issued,1)
assert.equal(await control('cancel',running.version),200)
await assert.rejects(authorize(req,()=>assert.fail('cancelled permit')),/stale/)
await finish(running,response(26))
assert.equal((await job(t.id)).state,'held')
assert.equal((await job(t.id)).context.plan,undefined)
assert.equal(await control('resume',(await job(t.id)).version),409)
assert.equal((await one(pool,'SELECT count(*)::int n FROM office_attempts WHERE job=$1',[t.id])).n,1)

const stale=ticket()
assert.equal(await submit(stale),200)
await pool.query("UPDATE office_jobs SET context=jsonb_set(context,'{profileVersion}','0') WHERE id=$1",[stale.id])
assert.equal(await claim(),undefined)
assert.equal((await job(stale.id)).state,'held')

const swapped=ticket()
assert.equal(await submit(swapped),200)
await finish(await take(swapped.id),response(26))
await pool.query("UPDATE office_jobs SET context=jsonb_set(context,'{route,1,id}','15') WHERE id=$1",[swapped.id])
await recover()
assert.equal(await claim(),undefined)
assert.equal((await job(swapped.id)).state,'held')
assert.equal(await one(pool,"SELECT 1 FROM office_attempts WHERE job=$1 AND stage='lead0'",[swapped.id]),undefined)

// A revision may lose its parent certificate after the last review, while QA is running.
const revision=ticket()
const options={base:live.id,digest:live.digest}
assert.equal(await submit({...revision,options}),200)
const revised={...plan(26),intent:'revise'}
const source='// maintenance', archive=Buffer.from('synthetic')
const x={...organize(revised,active,revision.id),plan:revised,base:live.id,
 author:{source},reviewed:hash(source),critique:{verdict:'pass'},reviewPolicy:edition,decision:{reason:'ok'}}
await pool.query("UPDATE office_jobs SET stage='quality', context=context||$2::jsonb WHERE id=$1",[revision.id,x])
const local=await take(revision.id)
await pool.query('UPDATE office_attempts SET revoked=true WHERE job=$1',[live.id])
await finish(local,{key:buildKey(local),archive,digest:hash(archive),images:[archive,archive],qa:18,review:4,sourceHash:hash(source)})
assert.equal((await job(local.id)).state,'held')
assert.equal(await one(pool,'SELECT 1 FROM office_deliveries WHERE id=$1',[local.id]),undefined)
// Restore the synthetic parent inside this disposable fixture for the rest of the migration checks.
await pool.query('UPDATE office_attempts SET revoked=false WHERE job=$1',[live.id])

const pending=ticket()
assert.equal(await submit(pending),200)
await finish(await take(pending.id),response(26))
const lead=await take(pending.id)
assert.equal(lead.stage,'lead0')
const {data}=await one(pool,"SELECT data FROM office_records WHERE job=$1 AND version=$2 AND kind='assigned'",[lead.id,lead.version])
assert.deepEqual([data.projectId,data.role,data.attempt,data.profileVersion,data.profileHash,data.criteria],
 [lead.id,26,lead.lease,active.version,active.hash,lead.context.criteriaHash])
const request=await prompt(lead)
let granted=0
const permit=()=>authorize(request,async()=>{granted++})
const altered={...request,goal:JSON.stringify({...JSON.parse(request.goal),role:'Archived lead 15'})}
await assert.rejects(authorize(altered,async()=>{granted++}),/stale/)
await permit()
assert.equal(granted,1)
await authorize(request,async()=>{
 // A newer identity cannot be committed between the authorization read and spawn.
 await assert.rejects(tx(async c=>{
  await c.query("SET LOCAL lock_timeout='300ms'")
  await supersedeLead(c)
 }),{code:'55P03'})
})
// Only the role version changes between these checks, leaving lease and job version intact.
await supersedeLead(pool)
await assert.rejects(permit())
assert.equal(granted,1)
await recover()
await recover()
assert.equal((await job(lead.id)).state,'held')
assert.match((await job(lead.id)).context.hold,/26/)
assert.equal((await one(pool,'SELECT active_ai FROM control')).active_ai,lead.lease)
assert.equal(await claim(),undefined)
assert.deepEqual(await snapshot(),before)
assert.deepEqual((await registry()).filter(r=>r.version===1),original)
for(const [path,fixture] of [['archive',approved],['delivery',live]]){
 await get(path,fixture,200)
 await pool.query('UPDATE office_attempts SET revoked=true WHERE job=$1',[fixture.id])
 await get(path,fixture,409)
}
assert.deepEqual(await archives(pool,edition),[])
assert.equal(await submit({...ticket(),options:{base:live.id,digest:live.digest}}),409)
console.log('PASS Plan8 duplicate, pause, cancellation, stale profile denied, pending lease held through recovery')
await pool.end()
