import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const report = {
  T11:{pass:false,observed:'Δεν ολοκληρώθηκε η δοκιμή προτεραιότητας'},
  T14:{pass:false,observed:'Δεν ολοκληρώθηκε η δοκιμή υποψήφιου ρόλου'}
}
let phase = 'lab'
let shutdown
try {
  // Refuse to construct a default pool, even transiently, without an explicit disposable lab.
  assert.equal(process.argv.length,3)
  assert.match(process.argv[2],/^--lab=lab_[a-z0-9]{6,20}$/)
  const {lab,pool,one,tx,startQueue,close,file} = await import('../db.mjs')
  shutdown = close
  const {command,claim,finish} = await import('../queue.mjs')
  const {learn,roleMetrics} = await import('../learn.mjs')
  const {hash} = await import('../rpc.mjs')
  const get = (sql,args)=>one(pool,sql,args)
  assert.equal((await get('SELECT current_database() AS name')).name,lab)
  assert.ok(!await get('SELECT 1 FROM runs UNION ALL SELECT 1 FROM cycles UNION ALL SELECT 1 FROM knowledge'))
  await startQueue()
  const issue = async (action,extra={})=>command({action,project:'all',requestId:randomUUID(),
    version:(await get('SELECT version FROM control')).version,...extra})
  const cycle = ()=>get("SELECT * FROM cycles WHERE kind='learn.role'")
  const protectedState = async ()=>({
    policy:file('policy.toml'),
    roles:(await pool.query('SELECT * FROM roles ORDER BY id,version')).rows,
    controls:await get('SELECT profile,ai,ai_paused,paused FROM control'),
    failures:(await pool.query("SELECT * FROM knowledge WHERE domain='failure' ORDER BY id")).rows
  })

  phase = 'checkpoint'
  await pool.query(`INSERT INTO knowledge(domain,source,version,claim,evidence,objection,rollback,revisit)
    VALUES('failure','local fixture','1','preserve','{}','synthetic','recheck',now()-interval '1 day')`)
  const original = await protectedState()
  await tx(async c=>{
    await c.query('SELECT 1 FROM control FOR UPDATE')
    assert.equal(await learn(),'busy')
  })
  assert.equal(await learn(),'checkpoint')
  const saved = await cycle()
  assert.equal(saved.completed,null)
  assert.equal(saved.info.first.rows.length,6)
  assert.equal((await get("SELECT info FROM cycles WHERE kind='learn.day'")).info.expired,1)
  assert.equal((await get("SELECT info FROM cycles WHERE kind='learn.week'")).info.metrics.length,0)

  phase = 'pause'
  await issue('pause')
  assert.equal(await learn(),'paused')
  await issue('resume')
  phase = 'priority'
  const project = await issue('submit',{fixture:'hotel',priority:9})
  assert.equal(await learn(),'busy')
  const urgent = await claim('produce')
  assert.equal(urgent.project,project)
  assert.equal(urgent.real,false)
  for(let i=0;i<60;i++) assert.equal(await learn(),'busy')
  assert.deepEqual(await cycle(),saved)
  assert.ok(!await get("SELECT 1 FROM knowledge WHERE domain='experiment'"))
  // Keep the worker synthetic. Queue claim, completion and the attempt ledger are real.
  await finish(urgent,{ok:false})
  const [metric] = await roleMetrics(pool)
  assert.equal(metric.role_id,urgent.role_id)
  assert.equal(metric.role_version,urgent.role_version)
  assert.equal(metric.sample,1)
  assert.equal(metric.failed,1)
  assert.equal(metric.first_pass,0)
  assert.equal(metric.independent_score,null)
  assert.ok(metric.seconds>=0 && metric.slot_seconds===metric.seconds)

  phase = 'role-metrics'
  await issue('submit',{fixture:'hotel-full'})
  const bytes = Buffer.alloc(128,1)
  const artifact = {ok:true,hash:hash(bytes),artifact:bytes.toString('base64')}
  await finish(await claim('produce'),{ok:true,source:'function Studio(){}'})
  await finish(await claim('build'),artifact)
  await finish(await claim('quality'),{ok:true,hash:artifact.hash,passed:true,checks:17})
  await finish(await claim('verify'),{ok:true,hash:artifact.hash,passed:false,checks:1})
  const history = await roleMetrics(pool)
  const qa = history.find(m=>m.role_id===38)
  assert.equal(qa.verification_escapes,1)
  assert.equal(qa.independent_score,0)
  const build = history.find(m=>m.role_id===26)
  assert.equal(build.sample,1)
  assert.equal(build.first_pass,0)
  const spent = await get("SELECT seconds FROM attempts a JOIN tasks t ON t.id=a.task WHERE t.step='build'")
  assert.ok(Math.abs(spent.seconds-build.seconds)<0.00001)

  phase = 'resume'
  const results = await Promise.all([learn(),learn(),learn()])
  assert.equal(results.filter(r=>r==='complete').length,1)
  const done = await cycle()
  assert.ok(done.completed)
  assert.deepEqual(done.info.first,saved.info.first)
  for(let i=0;i<5;i++) assert.equal(await learn(),'idle')
  assert.deepEqual(await cycle(),done)
  assert.equal((await get("SELECT count(*)::int AS n FROM knowledge WHERE domain='experiment'")).n,1)
  report.T11 = {pass:true,observed:'6 περιπτώσεις αποθηκεύτηκαν. Παύση, επείγουσα ανάθεση και 60 κλήσεις υπό φόρτο. Μία ολοκλήρωση σε 3 παράλληλες κλήσεις, έπειτα 5 ανενεργές.'}

  phase = 'reject'
  const outcome = await get('SELECT * FROM knowledge WHERE id=$1',[done.info.knowledge])
  assert.equal(outcome.domain,'experiment')
  assert.equal(outcome.evidence.slot,done.slot)
  assert.equal(outcome.evidence.verdict,'reject')
  assert.equal(outcome.evidence.baseline,12)
  assert.equal(outcome.evidence.candidate,10)
  assert.equal(outcome.evidence.first.staff.fixture,'hotel')
  assert.equal(outcome.evidence.transfer.staff.fixture,'hotel-full')
  for(const sample of [outcome.evidence.first,outcome.evidence.transfer]){
    assert.deepEqual(sample.staff.reviewers,[38,49])
    assert.equal(sample.staff.ai,0)
    assert.deepEqual(sample.rows.filter(r=>r.expected!==r.candidate).map(r=>r.name),['history'])
  }
  assert.deepEqual(await protectedState(),original)
  report.T14 = {pass:true,observed:'Αυτόματη απόρριψη συμπύκνωσης ψήφων με 10/12 έναντι 12/12 σε δύο συνθετικά έργα. Αμετάβλητες πολιτικές, ρόλοι και αρχικό ιστορικό αστοχίας.'}
} catch {
  for(const test of Object.values(report)) if(!test.pass) test.observed+=' ('+phase+')'
} finally {
  if(shutdown) await shutdown()
}
console.log(JSON.stringify(report))
if(!report.T11.pass||!report.T14.pass) process.exitCode=1
