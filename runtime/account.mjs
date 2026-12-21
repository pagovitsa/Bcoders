import {existsSync} from 'node:fs'
import {one,revision,tx,event,lab,pool} from './db.mjs'
import {sendPro} from './permit.mjs'
import {policy} from './policy.mjs'
import {status} from './pro/policy.mjs'
import {freshAI} from './queue.mjs'
export const installing=()=>existsSync('/etc/bcoders/installer')
export function retryIn(ai,now=Date.now()){
 const eligible=ai.windows?.filter(w=>w.remaining===0&&w.resetsAt*1000>now).map(w=>w.resetsAt*1000-now)||[]
 return eligible.length?Math.min(3600,Math.max(60,Math.ceil(Math.max(...eligible)/1000)+5)):300
}
export async function inspect(action='check',auto=false){
 policy()
 if(installing()||lab)throw Error('INSTALLER_ACTIVE')
 if(!['confirm','check','enable'].includes(action))throw Error('INVALID_REQUEST')
 const db=await pool.connect()
 try{
  if(!(await one(db,'SELECT pg_try_advisory_lock(27003) AS free')).free)throw Error('SLOT_BUSY')
  const s=await one(db,'SELECT * FROM control')
  if(s.active_ai||s.paused||auto&&(s.ai_paused||s.profile!=='local-pro'||s.next_check>new Date()))throw Error('SLOT_BUSY')
  const input=action==='confirm'?{action,ack:'MY_PRO_NO_RELOAD_NO_CREDITS_24H'}:{action:'check'}
  const ai=await sendPro(input).catch(()=>status(['QUOTA_UNKNOWN']))
  return await tx(async c=>{
   const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
   if(ctrl.active_ai||ctrl.paused||installing())throw Error('SLOT_BUSY')
   const activate=action==='enable'&&ai.allowed===true&&!ctrl.ai_paused
   const delay=ai.allowed?null:retryIn(ai)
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
