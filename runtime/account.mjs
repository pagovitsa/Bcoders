import {existsSync} from 'node:fs'
import {one,revision,tx,event,lab,pool} from './db.mjs'
import {sendPro} from './permit.mjs'
import {policy} from './policy.mjs'
import {status} from './pro/policy.mjs'
import {freshAI} from './queue.mjs'
export const installing=()=>existsSync('/etc/bcoders/installer')
export const retrySeconds=300
export function connection(ctrl,now=Date.now()){
 if(ctrl.paused||ctrl.ai_paused)return 'paused'
 const age=now-ctrl.measured_at
 if(ctrl.profile!=='local-pro'||ctrl.enabled_revision!==revision||!ctrl.measured_at||!(age>=0&&age<60000))return 'unknown'
 const {allowed,auth,plan,reasons}=ctrl.ai
 if(allowed===true&&auth==='chatgpt'&&plan==='pro'&&reasons?.length===0)return 'confirmed'
 const denial=['AUTH_REQUIRED','ACCOUNT_CHANGED','QUOTA_HOLD','APPROVAL_HOLD']
 return allowed===false&&Array.isArray(reasons)&&reasons.length&&reasons.every(r=>denial.includes(r))?'denied':'unknown'
}
export async function inspect(action='check',auto=false){
 policy()
 if(installing()||lab)throw Error('INSTALLER_ACTIVE')
 if(!['check','enable'].includes(action))throw Error('INVALID_REQUEST')
 const db=await pool.connect()
 try{
  if(!(await one(db,'SELECT pg_try_advisory_lock(27003) AS free')).free)throw Error('SLOT_BUSY')
  const s=await one(db,'SELECT * FROM control')
  if(s.active_ai||s.paused||auto&&(s.ai_paused||s.profile!=='local-pro'||s.next_check>new Date()))throw Error('SLOT_BUSY')
  const ai=await sendPro({action:'check'}).catch(()=>status(['NETWORK_HOLD']))
  return await tx(async c=>{
   const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
   if(ctrl.active_ai||ctrl.paused||installing())throw Error('SLOT_BUSY')
   const activate=action==='enable'&&ai.allowed===true&&!ctrl.ai_paused
   const delay=ai.allowed?null:retrySeconds
   await c.query(`UPDATE control SET ai=$1,measured_at=now(),next_check=now()+$2*interval '1 second',
    enabled_revision=CASE WHEN $3 THEN $4 ELSE enabled_revision END,profile=CASE WHEN $3 THEN 'local-pro' ELSE profile END,version=version+1`,[ai,delay,activate,revision])
   if(!auto||ai.reason!==ctrl.ai.reason)await event(c,null,'gate',ai.reason,{action,activate,reasons:ai.reasons})
   return {ai,activate}
  })
 }finally{db.release(true)}
}
export async function refresh(){
 if(lab||installing())return
 const ctrl=await one(pool,'SELECT * FROM control')
 if(ctrl.enabled_revision!==revision||ctrl.profile!=='local-pro'||ctrl.active_ai||ctrl.paused||ctrl.ai_paused||
   ctrl.next_check>new Date()||freshAI(ctrl))return
 const waiting=await one(pool,"SELECT 1 FROM runs r JOIN briefs b USING(project,version) WHERE b.profile='local-pro' AND NOT paused AND status IN ('queued','held') AND step='produce' AND fixture<>'brief' LIMIT 1")
 if(!waiting&&ctrl.measured_at&&Date.now()-ctrl.measured_at<1800000)return
 await inspect('check',true)
}
