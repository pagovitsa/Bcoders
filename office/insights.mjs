const labels=new Map([
 ['focus','Εστίαση'],['hierarchy','Οπτική ιεραρχία'],['recovery','Ανάκτηση'],
 ['polish','Τελική βελτίωση'],['panel','Ομάδα κριτών'],['review','Ανασκόπηση']
])
const counter=n=>Number.isSafeInteger(n)&&n>=0

// One row per project. Repeated attempts contribute their own usage, never another delivery.
export function summarize(rows,cards){
 const roles=new Map(),modes=new Map()
 const totals=()=>({projects:0,delivered:0,innovation:0,opportunities:0})
 const report={days:30,...totals(),repairs:0,input:0,output:0,missing:0}
 for(const job of rows){
  const {mode,route,source}=job
  const planned=route?.length&&['A','Z'].includes(mode)
  if(planned&&!modes.has(mode))modes.set(mode,{mode,...totals()})
  const opportunity=planned&&mode==='Z'&&job.delivered
  const benefit=opportunity&&source&&source===job.winner&&job.trials?.some(t=>
   t.source===source&&t.eligible===true&&t.benefit===1)
  for(const counts of planned?[report,modes.get(mode)]:[report]){
   counts.projects++
   if(job.delivered)counts.delivered++
   if(opportunity)counts.opportunities++
   if(benefit)counts.innovation++
  }
  if(counter(job.repairs))report.repairs+=job.repairs
  for(const a of job.attempts||[]){
   const step=route?.find(r=>r.key===a.stage)
   const card=cards.get(step?.id??(a.stage==='manager'?1:null))
   const role=card?.role||'Άγνωστος ρόλος'
   const skill=labels.get(a.skill)||card?.method||'Χωρίς καταγεγραμμένη μέθοδο'
   const key=role+'\0'+skill
   if(!roles.has(key))roles.set(key,{role,skill,attempts:0,accepted:0,input:0,output:0})
   const entry=roles.get(key)
   entry.attempts++
   if(step?.kind==='local'){
    if(a.stage==='quality'?counter(a.checks)&&a.checks>0:a.eligible===true)entry.accepted++
    continue
   }
   if(a.accepted===true)entry.accepted++
   if(!counter(a.input)||!counter(a.output))report.missing++
   for(const field of ['input','output']){
    if(!counter(a[field]))continue
    entry[field]+=a[field]
    report[field]+=a[field]
   }
  }
 }
 return {...report,roles:[...roles.values()].sort((a,b)=>a.role.localeCompare(b.role,'el')||a.skill.localeCompare(b.skill,'el')),
  modes:[...modes.values()].sort((a,b)=>a.mode.localeCompare(b.mode))}
}

export async function insights(pool,excluded){
 const {cards,edition}=await import('./procedures.mjs')
 if(!excluded){
  const {assurance}=await import('./evidence.mjs')
  excluded=(await assurance(pool,edition)).excluded
 }
 const {rows}=await pool.query(`
  SELECT j.context#>>'{plan,mode}' AS mode,j.context->'repairs' AS repairs,
   (SELECT jsonb_agg(jsonb_build_object('key',s->'key','id',s->'id','kind',s->'kind'))
    FROM jsonb_array_elements(j.context->'route') AS s) AS route,
   d.id IS NOT NULL AND d.id<>ALL($2::uuid[]) AS delivered,d.evidence->>'sourceHash' AS source,d.evidence#>>'{selection,winner}' AS winner,
   (SELECT jsonb_agg(jsonb_build_object('source',t->'source','eligible',t->'eligible','benefit',t->'benefit'))
    FROM jsonb_array_elements(d.evidence->'trials') AS t) AS trials,
   jsonb_agg(jsonb_build_object('stage',a.stage,'skill',a.result->'skill','accepted',a.result->'accepted',
    'eligible',a.result->'eligible','checks',a.result->'checks',
    'input',a.result#>'{usage,input_tokens}','output',a.result#>'{usage,output_tokens}'))
    FILTER(WHERE a.lease IS NOT NULL) AS attempts
  FROM office_jobs j JOIN office_project_requests r USING(id)
  LEFT JOIN office_deliveries d ON d.id=j.id
  LEFT JOIN office_attempts a ON a.job=j.id AND a.ended IS NOT NULL
  WHERE j.created BETWEEN now()-interval '720 hours' AND now()
   AND NOT j.cancelled AND NOT j.context ? 'withdrawn' AND j.context#>>'{file,edition}'=$1
   AND (d.id IS NULL OR (d.evidence->>'edition'=$1 AND NOT d.evidence ? 'legacy'))
  GROUP BY j.id,d.id`,[edition,excluded])
 return summarize(rows,cards)
}
