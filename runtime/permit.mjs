import {createConnection} from 'node:net'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {one,tx,lab,revision} from './db.mjs'
import {level} from './level.mjs'
import {policy} from './policy.mjs'

export async function permission(request,ack){
 if(lab||existsSync('/etc/bcoders/installer'))throw Error('INSTALLER_ACTIVE')
 await tx(async c=>{
  policy()
  const s=await one(c,'SELECT * FROM control FOR UPDATE')
  if(s.paused||existsSync('/etc/bcoders/installer'))throw Error('paused')
  if(request.action==='exec'){
   if(level()!=='L1'||s.enabled_revision!==revision||s.active_ai!==request.attempt||
      s.profile!=='local-pro'||s.ai_paused)throw Error('stale')
   if(!await one(c,
    "SELECT 1 FROM tasks t JOIN runs r USING(project,version,generation) WHERE t.lease=$1 AND t.project=$2 AND t.step='produce' AND t.state='running' AND r.status='running' AND NOT r.paused AND t.deadline>clock_timestamp()+interval '3 seconds'",
    [request.attempt,request.project]))throw Error('stale')
  }else if(s.active_ai)throw Error('busy')
  await ack()
 })
}
// The control row stays locked only from grant to synchronous spawn, not during the CLI operation.
export async function exchange(socket,input,authorize){
 socket.setEncoding('utf8')
 const stream=createInterface({input:socket,crlfDelay:Infinity})
 const rows=stream[Symbol.asyncIterator]()
 const read=async()=>{
  const {done,value}=await rows.next()
  if(done||value.length>500000)throw Error('incomplete')
  return JSON.parse(value)
 }
 socket.write(JSON.stringify(input)+'\n')
 const check=['--version','login','app-server']
 const expected=input.action==='exec'?[...check,'exec',...check]:check
 for(let n=0;n<=expected.length;n++){
  const row=await read()
  if(!row?.requestStart){
   const ran=input.action==='exec'&&n>=4
   if(ran&&row?.started!==true)throw Error('ambiguous')
   const failedCheck=ran&&row.after?.allowed===false&&Array.isArray(row.after.reasons)&&row.after.reasons.length>0
   if(row?.allowed===true&&n!==expected.length&&!failedCheck)throw Error('incomplete')
   return row
  }
  if(row.requestStart!==expected[n])throw Error('command')
  await authorize(input,async()=>{
   const limit=setTimeout(()=>socket.destroy(Error('timeout')),2000)
   try{
    socket.write(JSON.stringify({until:Number(process.hrtime.bigint()/1000000n)+750})+'\n')
    if((await read()).spawned!==true)throw Error('unconfirmed')
   }finally{clearTimeout(limit)}
  },row.requestStart)
 }
 throw Error('too many operations')
}
export const transportTimeout=510000
export async function sendPro(req){
 let sock
 try{
  // Only a failure before exchange can prove that no request was written.
  try{
   sock=createConnection('/run/bc-pro.sock')
   sock.setTimeout(req.action==='exec'?transportTimeout:45000,()=>sock.destroy(Error('timeout')))
   await once(sock,'connect')
  }catch(error){
   if(req.action!=='exec')throw error
   return {started:false,allowed:false,reasons:['NETWORK_HOLD'],failureCode:'NOT_CONNECTED',
     phase:'connect',reason:'Αποτυχία σύνδεσης με την υπηρεσία Pro. Η εκτέλεση δεν ξεκίνησε.'}
  }
  return await exchange(sock,req,permission)
 }finally{sock?.destroy()}
}
