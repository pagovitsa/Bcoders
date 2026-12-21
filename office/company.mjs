import {cards,handbook,platforms,fingerprint,edition} from './procedures.mjs'
import {design} from './panel.mjs'
import {randomInt} from 'node:crypto'
import {pool,one,roles} from '../current/runtime/db.mjs'

// Consulting assignments carry a text-only capability. They do not enable tools in the core queue.
const advisors=roles.filter(r=>[4,6,8,11,12,14].includes(r.id)||(r.id>=15&&r.id<=35&&r.id!==27))
const leads=advisors.filter(r=>r.id===r.lead).map(r=>r.id)
const profile=id=>cards.get(id)
export const directory={catalog:advisors.map(r=>[r.id,r.role,r.lead]),leadIds:leads}
export const stageName=(ctx,key)=>ctx.route?.find(r=>r.key===key)?.label
export const nextStage=(ctx,stage)=>ctx.route[ctx.route.findIndex(r=>r.key===stage)+1]?.key
const limit=(v,n)=>[...v].slice(0,n).join('')
const summary=r=>r&&[r.approach,r.evidence,r.risk].map(v=>limit(v,420)).join(' · ')
const row=(key,id,level,group,label,task='',deps=[],kind='Pro')=>({key,id,level,group,label,task,deps,kind,role:profile(id).role})
const technical=(key,id,title,deps,kind='Pro')=>row(key,id,4,profile(id).office,title,'',deps,kind)
const gm=row('manager',1,1,'Διοίκηση','Σχεδιασμός και στελέχωση')
export function organize(p) {
 const teams=p.teams
 if(p.mode==='Z'&&p.checks.filter(c=>c.action==='benefit').length!==1)throw Error('Η Ζ απαιτεί μία πρόσθετη λειτουργία για σύγκριση.')
 if(p.mode==='A'&&p.checks.some(c=>c.action==='benefit'))throw Error('Η Α χρησιμοποιεί υποχρεωτικούς ελέγχους.')
 if(!['A','Z'].includes(p.mode)||!['gm','project-lead'].includes(p.coordination))throw Error('Άγνωστη διαδικασία.')
 if(p.risk!=='internal')throw Error('Εκτός ορίων εσωτερικού πρωτοτύπου.')
 if(!p.reason.trim()||!teams.length||teams.length>3)throw Error('Χρειάζεται τεκμηριωμένο σχέδιο στελέχωσης.')
 if(p.mode==='Z'&&(teams.length!==2||teams[0].workers.length!==teams[1].workers.length))
  throw Error('Η σύγκριση Ζ απαιτεί δύο ομάδες ίσου μεγέθους.')
 const team=teams.flatMap(t=>[t.lead,...t.workers.map(w=>w.role)])
 if(teams.some(t=>t.workers.some(w=>profile(w.role)?.lead!==t.lead)))throw Error('Ο ειδικός δεν ανήκει στο επιλεγμένο γραφείο.')
 if(team.length>6||new Set(team).size!==team.length||team.some(id=>!advisors.some(r=>r.id===id))||
   teams.some(t=>!leads.includes(t.lead)||!t.question.trim()||t.workers.length>3||t.workers.some(w=>!w.task.trim())))
   throw Error('Η στελέχωση δεν πληροί τα όρια διαχωρισμού ρόλων.')
 const route=[gm]
 const project=p.coordination==='project-lead'
 if(project)route.push(row('project',2,2,'Συντονισμός','Συντονισμός έργου','Χαρτογράφησε εξαρτήσεις και κοινή διεπαφή.'))
 const roots=[]
 const skills=['focus','hierarchy','recovery']
 if(/διακοπ|ανάκτηση|απώλεια|επανεκκίν/iu.test(p.brief))skills.reverse()
 if(p.mode==='Z'&&randomInt(2))skills.splice(0,2,skills[1],skills[0])
 for(const [i,t] of teams.entries()){
  const group=profile(t.lead).office
  const dep=project?['project']:[]
  const workers=t.workers.map((w,k)=>row('w'+i+'_'+k,w.role,4,group,profile(w.role).role,w.task,dep))
  const key='lead'+i
  route.push(...workers,row(key,t.lead,3,group,'Πρόταση · '+group,t.question,[...dep,...workers.map(w=>w.key)]))
  for(const step of [...workers,route.at(-1)])step.skill=skills[i]
  roots.push(key)
 }
 // Blind the synthesis to identities and vary position once, preserving the mapping for audit.
 if(roots.length>1&&randomInt(2))roots.reverse()
 if(p.mode==='Z'){
  for(const [i,root] of roots.entries()){
   route.push(technical('candidate'+i,27,'Πρωτότυπο '+(i+1),[root]))
   route.at(-1).skill=route.find(step=>step.key===root).skill
   route.push(technical('trial'+i,38,'Δοκιμή '+(i+1),['candidate'+i],'local'))
  }
 }
 route.push(row('synthesis',1,1,'Διοίκηση','Τεκμηριωμένη απόφαση','',roots))
 if(p.mode==='A')route.push({...technical('author',27,'Υλοποίηση Next.js',['synthesis']),skill:skills[0]})
 route.push(technical('critique',36,'Ανασκόπηση πλήρους κώδικα',[p.mode==='A'?'author':'synthesis']))
 route.push(technical('quality',38,'Build · QA · ακεραιότητα',['critique'],'local'))
 return {team,route,criteriaHash:fingerprint(p),orgVersion:3}
}
export function addPanel(x){
 const at=x.route.findIndex(r=>r.key==='synthesis')
 if(at<0||x.route.some(r=>r.key==='panel0'))throw Error('panel-route')
 x.route.splice(at,0,...[0,1].map(i=>({...technical('panel'+i,36,'Ανώνυμη κρίση '+(i+1),['trial0','trial1']),skill:'panel'})))
}
export function assignment(x,stage){
 const step=x.route.find(r=>r.key===stage)
 const r=profile(step.id)
 const brief=limit(x.plan.brief,1000)
 const inputs=stage==='critique'?[]:step.deps.map(k=>summary(x[k]))
 const prompt={brief,checks:x.plan.checks,target:x.file.target,version:handbook.version}
 if(stage==='synthesis')return {...prompt,mode:x.plan.mode,inputs,evidence:x.selection?[x.trial0,x.trial1]:undefined,selection:x.selection}
 const info={...prompt,direction:design(step.skill),role:r.role,method:r.method,proof:r.proof,mission:r.output,accept:r.accept,boundary:r.boundary,task:step.task,inputs}
 return info
}
let cached
export async function roster(c){
 if(cached)return cached
 const list=(await c.query('SELECT id,version,profile,enabled FROM roles WHERE version=1 ORDER BY id')).rows
 if(list.length!==roles.length||list.some(({profile:p,id})=>p.id!==id||p.role!==profile(id)?.role||p.lead!==profile(id)?.lead||p.reviewer!==profile(id)?.reviewer||p.office!==profile(id)?.office))throw Error('role-catalog-mismatch')
 return cached=list.map(({id,profile:p,version,enabled})=>({id,version,name:p.role,office:p.office,lead:p.lead,
  activation:profile(id).activation,input:profile(id).input,boundary:profile(id).boundary,
  method:profile(id).method,candidate:profile(id).candidate,proof:profile(id).proof,tools:profile(id).tools,
  reviewer:profile(id).reviewer,fallback:profile(id).fallback,limitSec:p.limitSec,
  mission:p.output,accept:p.accept,available:enabled||advisors.some(r=>r.id===id),certified:p.certified===true,
  skills:p.skills||[],scope:enabled?'core':advisors.some(r=>r.id===id)?'consultation':'catalog'}))
}

