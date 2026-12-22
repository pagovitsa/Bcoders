import {cards,handbook,platforms,fingerprint,edition} from './procedures.mjs'
import {design,needsPanel} from './panel.mjs'
import {randomInt} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {pool,one,roles,lab} from '../current/runtime/db.mjs'
import {activeProfile,activeBinding,assertAction} from '../current/runtime/active.mjs'
export {activeProfile,activeBinding}

// Consulting assignments carry a text-only capability. They do not enable tools in the core queue.
const advisors=roles.filter(r=>[4,6,8,11,12,14].includes(r.id)||(r.id>=15&&r.id<=35&&r.id!==27))
const leads=advisors.filter(r=>r.id===r.lead).map(r=>r.id)
const profile=id=>cards.get(id)
export const legacyDirectory={catalog:advisors.map(r=>[r.id,r.role,r.lead]),leadIds:leads}
export const stageName=(ctx,key)=>ctx.route?.find(r=>r.key===key)?.label
export const nextStage=(ctx,stage)=>ctx.route[ctx.route.findIndex(r=>r.key===stage)+1]?.key
const limit=(v,n)=>[...v].slice(0,n).join('')
const summary=r=>r&&[r.approach,r.evidence,r.risk].map(v=>limit(v,420)).join(' · ')
const row=(key,id,level,group,label,task='',deps=[],kind='Pro')=>({key,id,level,group,label,task,deps,kind,role:profile(id).role})
const technical=(key,id,title,deps,kind='Pro')=>row(key,id,4,profile(id).office,title,'',deps,kind)
const gm=row('manager',1,1,'Διοίκηση','Σχεδιασμός και στελέχωση')
function compose(p,{catalog,leadIds},order,direct=false) {
 const teams=p.teams
 if(p.mode==='Z'&&p.checks.filter(c=>c.action==='benefit').length!==1)throw Error('Η Ζ απαιτεί μία πρόσθετη λειτουργία για σύγκριση.')
 if(p.mode==='A'&&p.checks.some(c=>c.action==='benefit'))throw Error('Η Α χρησιμοποιεί υποχρεωτικούς ελέγχους.')
 if(!['A','Z'].includes(p.mode)||!['gm','project-lead'].includes(p.coordination))throw Error('Άγνωστη διαδικασία.')
 if(p.risk!=='internal')throw Error('Εκτός ορίων εσωτερικού πρωτοτύπου.')
 if(!p.reason.trim()||(!teams.length&&!direct)||teams.length>3)throw Error('Χρειάζεται τεκμηριωμένο σχέδιο στελέχωσης.')
 if(p.mode==='Z'&&(teams.length!==2||teams[0].workers.length!==teams[1].workers.length))
  throw Error('Η σύγκριση Ζ απαιτεί δύο ομάδες ίσου μεγέθους.')
 const team=teams.flatMap(t=>[t.lead,...t.workers.map(w=>w.role)])
 if(teams.some(t=>t.workers.some(w=>!catalog.some(([id,,lead])=>id===w.role&&lead===t.lead))))throw Error('Ο ειδικός δεν ανήκει στο επιλεγμένο γραφείο ή δεν είναι διαθέσιμος.')
 if(team.length>6||new Set(team).size!==team.length||
   teams.some(t=>!leadIds.includes(t.lead)||!t.question.trim()||t.workers.length>3||t.workers.some(w=>!w.task.trim())))
   throw Error('Η στελέχωση δεν πληροί τα όρια διαχωρισμού ρόλων.')
 const route=[{...gm,deps:[]}]
 const project=p.coordination==='project-lead'
 if(project)route.push(row('project',2,2,'Συντονισμός','Συντονισμός έργου','Χαρτογράφησε εξαρτήσεις και κοινή διεπαφή.'))
 const roots=[]
 const skills=['focus','hierarchy','recovery']
 if(/διακοπ|ανάκτηση|απώλεια|επανεκκίν/iu.test(p.brief))skills.reverse()
 if(p.mode==='Z'&&order>=2)skills.splice(0,2,skills[1],skills[0])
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
 if(roots.length>1&&order%2)roots.reverse()
 if(p.mode==='Z'){
  for(const [i,root] of roots.entries()){
   route.push(technical('candidate'+i,27,'Πρωτότυπο '+(i+1),[root]))
   route.at(-1).skill=route.find(step=>step.key===root).skill
   route.push(technical('trial'+i,38,'Δοκιμή '+(i+1),['candidate'+i],'local'))
  }
 }
 if(!direct)route.push(row('synthesis',1,1,'Διοίκηση','Τεκμηριωμένη απόφαση','',roots))
 if(p.mode==='A')route.push({...technical('author',27,'Υλοποίηση Next.js',[direct?'manager':'synthesis']),skill:skills[0]})
 route.push(technical('critique',36,'Ανασκόπηση πλήρους κώδικα',[p.mode==='A'?'author':'synthesis']))
 route.push(technical('quality',38,'Build · QA · ακεραιότητα',['critique'],'local'))
 return {team,route,criteriaHash:fingerprint(p)}
}
// Frozen studies can still construct historical plans. They cannot authorize a current job.
export function organizeLegacy(p){
 return {...compose(p,legacyDirectory,randomInt(4)),orgVersion:3}
}
function activeRoute(p,active,order){
 assertAction(active,gm)
 if(p.coordination!=='gm')throw Error('Ο συντονισμός του νέου έργου ανήκει στον GM.')
 if(!['create','revise'].includes(p.intent)||!p.checks?.length)throw Error('Λείπει η εντολή έργου ή τα κριτήρια αποδοχής.')
 for(const [i,t] of p.teams.entries()){
  assertAction(active,{key:'lead'+i,id:t.lead})
  for(const [k,w] of t.workers.entries())assertAction(active,{key:'w'+i+'_'+k,id:w.role})
 }
 // No advisory question: the GM's original, bound brief goes straight to the author.
 const direct=p.mode==='A'&&Array.isArray(p.teams)&&p.teams.length===0
 if(direct&&!p.brief?.trim())throw Error('Λείπει η τελική οδηγία προς τον συντάκτη.')
 const result=compose(p,active,order,direct)
 if(direct)result.decision={brief:p.brief,reason:p.reason}
 for(const step of result.route)assertAction(active,step)
 return result
}
export function organize(p,active,projectId){
 const order=randomInt(4)
 return {...activeBinding(projectId),order,...activeRoute(p,active,order)}
}
export function assertActive(x,projectId,active,stage){
 const binding=activeBinding(projectId)
 if(stage==='manager'&&!x.file&&!x.plan&&!x.route&&!x.team&&!x.orgVersion)return assertAction(active,gm)
 if(x.projectId!==projectId||x.file?.id!==projectId)throw Error('Η ανάθεση ανήκει σε διαφορετικό έργο.')
 if(x.orgVersion!==binding.orgVersion||x.profileVersion!==binding.profileVersion||x.profileHash!==binding.profileHash||
    x.file.edition!==edition||x.file.scope!=='prototype')throw Error('Χρειάζεται έλεγχος έκδοσης της ομάδας και του έργου.')
 if(stage==='manager'&&!x.route&&!x.plan&&!x.team)return assertAction(active,gm)
 if(!x.plan||!Array.isArray(x.route)||stage==='manager'||!Number.isInteger(x.order)||x.order<0||x.order>3)
  throw Error('Λείπει έγκυρη διαδρομή ανάθεσης.')
 if(x.plan.intent!==(x.file.base?'revise':'create')||(x.base??null)!==x.file.base)
  throw Error('Η βάση συντήρησης δεν αντιστοιχεί στο έργο.')
 // Reconstruct the frozen route with its original blinding order, including any mandatory tie-break.
 const expected=activeRoute(x.plan,active,x.order)
 if(expected.decision&&!isDeepStrictEqual(x.decision,expected.decision))throw Error('Άλλαξε η απευθείας εντολή του GM.')
 if(x.criteriaHash!==expected.criteriaHash)throw Error('Άλλαξαν τα κριτήρια του έργου.')
 if(x.plan.mode==='Z'&&x.trial0&&x.trial1&&needsPanel(x))addPanel(expected)
 if(!isDeepStrictEqual(x.team,expected.team)||!isDeepStrictEqual(x.route,expected.route))
  throw Error('Η διαδρομή δεν αντιστοιχεί στην εγκεκριμένη στελέχωση.')
 if(stage===undefined)return
 const step=x.route.find(r=>r.key===stage)
 if(!step)throw Error('Άγνωστο στάδιο της ανάθεσης.')
 return assertAction(active,step)
}
export function addPanel(x){
 const at=x.route.findIndex(r=>r.key==='synthesis')
 if(at<0||x.route.some(r=>r.key==='panel0'))throw Error('panel-route')
 x.route.splice(at,0,...[0,1].map(i=>({...technical('panel'+i,36,'Ανώνυμη κρίση '+(i+1),['trial0','trial1']),skill:'panel'})))
}
export function assignment(x,stage,active,projectId){
 const step=assertActive(x,projectId,active,stage)
 const r=profile(step.id)
 const brief=limit(x.plan.brief,1000)
 const inputs=stage==='critique'?[]:step.deps.map(k=>summary(x[k]))
 const prompt={brief,checks:x.plan.checks,target:x.file.target,version:handbook.version}
 if(stage==='synthesis')return {...prompt,mode:x.plan.mode,inputs,evidence:x.selection?[x.trial0,x.trial1]:undefined,selection:x.selection}
 const info={...prompt,direction:design(step.skill),role:r.role,method:r.method,proof:r.proof,mission:r.output,accept:r.accept,boundary:r.boundary,task:step.task,inputs}
 return info
}
export async function roster(c){
 const list=(await c.query('SELECT id,version,profile,enabled FROM roles WHERE version=1 ORDER BY id')).rows
 if(list.length!==roles.length||list.some(({profile:p,id})=>p.id!==id||p.role!==profile(id)?.role||p.lead!==profile(id)?.lead||p.reviewer!==profile(id)?.reviewer||p.office!==profile(id)?.office))throw Error('role-catalog-mismatch')
 return list.map(({id,profile:p,version,enabled})=>({id,version,name:p.role,office:p.office,lead:p.lead,
  activation:profile(id).activation,input:profile(id).input,boundary:profile(id).boundary,
  method:profile(id).method,candidate:profile(id).candidate,proof:profile(id).proof,tools:profile(id).tools,
  reviewer:profile(id).reviewer,fallback:profile(id).fallback,limitSec:p.limitSec,
  mission:p.output,accept:p.accept,available:enabled===true,certified:p.certified===true,
  skills:p.skills||[],scope:enabled?'core':advisors.some(r=>r.id===id)?'consultation':'catalog'}))
}

