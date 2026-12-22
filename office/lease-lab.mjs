import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {Duplex} from 'node:stream'
import {pool,one,lab,startQueue,close} from '../current/runtime/db.mjs'
import {command,claim as coreClaim,finish as coreFinish} from '../current/runtime/queue.mjs'
import {inspect} from '../current/runtime/account.mjs'
import {initLab} from './lab-db.mjs'
import {initialize,claim,enqueue,authorize,execute,finish,prompt,recover} from './manager.mjs'
import {reconcile} from './reconcile.mjs'
import {operate,overview} from './operations.mjs'

assert.match(lab||'',/^lab_[a-z0-9]{6,20}$/)
assert.equal((await one(pool,"SELECT to_regclass('public.control') missing")).missing,null)
await initLab()
await startQueue()
await initialize(pool)
const operator={operator:true,idle:true}
const ctrl=()=>one(pool,'SELECT * FROM control')
const change=async action=>command({project:'all',action,requestId:randomUUID(),version:(await ctrl()).version})
const attempts=new Map()
const check=['--version','login','app-server']
const ok={allowed:true,reasons:[],auth:'chatgpt',plan:'pro',checkedAt:new Date().toISOString()}
async function start(project=false){
 const id=randomUUID()
 await enqueue({id,text:'Συνθετικό δείγμα'},project?'project':'message')
 assert.equal((await pool.query('UPDATE control SET ai=$1,measured_at=now(),next_check=NULL WHERE active_ai IS NULL',[ok])).rowCount,1)
 const job=await claim()
 assert.equal(job.id,id)
 return job
}
let sends=0
function simulate(mode){
 return ()=>{
  let step=-1,id
  const sequence=[...check,'exec',...check]
  const socket=new Duplex({
   read(){},
   write(data,_,done){
    const reply=body=>this.push(JSON.stringify(body)+'\n')
    if(step===-1){
     sends++
     id=JSON.parse(data).project
     if(mode==='reject'){reply({allowed:false,started:false,reasons:['AUTH_REQUIRED']});return done()}
    }else{
     if(sequence[step]==='exec'){
      attempts.set(id,(attempts.get(id)||0)+1)
      if(mode==='no-ack'){this.push(null);return done()}
     }
     reply({spawned:true})
    }
    if(++step<sequence.length)reply({requestStart:sequence[step]})
    else if(mode==='lost')this.push(null)
    else reply({allowed:true,started:true,phase:'completed',source:mode==='invalid'?'{}':JSON.stringify({intent:'reply',reply:'OK'}),after:ok,thread:randomUUID()})
    done()
   }
  })
  socket.setTimeout=()=>{}
  queueMicrotask(()=>mode==='refused'?socket.destroy(Error('refused')):socket.emit('connect'))
  return socket
 }
}
const state=id=>one(pool,'SELECT * FROM office_jobs WHERE id=$1',[id])
for(const mode of ['refused','reject']){
 const j=await start()
 await finish(j,await execute(j,simulate(mode)))
 assert.equal((await ctrl()).active_ai,null)
 assert.equal((await state(j.id)).state,'held')
 assert.equal(sends,mode==='refused'?0:1)
 assert.equal(attempts.size,0)
 assert.equal(await claim(),undefined)
}
const list=()=>reconcile('list',null,operator)
const apply=(d,op=operator)=>reconcile('apply',d,op)
for(const mode of ['no-ack','lost','invalid','crash']){
 const j=await start()
 const result=await execute(j,simulate(mode))
 assert.equal(attempts.get('office-'+j.id),1)
 if(mode==='crash'){
  assert(result?.started)
  await recover()
 }else{
  assert.equal(result,null)
  await change('pause')
  await finish(j,result)
  await recover()
  await change('resume')
 }
 await recover()
 await assert.rejects(inspect('check'),/INSTALLER_ACTIVE/)
 await assert.rejects(finish(j,result),/ownership/)
 assert.equal((await ctrl()).active_ai,j.lease)
 assert.equal((await overview()).slot,'reconcile')
 const [row]=await list()
 assert.equal(row.lease,j.lease)
 const d={...row,action:'archive',reason:'simulated orphan ruled out'}
 await assert.rejects(apply(d,{}),/operator only/)
 await assert.rejects(apply(d,{operator:true}),/blocked/)
 await assert.rejects(apply({...d,lease:randomUUID()}),/ownership/)
 await assert.rejects(apply({...d,version:d.version+1}),/stale/)
 assert.equal((await reconcile('preview',d,operator)).retry,false)
 assert.equal((await ctrl()).active_ai,j.lease)
 const account=await pool.connect()
 try{
  await account.query('SELECT pg_advisory_lock(27003)')
  await assert.rejects(apply(d),/slot busy/)
  assert.equal((await ctrl()).active_ai,j.lease)
  assert.deepEqual(await list(),[row])
 }finally{
  await account.query('SELECT pg_advisory_unlock(27003)')
  account.release(true)
 }
 // Hold the common lock until both independent clients have reached it.
 const barrier=await pool.connect()
 await barrier.query('BEGIN')
 await barrier.query('SELECT * FROM control FOR UPDATE')
 const choices=[d,{...d,action:'discard'}]
 const race=Promise.allSettled(choices.map(v=>apply(v)))
 try{
  for(let n=0;;n++){
   const {waiting}=await one(barrier,`SELECT count(*)::int waiting FROM pg_stat_activity
     WHERE datname=current_database() AND wait_event_type='Lock' AND query='SELECT * FROM control FOR UPDATE'`)
   if(waiting===2)break
   assert(n<1000,'expected two waiting transactions')
   await barrier.query('SELECT pg_stat_clear_snapshot()')
  }
 }finally{await barrier.query('ROLLBACK');barrier.release()}
 const settled=await race
 assert.deepEqual(settled.map(x=>x.status).sort(),['fulfilled','rejected'])
 const winner=choices[settled.findIndex(x=>x.status==='fulfilled')]
 assert.equal((await ctrl()).active_ai,null)
 assert.equal((await ctrl()).ai.allowed,false)
 assert.equal((await state(j.id)).state,'held')
 assert.equal((await list()).length,0)
 assert.equal((await state(j.id)).context.withdrawn,true)
 const audit=await one(pool,`SELECT a.decision,a.result,r.data FROM office_attempts a JOIN office_records r
  ON a.job=r.job AND r.kind='resolved' WHERE a.lease=$1`,[j.lease])
 assert.equal(audit.decision.action,winner.action)
 assert.equal(audit.data.lease,j.lease)
 assert(audit.result.reconcile)
 await pool.query("UPDATE control SET profile='local-pro',measured_at=now(),ai=$1",[ok])
 const project=await command({requestId:randomUUID(),action:'submit',fixture:'hotel',project:'all',version:(await ctrl()).version})
 const core=await coreClaim('produce')
 assert.equal(core.project,project)
 assert.equal(core.real,true)
 assert.equal(await apply(winner),'already resolved')
 await assert.rejects(apply({...winner,version:row.version+1}),/stale/)
 assert.equal((await ctrl()).active_ai,core.lease)
 await coreFinish(core,{allowed:false,started:false,reasons:['AUTH_REQUIRED']})
 assert.equal((await ctrl()).active_ai,null)
 await pool.query("UPDATE control SET profile='local-test'")
 const b=await start()
 await finish(b,await execute(b,simulate('success')))
 assert.equal((await state(b.id)).state,'done')
 assert.equal(attempts.get('office-'+b.id),1)
 assert.equal(attempts.get('office-'+j.id),1)
}
const pending=await start()
const unrelated=randomUUID()
assert.equal(await enqueue({id:unrelated,text:'Χωριστό έργο'},'project'),200)
assert.equal(await operate({id:unrelated,action:'pause',version:1}),200)
const response=await execute(pending,simulate('success'))
assert.equal(response.started,true)
await change('pro-pause')
await change('pro-resume')
await assert.rejects(authorize(await prompt(pending),()=>assert.fail()),/stale/)
await finish(pending,response)
assert.equal((await overview()).reviews,1)
const [review]=await list()
assert.equal(review.status,'REVIEW')
assert.equal(await apply({...review,action:'discard',reason:'reviewed stale answer'}),'resolved')
assert.equal((await overview()).reviews,0)
assert.equal((await state(pending.id)).state,'held')
assert.equal((await state(pending.id)).context.withdrawn,true)
assert.equal((await state(unrelated)).paused,true)
const cancel=await start(true)
assert.equal(await operate({id:cancel.id,action:'cancel',version:cancel.version}),200)
await assert.rejects(authorize(await prompt(cancel),()=>assert.fail()),/stale/)
await finish(cancel,null)
await change('pause')
await recover()
assert.equal((await ctrl()).active_ai,cancel.lease)
assert.equal((await list()).length,1)
console.log('PASS isolated HQ transport and lease recovery', {sends,exec:[...attempts.values()].reduce((a,b)=>a+b,0)})
await close()
