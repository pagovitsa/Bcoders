import {one,lab} from '../current/runtime/db.mjs'
import {parameters} from './evidence.mjs'
import {hash} from '../current/runtime/rpc.mjs'
import {recall} from './recall.mjs'
import {category,profile,judgment,assess,experiments} from './development.mjs'
import {cards,edition,isBuild,isAuthor} from './procedures.mjs'

const live='office_memory($1,$2,$3,$4)'
const proofSettings=()=>parameters(edition)
const failures=`SELECT o.issue,count(DISTINCT o.attempt)::int occurrences,count(DISTINCT o.job)::int projects
 FROM ${live} o JOIN office_jobs j ON j.id=o.job
 WHERE o.version=$1 AND o.role=27 AND o.outcome='failure' AND j.context#>>'{plan,intent}'='create' AND j.context#>>'{file,base}' IS NULL
 GROUP BY o.issue`

// A version is a constrained specialization of author 27, never a new service account.
async function suggest(c,issue,fixture){
 const guide=profile(issue)
 if(!guide)return
 const score=fixture&&lab?assess(issue,fixture):judgment(issue)
 const {id,lead,reviewer,proof,boundary,fallback}=cards.get(guide.role)
 const card={base:id,lead,reviewer,proof,boundary,fallback,name:guide.name,digest:guide.digest,mode:'A',termDays:7}
 await c.query(`INSERT INTO office_development(version,issue,skill,role,status,reason,card)
  SELECT $1,$5,$6,27,$7,$8,$9 FROM (${failures}) s WHERE issue=$5 AND projects>=2
  ON CONFLICT DO NOTHING`,[...proofSettings(),issue,guide.skill,score.status,score.reason,card])
}
export async function maintain(c){
 await c.query(`UPDATE office_development SET status='expired',changed=clock_timestamp(),
   reason='Έληξε η τεκμηρίωση ή άλλαξε η έκδοση.'
   WHERE status IN ('shadow','trial') AND (expires<=clock_timestamp() OR version<>$1 OR
    NOT EXISTS (SELECT 1 FROM (${failures}) s WHERE s.issue=office_development.issue AND projects>=2))`,proofSettings())
}

// Called inside the claim transaction. Do not copy raw feedback or code from a different job.
export async function prepare(c,job){
 if(!job.context.route||job.stage!=='author'||job.context.plan.mode!=='A')return
 const params=proofSettings()
 const previous=await one(c,`SELECT issue FROM ${live}
   WHERE job=$5 AND role=27 AND outcome='failure'
   ORDER BY at DESC LIMIT 1`,[...params,job.id])
 const actions=job.context.plan.checks.map(step=>step.action)
 const issue=previous?.issue||(actions.some(a=>['reload','second-tab'].includes(a))?'persistence':
   actions.includes('keyboard')?'keyboard':'interaction')
 const {rows}=await c.query(`SELECT o.id,o.job,o.role,o.skill,o.issue,o.version,o.outcome,o.at,o.expires,o.proof
   FROM ${live} o WHERE o.job=$5
   ORDER BY o.at DESC LIMIT 251`,[...params,job.id])
 const hits=rows.length>250?[]:recall(rows.map(r=>({...r,at:r.at.toISOString(),expires:r.expires.toISOString()})),
   {job:job.id,role:27,issue,version:edition,now:Date.now(),limit:5})
 const guide=profile(issue)
 const selected=guide&&await one(c,`SELECT skill FROM office_development d
   WHERE version=$1 AND role=27 AND issue=$5 AND skill=$6 AND status='trial' AND expires>clock_timestamp()
   AND EXISTS(SELECT 1 FROM (${failures}) s WHERE s.issue=d.issue AND s.projects>=2)`,
  [...params,issue,guide.skill])
 await c.query(`INSERT INTO office_recall(attempt,version,issue,proofs,direct,skill)
   VALUES($1,$2,$3,$4,$5,$6)`,[job.lease,edition,issue,hits.map(h=>h.proof),hits.filter(h=>h.distance===0).length,selected?.skill])
}

