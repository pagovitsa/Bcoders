import {loadavg} from 'node:os'
import {activeProfile} from './active.mjs'
import {readFileSync} from 'node:fs'
import {tx,one,revision,roles} from './db.mjs'
import {disk} from './queue.mjs'
import {connection} from './account.mjs'
import {steps,demoGoals} from './policy.mjs'

const stageName={produce:'Δημιουργία',build:'Κατασκευή',quality:'Λειτουργικές δοκιμές',verify:'Έλεγχος ακεραιότητας',release:'Ιδιωτική παράδοση'}
const seconds=d=>Math.max(0,Math.floor((Date.now()-new Date(d).getTime())/1000))
export async function state(){
 return tx(async c=>{
  await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
  await c.query("SET LOCAL TIME ZONE 'Europe/Athens'")
  const ctrl=await one(c,'SELECT * FROM control')
  const {version,profile,paused,heartbeat}=ctrl
  const healthy=!!heartbeat&&seconds(heartbeat)<30&&heartbeat.getTime()<=Date.now()+1000
  const rows=(await c.query(`SELECT r.*,b.goal,b.fixture,b.profile,d.receipt,
    (SELECT coalesce(sum(a.seconds),0) FROM attempts a JOIN tasks t ON t.id=a.task WHERE t.project=r.project) AS seconds,
    (SELECT json_agg(x) FROM (SELECT at,actor,message FROM events WHERE project=r.project ORDER BY seq DESC LIMIT 20) x) AS events,
    (SELECT json_agg(x) FROM (SELECT t.actor,v.passed,v.evidence->>'checks' AS n FROM tasks t JOIN reviews v ON t.id=v.task
      WHERE t.project=r.project AND t.generation=r.generation) x) AS votes
    FROM runs r JOIN briefs b USING(project,version) LEFT JOIN deliveries d USING(project,version)
    ORDER BY r.updated DESC LIMIT 200`)).rows
  const jobs=rows.map(r=>{
    const active=!['cancelled','done'].includes(r.status)
    const blocked=r.paused||paused
    const actions=active?[r.paused?'resume':'pause','cancel','priority']:[]
    if(!blocked&&r.status==='failed'&&r.fixture!=='brief')actions.push('review')
    const qa=r.votes?.map(v=>v.actor+' '+(v.passed?'✓':'×')+' ('+v.n+')').join(' · ')||'Εκκρεμεί'
    return {id:r.project,title:r.goal,kind:r.kind,status:r.status,step:stageName[r.step]||r.step,
      generation:r.generation,priority:r.priority,profile:r.profile,fixture:r.fixture,
      reason:r.paused?'Παύση έργου':r.reason||r.plan.rationale,worker:steps[r.step]?.actor||'',reviewer:'QA · Έλεγχος ακεραιότητας',
      updatedAt:r.updated,events:r.events||[],receipt:r.receipt,qa,seconds:Math.max(0,Number(r.seconds)),
      needsOwner:r.status==='failed'||r.fixture==='brief'||r.reason.includes('έκβαση'),actions,
      next:!active?'Καμία ανάθεση':blocked?'Αναμονή άρσης':r.reason||stageName[r.step],
      alternatives:r.plan.alternatives,dependencies:r.plan.tasks.find(t=>t.name===r.step)?.after||[]}
  })
  const stats=await one(c,`SELECT
    (SELECT count(*)::int FROM tasks WHERE state='running') AS workers,
    (SELECT min(created) FROM tasks WHERE state='ready') AS oldest,
    (SELECT count(*)::int FROM deliveries WHERE created>=current_date) AS done,
    (SELECT count(*)::int FROM attempts WHERE finished>=current_date AND outcome='failed') AS failed,
    (SELECT count(*)::int FROM events WHERE actor='watch') AS gaps,
    (SELECT claim FROM knowledge WHERE domain='experiment' ORDER BY id DESC LIMIT 1) AS learned`)
  const interruptions=(await c.query("SELECT at,message FROM events WHERE actor='watch' ORDER BY seq DESC LIMIT 6")).rows
  const metrics={cpu:loadavg()[0],freeMiB:Math.floor(Number(readFileSync('/proc/meminfo','utf8').match(/MemAvailable:\s+(\d+)/)[1])/1024),
    diskMiB:disk(),backupAt:ctrl.backup,uptimeSeconds:ctrl.started?seconds(ctrl.started):0,oldestSeconds:stats.oldest?seconds(stats.oldest):0,
    gaps:stats.gaps,interruptions,workers:stats.workers,aiActive:!!ctrl.active_ai,deliveriesToday:stats.done,failuresToday:stats.failed}
  const {auth=null,plan=null,otherAuthAttempted=null,reasons=[],reason='Αναμονή'}=ctrl.ai
  const status=connection(ctrl)
  const ai={connection:status,allowed:status==='confirmed'&&healthy&&!ctrl.active_ai&&!(ctrl.next_check>new Date()),
    auth,plan,otherAuthAttempted,reasons,reason,
    paused:ctrl.ai_paused,checkedAt:ctrl.measured_at,nextAt:ctrl.next_check,proOnly:true}
  if(status==='paused')ai.reason='Παύση από τον ιδιοκτήτη.'
  if(status==='unknown'&&profile==='local-pro'&&ctrl.ai.allowed)ai.reason='Απαιτείται νέος έλεγχος σύνδεσης.'
  const daily='Σήμερα (ώρα Ελλάδας) · '+stats.done+' παραδόσεις · '+stats.failed+' αποτυχημένες προσπάθειες. '+
    (stats.learned||'Χωρίς νέα πειραματική απόφαση.')+' '+(profile==='local-test'?'Συνθετικό AI. ':'')+
    (paused?'Παύση ιδιοκτήτη.':!healthy?'Καθυστερημένα δεδομένα.':stats.oldest?'Αναμονή στην ουρά.':stats.workers?'Ενεργή εργασία.':'Άδεια ουρά εκτέλεσης.')
  return {generatedAt:new Date(),revision,version,profile,healthy,heartbeat,paused,ai,jobs,daily,metrics,demoGoals,
    specialties:(await activeProfile(c)).roles.map(({id,name,available,actions})=>({id,name,available,inRoute:actions.length>0})),
    roles:roles.map(({id,role,office,reviewer})=>({id,name:role,office,reviewer}))}
 })
}
