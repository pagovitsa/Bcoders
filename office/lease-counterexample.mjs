// Copy this file alone into the old office tree for the --before comparison.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {randomUUID} from 'node:crypto'
import {Duplex} from 'node:stream'
import {one,pool,file,lab} from '../current/runtime/db.mjs'
import {command} from '../current/runtime/queue.mjs'
import {hash} from '../current/runtime/rpc.mjs'

assert(existsSync('/run/p1-lab')&&!existsSync('/run/bc-pro.sock'))
assert.match(lab||'',/^lab_hq[0-9]{10}$/)
assert.equal(pool.options.host,'/run/bc-db')
assert.equal(pool.options.port,55427)
assert((await one(pool,`SELECT current_database()=$1 AND current_user='bc-core'
 AND inet_server_addr() IS NULL
 AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='public'::regnamespace) AS ok`,[lab])).ok)
const before=process.argv.includes('--before')
let connections=0,writes=0
function refused(){
 connections++
 const socket=new Duplex({read(){},write(data,_,done){writes++;done()}})
 socket.setTimeout=()=>{}
 queueMicrotask(()=>socket.destroy(Error('refused')))
 return socket
}
if(before){
 // Expose the private entry point and substitute only its socket constructor.
 const manager=new URL('./manager.mjs',import.meta.url)
 const original=readFileSync(manager,'utf8')
 const socket="createConnection('/run/bc-pro.sock')"
 assert.equal(original.split(socket).length,2)
 globalThis.refused=refused
 registerHooks({load(url,context,next){
  if(url!==manager.href)return next(url,context)
  return {format:'module',shortCircuit:true,source:original.replace(socket,'globalThis.refused()')+'\nexport {execute}\n'}
 }})
 await pool.query(file('db/001.sql'))
 await pool.query(file('db/002.sql'))
}else await (await import('./lab-db.mjs')).initLab()
const {initialize,enqueue,claim,buildKey,finish,execute}=await import('./manager.mjs')
const {edition,fingerprint}=await import('./procedures.mjs')
await initialize(pool)
const id=randomUUID()
await enqueue({id,text:'Συνθετικό δείγμα'},'project')
const plan={mode:'A',brief:'local',title:'local',risk:'internal',coordination:'gm',teams:[],
 checks:[{id:'plus',action:'click',value:''},{id:'count',action:'text',value:'1'}]}
const source='synthetic local response'
const context={plan,criteriaHash:fingerprint(plan),reviewed:hash(source),reviewPolicy:edition,author:{source},
 critique:{verdict:'pass'},decision:{reason:'simulated'},team:[]}
if(!before){
 const {activeProfile,organize}=await import('./company.mjs')
 Object.assign(plan,{intent:'create',reason:'Counter',teams:[{lead:26,question:'Counter',workers:[]}]})
 Object.assign(context,organize(plan,await activeProfile(pool),id))
}
await pool.query("UPDATE office_jobs SET stage='quality',context=context||$2::jsonb WHERE id=$1",[id,context])
const job=await claim()
assert.equal(job.id,id)
const archive=Buffer.from('synthetic archive')
const result={key:buildKey(job),archive,digest:hash(archive),images:[archive,archive],qa:18,review:4,sourceHash:hash(source)}
for(const action of ['pause','resume']){
 const {version}=await one(pool,'SELECT version FROM control')
 await command({action,project:'all',version,requestId:randomUUID()})
}
await finish(job,result)
const {count}=await one(pool,'SELECT count(*)::int count FROM office_certificates WHERE job=$1',[id])
assert.equal(count,Number(before))
const message=randomUUID(),lease=randomUUID()
await enqueue({id:message,text:'Συνθετική συνομιλία'})
const j=await one(pool,`UPDATE office_jobs SET state='running',lease=$2,deadline=now()+interval '60 seconds'
 WHERE id=$1 RETURNING *`,[message,lease])
j.body='Συνθετική συνομιλία'
j.seq=999
await pool.query('UPDATE control SET active_ai=$1',[lease])
await pool.query('INSERT INTO office_attempts(lease,job,stage) VALUES($1,$2,$3)',[lease,message,j.stage])
if(!before)await pool.query('UPDATE office_attempts SET job_version=$2 WHERE lease=$1',[lease,j.version])
await finish(j,await execute(j,refused).catch(()=>null))
const {active_ai}=await one(pool,'SELECT active_ai FROM control')
assert.equal(connections,1)
assert.equal(writes,0)
assert.equal(active_ai,before?lease:null)
console.log({before,connections,writes,blocked:!!active_ai,staleCertificates:count})
await pool.end()
