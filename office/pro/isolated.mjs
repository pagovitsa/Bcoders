// Dedicated guest only. Never installed by office/install.sh.
import {hostname} from 'node:os'
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {examination} from './assessment.mjs'
import {serve} from './gate.mjs'
import {contractFor} from './office.mjs'
import {requireSafe} from './policy.mjs'

const file='/etc/bcoders/patch-permit.json'
const pin='/opt/bcoders/current/runtime/revision'

function permit(){
  requireSafe(hostname()==='bcoders-patch','ENV_HOLD')
  for(const path of ['/etc/bcoders',file]){
    const stat=lstatSync(path)
    requireSafe(realpathSync(path)===path && stat.uid===0 && !(stat.mode&0o022) &&
      (path===file?stat.isFile() && stat.size<=1024:stat.isDirectory()),'CONFIG_HOLD')
  }
  const proof=JSON.parse(readFileSync(file,'utf8'))
  const hash=createHash('sha256')
  for(const name of ['isolated.mjs','gate.mjs','office.mjs','role.mjs','assessment.mjs','exam.mjs','exam-roster.json','protocol.mjs','policy.mjs','runner.mjs','turn.mjs','egress.mjs','config.toml']){
    const data=readFileSync(new URL(name,import.meta.url))
    hash.update(name+'|'+data.length+'|').update(data)
  }
  requireSafe(proof.bundle===hash.digest('hex'),'CONFIG_HOLD')
  return proof
}

export function verify(request,proof,revision,now){
  const digest=createHash('sha256').update(JSON.stringify(request)).digest('hex')
  requireSafe(['workSample','projectReview','projectPatch','roleEvidence','roleExam'].includes(request.office) && request.action==='exec' &&
    /^[a-f0-9]{40}$/.test(revision) && proof?.revision===revision &&
    proof.digest===digest && Number.isSafeInteger(proof.from) && Number.isSafeInteger(proof.until) &&
    proof.from<=now && now<proof.until && proof.until-proof.from<=600000,'CONFIG_HOLD')
  if(request.office==='workSample'){
    const goal=JSON.parse(request.goal)
    requireSafe(proof.scope==='work-sample' && proof.project===request.project &&
      proof.examiner===(goal.mode==='author'?goal.role:goal.reviewer),'CONFIG_HOLD')
  }else requireSafe(proof.scope!=='work-sample','CONFIG_HOLD')
  if(request.office==='projectReview'){
    const goal=JSON.parse(request.goal)
    requireSafe(proof.scope==='pair-review' && proof.project===request.project &&
      proof.examiner===goal.reviewer && proof.sourceHash===goal.sourceHash &&
      proof.commit===goal.commit,'CONFIG_HOLD')
  }else requireSafe(proof.scope!=='pair-review','CONFIG_HOLD')
  if(request.office==='roleExam'){
    const goal=JSON.parse(request.goal)
    requireSafe(proof.scope==='blind-exam'&&proof.project===request.project&&
      request.project==='office-4704d92e-db74-46cc-8a11-e712aea13205'&&
      proof.examiner===(goal.mode==='author'?goal.role:goal.reviewer),'CONFIG_HOLD')
  }
  if(request.office==='roleEvidence'){
    const goal=JSON.parse(request.goal)
    const actor=goal.mode==='author'?goal.role:goal.reviewer
    if([15,16,30,33,39,40,43,46].includes(actor)||proof.scope!==undefined){
      requireSafe(examination(request,proof,actor,revision,now),'CONFIG_HOLD')
    }else{
      requireSafe([2,5,26,27,29,31,36,38,45,48,49].includes(actor),'CONFIG_HOLD')
    }
  }
  return digest
}

export function reserve(dir,attempt,digest){
  writeFileSync(dir+'/claimed-'+attempt.toLowerCase(),digest,{flag:'wx',mode:0o600,flush:true})
}

export function isolated(request){
  // Keep the historical contracts verifiable, without opening a new campaign.
  requireSafe(request?.office!=='roleExam' && request?.office!=='workSample','APPROVAL_HOLD')
  const contract=contractFor(request,{projectReview:true,patch:true,roleEvidence:true})
  const check=()=>verify(request,permit(),readFileSync(pin,'utf8').trim(),Date.now())
  const digest=check()
  return {...contract,claim(){
    requireSafe(check()===digest,'CONFIG_HOLD')
    // Never release on ambiguous outcome. A retry requires reconciliation and a new attempt.
    reserve('/var/lib/bc-pro',request.attempt,digest)
    requireSafe(check()===digest,'CONFIG_HOLD')
  }}
}

if(import.meta.main) await serve(isolated)
