import {call,hash} from './rpc.mjs'
import {one,tx,event,revision} from './db.mjs'
import {allowed} from './policy.mjs'

const common=['localisation','selection','price']
const complete=[...common,'persistence','cancellation','competition']
export function select(fixture,id,offers){
 if(!['hotel','hotel-full'].includes(fixture)||offers.length!==2||offers[0].uid===offers[1].uid)throw Error('proposal identity')
 const need=fixture==='hotel'?common:complete
 const candidates=offers.map((offer,i)=>{
   const contract=i===0?common:complete
   const roles=i===0?[27,38,49]:[27,29,31,38,49]
   if(!offer.ok||offer.id!==id||!Number.isInteger(offer.uid)||offer.uid<=0||
      offer.candidate!==['A','Z'][i]||JSON.stringify(offer.coverage)!==JSON.stringify(contract)||
      JSON.stringify(offer.specialists)!==JSON.stringify(roles)||
      typeof offer.alternative!=='string'||typeof offer.gap!=='string')throw Error('proposal scope')
   return {...offer,missing:need.filter(k=>!contract.includes(k)),extra:contract.filter(k=>!need.includes(k))}
 })
 const eligible=candidates.filter(o=>!o.missing.length).sort((a,b)=>a.extra.length-b.extra.length)
 if(!eligible.length)throw Error('no proposal')
 const selected=eligible[0]
 return {revision,id,need,winner:selected.candidate,offers:candidates,scope:'local rules',
   rationale:'Πλήρης κάλυψη '+need.length+'/'+need.length+' με '+selected.extra.length+' πρόσθετες απαιτήσεις. '+selected.alternative+'.',
   evidence:'R20 · Α 98,00 και Ζ 96,67. Ανεπαρκές δείγμα για μόνιμη επιλογή.'}
}
export async function convene(t){
 const brief=JSON.stringify({goal:t.j.goal,fixture:t.j.fixture,criteria:t.j.criteria})
 const id=hash(brief)
 if(t.j.plan.decision?.id===id)return
 const offers=await Promise.all(['product','resilience'].map(role=>call(role,{brief,id},8000)))
 const decision=select(t.j.fixture,id,offers)
 await tx(async c=>{
  const ctrl=await one(c,'SELECT * FROM control FOR UPDATE')
  const cur=await one(c,`SELECT r.*, b.profile,b.criteria,b.fixture,b.goal FROM tasks t JOIN runs r USING(project,version,generation)
    JOIN briefs b USING(project,version) WHERE t.id=$1 AND t.lease=$2 AND t.deadline>clock_timestamp()
    AND t.state='running' AND r.step='produce' FOR UPDATE OF r`,[t.id,t.lease])
  if(!cur||!allowed(ctrl,cur)||cur.status!=='running')throw Error('stale')
  const selected=offers.find(o=>o.candidate===decision.winner)
  const plan={...cur.plan,decision,specialists:selected.specialists,
    structure:decision.winner==='A'?'Α':'Ζ',rationale:decision.rationale,
    alternatives:offers.map(o=>o.candidate+' · '+o.alternative+' · '+o.gap)}
  await c.query('UPDATE runs SET plan=$2 WHERE project=$1',[cur.project,plan])
  await event(c,cur.project,'GM',decision.rationale,decision)
 })
}