export async function guidance(c,job){
 if(job.stage!=='author'||!job.lease)return
 const r=await one(c,`SELECT r.issue,r.direct,cardinality(r.proofs)-r.direct AS related,r.skill
  FROM office_recall r JOIN office_attempts a ON a.lease=r.attempt
  JOIN office_jobs j ON j.id=a.job
  WHERE r.attempt=$5 AND r.version=$1 AND a.job=$6 AND $4 AND NOT j.cancelled AND NOT j.context ? 'withdrawn'
    AND j.context#>>'{file,edition}'=$1 AND a.stage='author' AND a.ended IS NULL
    AND NOT EXISTS (SELECT 1 FROM unnest(r.proofs) h(proof) WHERE NOT EXISTS(
      SELECT 1 FROM ${live} o WHERE o.job=a.job AND o.version=r.version AND o.proof=h.proof))
    AND (r.skill IS NULL OR EXISTS (SELECT 1 FROM office_development d
      WHERE d.version=r.version AND d.skill=r.skill AND d.issue=r.issue AND d.role=27
        AND d.status='trial' AND d.expires>clock_timestamp()
        AND EXISTS(SELECT 1 FROM (${failures}) s WHERE s.issue=d.issue AND s.projects>=2)))`,[...proofSettings(),job.lease,job.id])
 if(!r)return
 const guide=profile(r.issue)
 const active=guide&&r.skill===guide.skill
 if(!active&&!r.direct)return
 return {issue:r.issue,direct:r.direct,related:r.related,...(active?{specialty:guide.name,instruction:guide.instruction}:{})}
}

async function observe(c,job,role,skill,issue,outcome,witness=false,authorAttempt=null){
 const proof=hash(JSON.stringify([job.id,job.lease,job.stage,job.context.criteriaHash,edition,role,skill,issue,outcome]))
 await c.query(`INSERT INTO office_observations(job,attempt,stage,role,version,skill,issue,outcome,witness,proof,author_attempt)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING`,
 [job.id,job.lease,job.stage,role,edition,skill,issue,outcome,witness,proof,authorAttempt])
}

export async function remember(c,job,x,receipt,fixture){
 if(!x.file||!x.route||x.file.edition!==edition||receipt.discarded||receipt.deferred||x.withdrawn)return
 const {stage}=job
 const step=x.route.find(r=>r.key===stage)
 if(!step||!cards.has(step.id))return
 if(!isBuild(stage)){
  if(!receipt.thread)return
  const assignment=stage==='author'&&job.hasGuidance&&receipt.accepted?
   await one(c,'UPDATE office_recall SET applied=true WHERE attempt=$1 RETURNING skill',[job.lease]):null
  const skill=assignment?.skill||receipt.skill||'baseline'
  if(isAuthor(stage)){
   if(receipt.accepted){
    x.writers??={}
    x.writers[stage]={skill,attempt:job.lease}
   }
   return
  }
  await observe(c,job,step.id,skill,'none',receipt.validResponse||receipt.accepted?'success':'failure')
  return
 }
 const failure=receipt.failure||(!receipt.eligible&&receipt.reason)
 if(!failure&&!receipt.checks&&!receipt.eligible)return
 // Only measured builds carry code outcomes. A restored or already measured source is not a second first pass.
 if(stage==='quality'&&(x.plan.mode==='Z'||job.context.polish?.phase==='reverted'))return
 const writer=job.context.writers?.[stage==='quality'?'author':'candidate'+stage.at(-1)]
 const skill=writer?.skill||'baseline'
 const prior=await one(c,`SELECT issue FROM ${live} WHERE job=$5
  AND stage=$6 AND role=27 AND outcome='failure' ORDER BY at DESC LIMIT 1`,[...proofSettings(),job.id,stage])
 const issue=failure?category(failure,x.plan.checks):prior?.issue||'none'
 const outcome=failure?'failure':prior?'repair':'success'
 // A QA rejection is evidence about the code. It is not a failure of the QA worker.
 await observe(c,job,27,skill,issue,outcome,false,writer?.attempt)
 await observe(c,job,step.id,skill,issue,'success',true)
 if(failure){
  await c.query(`UPDATE office_development SET status='reverted',changed=clock_timestamp(),
    reason='Αστοχία στην περιορισμένη εφαρμογή. Επανήλθε η προηγούμενη οδηγία.'
    WHERE version=$1 AND role=27 AND skill=$2 AND status='trial'`,[edition,skill])
  await suggest(c,issue,fixture)
 }
}

