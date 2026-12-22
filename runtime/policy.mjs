import {file,revision,roles} from './db.mjs'
import {hash} from './rpc.mjs'
export const demoGoals=Object.freeze({
 hotel:'Δίγλωσση επιλογή δωματίου και τιμή',
 'hotel-full':'Δοκιμή κρατήσεων και ακύρωσης. Στο Pro προστίθεται μόνο δίγλωσση συμβουλή άφιξης.'
})
export const steps={
 produce:{actor:'author',role:27,skill:'nextjs-best-practices',next:'build'},
 build:{actor:'build',role:26,skill:'typescript-strict',next:'quality'},
 quality:{actor:'qa',role:38,skill:'playwright-best-practices',next:'verify'},
 verify:{actor:'review',role:49,skill:'integrity',next:'release'},
 release:{actor:'controller',role:48,skill:'receipt'}
}
export const codeOf = key => steps[key]?.actor
export function validate(plan){
 const done=new Set()
 for(const task of plan.tasks){
   if(done.has(task.name)||!steps[task.name]||task.actor!==codeOf(task.name)||
      task.after.some(d=>!done.has(d))||!roles.some(r=>r.id===task.role))throw Error('plan')
   done.add(task.name)
 }
 if(done.size!==5)throw Error('incomplete')
}
export function manager(goal,fixture,profile){
 if(!['hotel','hotel-full','brief'].includes(fixture) || !['local-test','local-pro'].includes(profile)
    ||typeof goal!=='string'||!goal.trim()||goal.length>4000)throw Error('brief')
 const complex=fixture==='hotel-full'
 const plan={revision,profile,structure:complex?'Ζ':'Α',lead:complex?2:1,fixture,
   specialists:complex?[27,29,31,38,49]:[27,38,49],
   alternatives:['Α · Επιλογή και άμεση σύγκριση τιμής','Ζ · Διαθεσιμότητα, κράτηση και αναίρεση'],
   rationale:complex?'Ο επισκέπτης διαχειρίζεται και μια δεύτερη απόφαση, την ακύρωση.':'Η απλή διαδρομή απαιτεί μία απόφαση.',
   opposition:'R20 · περιορισμένο δείγμα χωρίς ανθρώπινη μέτρηση. Απαιτείται νέα δοκιμή του αποτελέσματος.',
   limits:{corrections:2,retries:2,local:2,ai:1,api:0},approval:['qa','review'],
   tasks:Object.entries(steps).map(([name,s],i,all)=>({name,...s,after:i?[all[i-1][0]]:[]}))
 }
 validate(plan)
 return plan
}
export function policy(){
 const bytes=file('policy.toml').replaceAll('\r','').trim()
 if(hash(bytes)!=='7fd169100ac08a886599ea0de171c46dfc8395c59056108ee344703bf078ecf3')throw Error('policy unavailable')
}
export function allowed(control,job){
 policy()
 if(!Object.hasOwn(demoGoals,job.fixture)||job.goal!==demoGoals[job.fixture])return false
 if(job.criteria?.revision!==revision||control.paused||job.paused||['done','cancelled','failed'].includes(job.status))return false
 if(job.step==='produce'&&job.profile==='local-pro'&&(control.ai_paused||control.profile!=='local-pro'))return false
 return true
}
export function reviewValid(job,artifact,rows){
 return ['qa','review'].every(actor=>rows.some(r=>r.reviewer===actor&&r.actor===actor&&
   r.project===job.project&&r.version===job.version&&r.generation===job.generation&&
   r.digest===artifact.digest&&r.artifact===artifact.task&&r.passed===true&&r.evidence.checks>0))
}
