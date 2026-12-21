import {createHash} from 'node:crypto'
import {compare} from './selection.mjs'

const directions={
 focus:'Προτεραιότητα στην κύρια ενέργεια, ορατό αποτέλεσμα και σαφή επαναφορά.',
 hierarchy:'Ιεράρχηση με ρυθμό, αντίθεση και μία διακριτή οπτική ένδειξη στην αλλαγή κατάστασης.',
 recovery:'Διατήρησε προσανατολισμό, ορατή πρόοδο και ανάκαμψη από άκυρη είσοδο.'
}
export const design=key=>directions[key]
export const isPanel=stage=>stage==='panel0'||stage==='panel1'
export function needsPanel(x){
 const a=x.trial0,b=x.trial1
 return a.eligible&&b.eligible&&a.benefit===b.benefit&&a.source!==b.source
}
// Strip organizational metadata. Free prose can still reveal style. Judges cannot approve a failed trial.
const anonymous=text=>[...text.normalize('NFKC').replace(/https?:\/\/\S+|\S+@\S+|[a-f0-9-]{24,}|(?:lead|candidate|trial|worker|team|role|ομάδα|ομαδα|κριτής|agent|ρολος|ρόλος)[\s:#_-]*[\p{Letter}\d_-]*|#\d+|focus|hierarchy|recovery/giu,'…')].slice(0,320).join('')
export function ballot(x,stage){
 if(!isPanel(stage)||!needsPanel(x))throw Error('panel')
 const entries=[0,1].map(i=>{
  const key=x.route.find(r=>r.key==='candidate'+i).deps[0]
  const p=x[key],t=x['trial'+i]
  return {approach:anonymous(p.approach),evidence:anonymous(p.evidence),risk:anonymous(p.risk),
   checks:t.qa,integrity:t.verification,benefit:t.benefit}
 })
 if(stage==='panel1')entries.reverse()
 return {brief:anonymous(x.plan.brief),entries}
}
export function sealVote(x,stage,vote,attempt,thread){
 if(!attempt||!thread||!['left','right','tie'].includes(vote.pick)||!vote.reason.trim())throw Error('invalid-ballot')
 const binding=createHash('sha256').update(JSON.stringify([x.criteriaHash,stage,ballot(x,stage),
  x.trial0.source,x.trial1.source,x.trial0.attempt,x.trial1.attempt,vote.pick,vote.reason,attempt,thread])).digest('hex')
 return {pick:vote.pick,reason:vote.reason,attempt,thread,binding}
}
export function select(x){
 const result=compare([x.trial0,x.trial1])
 const a0=x.trial0,a1=x.trial1
 if(a0.source===a1.source&&(a0.eligible!==a1.eligible||a0.benefit!==a1.benefit))return {hold:'Ασυνεπή αποτελέσματα για τον ίδιο κώδικα.'}
 if(!needsPanel(x))return result
 const [first,second]=ballot(x,'panel0').entries
 const votes=[x.panel0,x.panel1]
 if(!votes.every((v,i)=>v&&v.binding===sealVote(x,'panel'+i,v,v.attempt,v.thread).binding)
    ||votes[0].attempt===votes[1].attempt||votes[0].thread===votes[1].thread)
  return {hold:'Χρειάζονται δύο ανεξάρτητες κρίσεις για τα ίδια τεκμήρια.'}
 if(JSON.stringify(first)===JSON.stringify(second))return result
 const [a,b]=votes.map((v,i)=>v.pick==='tie'?null:(v.pick==='left'?i:1-i))
 if(a!==b)return {hold:'Η κρίση άλλαξε με την αντιστροφή της σειράς. Η επιλογή έμεινε σε αναμονή.'}
 if(a===null)return result
 return {...result,winner:x['trial'+a].source,
  reason:'Ίδια μετρημένη απόδοση. Συμφωνία δύο κρίσεων με αντίστροφη σειρά για την πρόταση. '+votes.map(v=>[...v.reason].slice(0,240).join('')).join(' · ')}
}