export async function board(c=pool){
 const catalog=await roster(c)
 const {paused,ai_paused,ai}=await one(c,'SELECT paused,ai_paused,ai FROM control')
 const queue=(await one(c,"SELECT count(*)::int n FROM office_jobs WHERE state='queued' AND NOT cancelled AND NOT paused AND NOT context ? 'withdrawn'")).n
 const office={catalog,queue,paused,aiPaused:ai_paused,handbook,platforms,edition,project:null}
 const j=await one(c,`SELECT j.id,CASE WHEN j.paused THEN 'paused' ELSE j.state END AS state,j.stage,j.context-'author'-'candidate0'-'candidate1' AS x,d.evidence FROM office_jobs j
  LEFT JOIN office_deliveries d ON d.id=j.id
  WHERE NOT j.cancelled AND NOT j.context ? 'withdrawn' AND (j.context ? 'route' OR j.state IN ('running','queued','held'))
  ORDER BY j.paused,(j.state='running') DESC,(j.state='queued') DESC,j.priority DESC,j.created DESC LIMIT 1`)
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
  else if(s.key==='critique'&&x.critique)message=x.critique.finding
  else if(s.skill==='panel')message=x[s.key]?.reason||'Ανώνυμη αξιολόγηση'
  else if(x[s.key]?.approach)message=summary(x[s.key])
  else if(x[s.key]?.attempt)message=x[s.key].eligible?'Επιλέξιμη έκδοση · QA '+x[s.key].qa:x[s.key].reason
  return {key:s.key,label:s.label,role:s.role,group:s.group,level:s.level,kind:s.kind,state,summary:message,
   started:a?.started||null,ended:a?.ended||null,attempts:history.length}
 })
 office.project={id:j.id,title:p.title||'Νέα εντολή',brief:p.brief||'',state:j.state,stage:stageName(x,j.stage)||gm.label,
  mode:p.mode||'A',reason:p.reason||'',selection:x.selection||null,targets:x.file?.target,steps,calls:rows.filter(r=>r.ran).length,
  qa:j.evidence?.qa??null,review:j.evidence?.review??null,
  decision:x.decision?[x.decision.reason,x.decision.alternative,x.decision.rollback].filter(Boolean).join(' '):'',
  hold:x.hold||(j.state==='held'?x.feedback||'Απαιτείται έλεγχος πριν από νέα ανάθεση.':office.paused||j.state==='paused'?'Παύση από τον ιδιοκτήτη':!ai.allowed?ai.reason||'Αναμονή ελέγχου Pro':'')}
 return office
}