// Keep the next job in the same order as claim(), even when priority changes mid-flight.
export const dispatchOrder=`(j.stage IN ('quality','trial0','trial1')) DESC,
 (j.touched<now()-interval '30 minutes') DESC,j.priority DESC,j.touched,j.id`
export async function workOrder(c){
 const {rows}=await c.query(`SELECT j.id,CASE WHEN j.paused THEN 'paused' ELSE j.state END AS state,
  j.stage,j.context-'author'-'candidate0'-'candidate1' AS x,d.evidence FROM office_jobs j
  LEFT JOIN office_deliveries d ON d.id=j.id
  WHERE NOT j.cancelled AND NOT j.context ? 'withdrawn' AND (j.context ? 'route' OR j.state IN ('running','queued','held'))
  ORDER BY CASE WHEN j.paused THEN 4 WHEN j.state='running' THEN 1 WHEN j.state='queued' THEN 2
    WHEN j.state='held' THEN 3 ELSE 5 END,
   CASE WHEN j.state IN ('held','done') OR j.paused THEN j.touched END DESC,
   ${dispatchOrder} LIMIT 2`)
 const describe=j=>{
  if(!j)return null
  const route=j.x.route||[gm]
  const step=route.find(s=>s.key===j.stage)
  return {id:j.id,title:j.x.plan?.title||'Νέα εντολή',stage:step?.label||j.stage,worker:step?.role,
   team:[...new Map(route.map(s=>[s.id,{id:s.id,name:s.role}])).values()]}
 }
 return {current:describe(rows.find(j=>j.state==='running')),next:describe(rows.find(j=>j.state==='queued')),job:rows[0]}
}

