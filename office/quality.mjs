import {createConnection} from 'node:net'
import {setTimeout as delay} from 'node:timers/promises'
import {once} from 'node:events'
import {call, hash} from '../current/runtime/rpc.mjs'
import {one} from '../current/runtime/db.mjs'

async function testViews(input) {
 const socket=createConnection('/run/bc-office-qa.sock')
 try {
  socket.setTimeout(165000,()=>socket.destroy(Error('qa-timeout')))
  await once(socket,'connect')
  socket.setEncoding('utf8')
  socket.write(JSON.stringify(input)+'\n')
  let buffer=''
  for await (const chunk of socket) {
   buffer+=chunk
   if(buffer.length>12000000)throw Error('response-size')
   if(buffer.includes('\n'))return JSON.parse(buffer)
  }
  throw Error('qa-incomplete')
 } finally {socket.destroy()}
}

// systemd can close an accepted socket before dispatch when both QA workers are busy.
// Only repeat an unanswered, read-only inspection. Never retry a verdict or a model call.
export async function inspectViews(input,send=testViews,wait=delay){
 const waits=[500,1500,3500,6500]
 for(let i=0;;i++){
  try{return await send(input)}
  catch(e){
   if(i>=waits.length||(!['ECONNRESET','EPIPE'].includes(e.code)&&e.message!=='qa-incomplete'))throw e
   await wait(waits[i])
  }
 }
}
export async function inspectZip(archive, digest, sourceHash, checks) {
 if(hash(archive)!==digest)throw Error('zip-integrity')
 const request={artifact:archive.toString('base64'),hash:digest,sourceHash}
 const [qa,review]=await Promise.all([inspectViews({...request,checks}),call('review',{fixture:'office',...request})])
 if(review.ok!==true||review.passed!==true||review.hash!==digest||review.checks!==4)throw Error('review')
 if(qa.ok!==true||qa.hash!==digest)throw Error('qa')
 if(qa.passed===false)return {failure:qa.reason||'Αποτυχία λειτουργικού ελέγχου'}
 if(qa.passed!==true||qa.checks!==3*(3+checks.length+Number(checks.length>0)))throw Error('qa-count')
 const images=['desktop','mobile'].map((key,i)=>{
  const png=Buffer.from(qa[key],'base64')
  if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a' ||
     png.readUInt32BE(16)!==[1280,390][i]||png.readUInt32BE(20)!==[840,844][i])throw Error('image')
  return png
 })
 return {archive,digest,sourceHash,images,qa:qa.checks,review:review.checks,benefit:qa.benefit===3}
}

export async function build({author,plan}) {
 const {source}=author
 const result=await call('build',{source,fixture:'office'})
 if(result.ok!==true){
  if(result.error!=='CalledProcessError')throw Error('builder-unavailable')
  return {failure:'Αποτυχία build Next.js ή TypeScript. Έλεγξε τον τύπο κάθε πεδίου.'}
 }
 return inspectZip(Buffer.from(result.artifact,'base64'),result.hash,hash(source),plan.checks)
}

export async function publish(c,id,title,result,evidence) {
 const {archive,digest,sourceHash,images,qa,review}=result
 await c.query('INSERT INTO office_deliveries(id,title,digest,archive,desktop,mobile,evidence) VALUES($1,$2,$3,$4,$5,$6,$7)',
  [id,title,digest,archive,...images,{...evidence,sourceHash,qa,review}])
}

export async function importApproved(c) {
 const row=await one(c,`SELECT d.receipt id,o.data,o.digest,s.digest source_hash FROM deliveries d
  JOIN outputs o ON o.task=d.artifact JOIN tasks t ON t.project=d.project AND t.version=d.version AND t.generation=d.generation AND t.step='produce'
  JOIN outputs s ON s.task=t.id
  WHERE d.manifest->>'origin'='CODEX_PRO' AND d.manifest->>'hash'=o.digest
   AND o.digest='9aa946aee49f3e3cbaddf472903ce37aa398e1b5d9ff8f448d0cea5aa2b739d1'
   AND (SELECT count(DISTINCT reviewer) FROM reviews WHERE artifact=d.artifact AND passed AND digest=o.digest)>=2
   AND NOT EXISTS(SELECT 1 FROM office_deliveries WHERE id=d.receipt)`)
 if(!row)return false
 const result=await inspectZip(row.data,row.digest,row.source_hash,[])
 if(result.failure)throw Error(result.failure)
 await publish(c,row.id,'ΑΚΤΗ · Κράτηση δωματίου',result,{origin:'CODEX_PRO',legacy:true})
 return true
}