export async function evolution(c){
 const params=proofSettings()
 const {rows}=await c.query(`
  WITH recent AS (
    SELECT o.role,o.skill,o.outcome,coalesce(w.result,a.result)->'usage' AS usage,
      row_number() OVER(PARTITION BY o.job,o.role,o.stage ORDER BY o.at,o.id) AS seq,
      extract(epoch FROM a.ended-a.started)+coalesce(extract(epoch FROM w.ended-w.started),0) AS seconds,
      w.lease IS NULL AND o.stage IN ('quality','trial0','trial1') AS local
    FROM ${live} o JOIN office_attempts a ON a.lease=o.attempt
    LEFT JOIN office_attempts w ON w.lease=o.author_attempt AND w.job=o.job
    WHERE o.version=$1 AND o.expires>now() AND o.outcome<>'revoked' AND NOT o.witness
      AND a.ended IS NOT NULL
  )
  SELECT role,skill,count(*)::int samples,count(*) FILTER(WHERE seq=1 AND outcome='success')::int AS first,
   count(*) FILTER(WHERE outcome='failure')::int failures,count(*) FILTER(WHERE outcome='repair')::int repairs,
   round(sum(seconds))::int seconds,
   sum(coalesce((usage->>'input_tokens')::bigint,0)+coalesce((usage->>'output_tokens')::bigint,0))::float8 tokens,
   count(*) FILTER(WHERE NOT local AND (usage->>'input_tokens' IS NULL OR usage->>'output_tokens' IS NULL))::int missing
  FROM recent GROUP BY role,skill ORDER BY role,skill`,params)
 const roles=rows.map(({role,skill,first,...rest})=>({...rest,role:cards.get(role).role,firstPass:first,
  version:edition.slice(0,7)+' · '+skill}))
 const candidates=(await c.query(`SELECT d.*,coalesce(s.occurrences,0) occurrences,coalesce(s.projects,0) projects
  FROM office_development d LEFT JOIN (${failures}) s USING(issue)
  WHERE d.version=$1 AND d.created>=now()-interval '30 days' ORDER BY d.changed DESC`,params)).rows.map(d=>({
   name:d.card.name,role:cards.get(d.role).role,reviewer:cards.get(d.card.reviewer).role,version:d.skill.slice(6,14),
   status:d.status,reason:d.reason,occurrences:d.occurrences,projects:d.projects
  }))
 const graph=await one(c,`SELECT count(*)::int queries,coalesce(sum(r.direct),0)::int direct,
   coalesce(sum(cardinality(r.proofs)-r.direct),0)::int related FROM office_recall r
   JOIN office_attempts a ON a.lease=r.attempt JOIN office_jobs j ON j.id=a.job
   WHERE r.version=$1 AND r.at>now()-interval '30 days' AND NOT j.cancelled AND NOT j.context ? 'withdrawn'
    AND (cardinality(r.proofs)=0 OR r.applied AND NOT EXISTS (
      SELECT 1 FROM unnest(r.proofs) h(proof) WHERE NOT EXISTS (
       SELECT 1 FROM ${live} o WHERE o.job=a.job AND o.proof=h.proof)))`,params)
 const sum=k=>roles.reduce((n,r)=>n+r[k],0)
 const count=status=>candidates.filter(d=>d.status===status).length
 return {days:30,total:sum('samples'),failures:sum('failures'),repairs:sum('repairs'),
  open:count('shadow'),active:count('trial'),rollbacks:count('reverted'),roles,candidates,graph,studies:experiments()}
}
