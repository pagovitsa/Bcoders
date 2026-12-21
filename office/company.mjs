import {randomInt} from 'node:crypto'
import {pool,one,roles} from '../current/runtime/db.mjs'
import {hash} from '../current/runtime/rpc.mjs'

// Consulting assignments carry a text-only capability. They do not enable tools in the core queue.
const advisors=roles.filter(r=>[3,4,6,8,10,11,12,14].includes(r.id)||(r.id>=15&&r.id<=35&&r.id!==27))
const leads=advisors.filter(r=>r.id===r.lead).map(r=>r.id)
const profile=id=>roles.find(r=>r.id===id)
export const directory={catalog:advisors.map(r=>[r.id,r.role,r.lead]),leadIds:leads}
export const stageName=(ctx,key)=>ctx.route?.find(r=>r.key===key)?.label
export const nextStage=(ctx,stage)=>ctx.route[ctx.route.findIndex(r=>r.key===stage)+1]?.key
export const checkDigest=checks=>hash(JSON.stringify(checks.map(({id,action,value})=>[id,action,value])))
const limit=(v,n)=>[...v].slice(0,n).join('')
const summary=r=>r&&[r.approach,r.evidence,r.risk].map(v=>limit(v,420)).join(' · ')
const row=(key,id,level,group,label,task='',deps=[],kind='Pro')=>({key,id,level,group,label,task,deps,kind,role:profile(id).role})
const gm=row('manager',1,1,'Διοίκηση','Σχεδιασμός και στελέχωση')
export function organize(p) {
 const teams=p.teams
 if(p.risk!=='internal')throw Error('Εκτός ορίων εσωτερικού πρωτοτύπου.')
 if(!p.reason.trim()||!teams.length||teams.length>3)throw Error('Χρειάζεται τεκμηριωμένο σχέδιο στελέχωσης.')
 if(p.mode==='Z'&&(teams.length!==2||teams[0].workers.length!==teams[1].workers.length))
  throw Error('Η σύγκριση Ζ απαιτεί δύο ομάδες ίσου μεγέθους.')
 const team=teams.flatMap(t=>[t.lead,...t.workers.map(w=>w.role)])
 if(team.length>6||new Set(team).size!==team.length||team.some(id=>!advisors.some(r=>r.id===id))||
   teams.some(t=>!leads.includes(t.lead)||!t.question.trim()||t.workers.length>3||t.workers.some(w=>!w.task.trim())))
   throw Error('Η στελέχωση δεν πληροί τα όρια διαχωρισμού ρόλων.')
 const route=[gm]
 const project=p.coordination==='project-lead'
 if(project)route.push(row('project',2,2,'Συντονισμός','Συντονισμός έργου','Χαρτογράφησε εξαρτήσεις και κοινή διεπαφή.'))
 const roots=[]
 for(const [i,t] of teams.entries()){
  const group=profile(t.lead).office
  const dep=project?['project']:[]
  const workers=t.workers.map((w,k)=>row('w'+i+'_'+k,w.role,4,group,profile(w.role).role,w.task,dep))
  const key='lead'+i
  route.push(...workers,row(key,t.lead,3,group,'Πρόταση · '+group,t.question,[...dep,...workers.map(w=>w.key)]))
  roots.push(key)
 }
 // Blind the synthesis to identities and vary position once, preserving the mapping for audit.
 if(roots.length>1&&randomInt(2))roots.reverse()
 route.push(row('synthesis',1,1,'Διοίκηση','Τεκμηριωμένη απόφαση','',roots))
 route.push(row('author',27,4,'Εφαρμογή Next.js','Υλοποίηση Next.js','',['synthesis']))
 if(p.mode==='Z')route.push(row('critique',36,4,'Κριτική','Χωριστή κριτική κώδικα','Έλεγξε λειτουργικά αντεπιχειρήματα στον κώδικα. Μη δηλώσεις έλεγχο browser.'))
 route.push(row('quality',38,4,'Ανεξάρτητος έλεγχος','Build · QA · ακεραιότητα','',['author'],'local'))
 return {team,route,criteriaHash:checkDigest(p.checks),orgVersion:1}
}
export function assignment(x,stage){
 const step=x.route.find(r=>r.key===stage)
 const r=profile(step.id)
 const brief=limit(x.plan.brief,1000)
 const inputs=step.deps.map(k=>summary(x[k]))
 const prompt={brief,checks:x.plan.checks}
 if(stage==='synthesis')return {...prompt,mode:x.plan.mode,inputs}
 const info={...prompt,role:r.role,mission:r.output,accept:r.accept,boundary:r.boundary,task:step.task,inputs}
 if(stage==='critique')info.sourceExcerpt=limit(x.author.source,3500)
 return info
}
let cached
export async function roster(c){
 if(cached)return cached
 const list=(await c.query('SELECT id,version,profile,enabled FROM roles WHERE version=1 ORDER BY id')).rows
 if(list.length!==roles.length||list.some(({profile:p,id})=>p.id!==id||p.role!==profile(id)?.role||p.lead!==profile(id)?.lead))throw Error('role-catalog-mismatch')
 return cached=list.map(({id,profile:p,version,enabled})=>({id,version,name:p.role,office:p.office,lead:p.lead,
  mission:p.output,accept:p.accept,available:enabled||advisors.some(r=>r.id===id),certified:p.certified===true,
  skills:p.skills||[],scope:enabled?'core':advisors.some(r=>r.id===id)?'consultation':'catalog'}))
}

