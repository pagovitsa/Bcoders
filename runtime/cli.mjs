import {randomUUID} from 'node:crypto'
import {pool,one,revision,lab,close,startQueue,migrate} from './db.mjs'
import {state} from './state.mjs'
import {command} from './queue.mjs'
import {inspect,installing} from './account.mjs'
import {level,report,arm,plan} from './pilot.mjs'
import {policy} from './policy.mjs'
const args=process.argv.slice(2)
const key=args.join(' ')
async function run(){
 if(lab){
   if(args[0]!=='init-lab'||args.length!==2)throw Error('LAB_ONLY')
   await migrate()
   return {lab,revision}
 }
 if(key==='login-ready'){
   const s=await one(pool,'select * from control')
   if(installing()||s.paused||s.active_ai)throw Error('SLOT_BUSY')
   return {ready:true}
 }
 if(key==='status')return state()
 if(key==='doctor'){
   policy()
   const {profile,paused,ai,healthy,metrics}=await state()
   return {revision,level:level(),profile,paused,healthy,metrics,installer:installing(),ai,
    approvedAPI:0,endpoint:'http://127.0.0.1:39270/'}
 }
 if(key==='pilot plan --duration 72h')return plan()
 if(['pilot report','pilot status'].includes(key))return report()
 if(key==='history')return (await pool.query('SELECT domain,claim,source,evidence,recorded,revisit FROM knowledge ORDER BY id DESC LIMIT 20')).rows
 if(key==='pro check'||key==='pro confirm --no-auto-reload --no-credits'||key==='pro enable'){
   if(args[1]==='enable'&&level()!=='L1')throw Error('L1_REQUIRED')
   const result=await inspect(args[1])
   if(!result.ai.allowed||args[1]==='enable'&&!result.activate)process.exitCode=2
   return result
 }
 await startQueue()
 if(key==='pilot start')return arm()
 const scoped=['pause','resume'].includes(args[0])&&args.length===3&&args[1]==='--project'&&/^p-[a-f0-9-]{36}$/.test(args[2])
 const action=scoped?args[0]:({'pause --all':'pause','resume --all':'resume','pro pause':'pro-pause','pro resume':'pro-resume'})[key]
 const submit=args[0]==='submit'&&args.length===3&&args[1]==='--fixture'&&['hotel','hotel-full'].includes(args[2])
 if(!(action||submit))throw Error('INVALID_REQUEST')
 for(let n=0;n<4;n++){
   const {version}=await one(pool,'select version from control')
   try{
    const id=await command({requestId:randomUUID(),version,action:submit?'submit':action,project:scoped?args[2]:'all',fixture:args[2]})
    return {action:action||'submit',project:id,version:version+1}
   }catch(e){if(e.message!=='stale'||!action)throw e}
 }
 throw Error('stale')
}
try{console.log(JSON.stringify(await run(),null,2))}
catch(e){
 console.error(/^[A-Z_]{3,30}$/.test(e.message)?e.message:'Εντολή μη διαθέσιμη. Ελέγξτε την κατάσταση και τις παύσεις.')
 process.exitCode=1
}finally{await close()}