export async function board(c=pool){
 const catalog=await roster(c)
 const active=await activeProfile(c)
 const {paused,ai_paused,ai}=await one(c,'SELECT paused,ai_paused,ai FROM control')
 const queue=(await one(c,"SELECT count(*)::int n FROM office_jobs WHERE state='queued' AND NOT cancelled AND NOT paused AND NOT context ? 'withdrawn'")).n
 const {current,next,job:j}=await workOrder(c)
 const office={catalog,queue,paused,aiPaused:ai_paused,handbook,platforms,edition,project:null,current,next,
  profileVersion:active.version,specialties:active.roles.map(({id,name,available,actions})=>({id,name,available,inRoute:actions.length>0}))}
 if(!j)return office
 const rows=(await c.query(`SELECT stage,started,ended,result->>'thread'<>'' AS ran,
  result ?| array['checks','eligible','failure'] AND NOT (result ?| array['discarded','deferred']) AS checked,
  NOT revoked AND (result->>'accepted'='true' OR result ? 'checks' OR result->>'eligible'='true') AS passed
  FROM office_attempts WHERE job=$1 ORDER BY started,lease`,[j.id])).rows
 const x=j.x,p=x.plan||{}
 const steps=(x.route||[gm]).map(s=>{
  const history=rows.filter(a=>a.stage===s.key), a=history.at(-1)
  const state=s.key===j.stage&&j.state!=='done'?j.state:a?.ended&&a.passed?'done':'pending'
  let message=s.task
  if(s.key==='manager')message=p.reason||'Ο GM εξετάζει την εντολή.'
  else if(s.key==='synthesis')message=x.decision?.reason||'Σύνθεση με κοινά κριτήρια'
  else if(s.key==='author')message=x.feedback||'Next.js · TypeScript'
  else if(s.key==='quality')message=j.evidence?'Καταγράφηκαν οι έλεγχοι του αρχικού ZIP.':x.feedback||'Έλεγχος σε κινητό και υπολογιστή και δεύτερος έλεγχος του αρχείου.'
  else if(s.key==='critique'&&x.critique)message=x.critique.finding
  else if(s.skill==='panel')message=x[s.key]?.reason||'Ανώνυμη αξιολόγηση'
  else if(x[s.key]?.approach)message=summary(x[s.key])
  else if(x[s.key]?.attempt)message=x[s.key].eligible?'Επιλέξιμη έκδοση · QA '+x[s.key].qa:x[s.key].reason
  return {key:s.key,id:s.id,label:s.label,role:s.role,group:s.group,level:s.level,kind:s.kind,state,summary:message,
   executions:history.filter(r=>s.kind==='local'?r.checked:r.ran).length,
   started:a?.started||null,ended:a?.ended||null,attempts:history.length}
 })
 const pending=[]
 if(j.state!=='done'){
  if(x.pending)pending.push('Έλεγχος αποθηκευμένης απάντησης')
  if(x.route?.some(s=>s.key==='critique')&&j.stage!=='quality')pending.push('Ανεξάρτητη ανασκόπηση κώδικα')
  if(x.route?.some(s=>s.key==='quality'))pending.push('Λειτουργικός έλεγχος QA','Έλεγχος ακεραιότητας ZIP')
 }
 office.project={id:j.id,title:p.title||'Νέα εντολή',brief:p.brief||'',state:j.state,stage:stageName(x,j.stage)||gm.label,
  profileVersion:x.profileVersion,matchesProfile:x.profileVersion===active.version&&x.profileHash===active.hash,
  simulated:j.evidence?.origin?j.evidence.origin==='SIMULATED_AI':!!lab,
  localChecks:steps.filter(s=>s.kind==='local').reduce((n,s)=>n+s.executions,0),pending,
  mode:p.mode||'A',reason:p.reason||'',selection:x.selection||null,targets:x.file?.target,steps,calls:rows.filter(r=>r.ran).length,
  qa:j.evidence?.qa??null,review:j.evidence?.review??null,
  decision:x.decision?[x.decision.reason,x.decision.alternative,x.decision.rollback].filter(Boolean).join(' '):'',
  hold:x.hold||(j.state==='held'?x.feedback||'Απαιτείται έλεγχος πριν από νέα ανάθεση.':office.paused||j.state==='paused'?'Παύση από τον ιδιοκτήτη':j.state==='queued'&&!ai.allowed&&!steps.some(s=>s.key===j.stage&&s.kind==='local')?ai.reason||'Αναμονή ελέγχου Pro':'')}
 return office
}