export async function board(c=pool){
 const catalog=await roster(c)
 const {paused,ai_paused,ai}=await one(c,'SELECT paused,ai_paused,ai FROM control')
 const queue=(await one(c,"SELECT count(*)::int n FROM office_jobs WHERE state='queued'")).n
 const office={catalog,queue,paused:paused||ai_paused,project:null}
 const j=await one(c,`SELECT j.id,j.state,j.stage,j.context-'author' AS x,d.evidence FROM office_jobs j
  LEFT JOIN office_deliveries d ON d.id=j.id
  WHERE NOT j.context ? 'withdrawn' AND (j.context ? 'route' OR j.state IN ('running','queued','held'))
  ORDER BY (j.state='running') DESC,(j.state='queued') DESC,j.created DESC LIMIT 1`)
 if(!j)return office
 const rows=(await c.query(`SELECT stage,started,ended, result ? 'thread' AND result->>'thread' IS NOT NULL AS ran,
  result->>'failure' failure FROM office_attempts WHERE job=$1 ORDER BY started`,[j.id])).rows
 const x=j.x,p=x.plan||{}
 const steps=(x.route||[gm]).map(s=>{
  const history=rows.filter(a=>a.stage===s.key), a=history.at(-1)
  const active=s.key===j.stage&&j.state!=='done'
  const state=active?j.state:a?.ended&&!a.failure?'done':'pending'
  let message=s.task
  if(s.key==='manager')message=p.reason||'Ο GM εξετάζει την εντολή.'
  else if(s.key==='synthesis')message=x.decision?.reason||'Σύνθεση με κοινά κριτήρια'
  else if(s.key==='author')message=x.feedback||'Next.js · TypeScript'
  else if(s.key==='quality')message=j.evidence?'Έγκριση του ίδιου ZIP από QA και έλεγχο ακεραιότητας.':x.feedback||'Έλεγχος σε κινητό και υπολογιστή και δεύτερος έλεγχος του αρχείου.'
  else if(x[s.key])message=summary(x[s.key])
  return {key:s.key,label:s.label,role:s.role,group:s.group,level:s.level,kind:s.kind,state,summary:message,
   started:a?.started||null,ended:a?.ended||null,attempts:history.length}
 })
 office.project={id:j.id,title:p.title||'Νέα εντολή',brief:p.brief||'',state:j.state,stage:stageName(x,j.stage)||gm.label,
  mode:p.mode||'A',reason:p.reason||'',steps,calls:rows.filter(r=>r.ran).length,
  qa:j.evidence?.qa??null,review:j.evidence?.review??null,
  decision:x.decision?[x.decision.reason,x.decision.alternative,x.decision.rollback].filter(Boolean).join(' '):'',
  hold:x.hold||(j.state==='held'?x.feedback||'Απαιτείται έλεγχος πριν από νέα ανάθεση.':office.paused?'Παύση από τον ιδιοκτήτη':!ai.allowed?ai.reason||'Αναμονή ελέγχου Pro':'')}
 return office
}
