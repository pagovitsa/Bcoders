import {comparison,compare} from './selection.mjs'
export {compare}
import {select} from './panel.mjs'
import {release} from './evidence.mjs'
import {readFileSync} from 'node:fs'
import {hash} from '../current/runtime/rpc.mjs'
import {roles} from '../current/runtime/db.mjs'

const registry=JSON.parse(readFileSync(new URL('./registry.json',import.meta.url),'utf8'))
export const cards=new Map(registry.map(r=>[r.id,r]))
if(cards.size!==51||roles.length!==51||roles.some(r=>{
 const c=cards.get(r.id)
 return !c||r.reviewer===r.id||Object.keys(r).some(k=>JSON.stringify(r[k])!==JSON.stringify(c[k]))
}))throw Error('catalog-drift')
export const platforms={
 web:'Next.js · αυστηρό TypeScript, πληκτρολόγιο και αφή',
 windows:'Windows · Edge, πληκτρολόγιο, μεγέθυνση και Αφηγητής',
 android:'Android · Chrome, TalkBack, επιστροφή μετά διακοπή',
 ios:'iOS · Safari, VoiceOver, περιστροφή, ασφαλείς περιοχές'
}
export const handbook={
 version:'D047.1', catalog:hash(JSON.stringify(registry)),
 hierarchy:['Ιδιοκτήτης · στόχος και όρια','GM · κριτήρια, συντονισμός και απόφαση',
 'Επικεφαλής · χωριστό ερώτημα','Ειδικός · αναπαραγωγή και παραδοτέο'],
 rules:[
 'Μία υπεύθυνη ομάδα ανά αποτέλεσμα. Μην αναθέτεις την κατασκευή του συστήματος Bcoders.',
 'R0 γνωστή διόρθωση, R1 αναστρέψιμη αλλαγή, R2 οριζόντια αλλαγή σε αναμονή ανεξάρτητης μελέτης.',
 'Α για απλή τοπική οθόνη με τελική οδηγία GM και teams=[]. Ζήτησε συμβούλους μόνο για συγκεκριμένο ερώτημα. Ζ για πραγματικό δίλημμα, δύο ισομεγέθεις ομάδες και συγκριτική δοκιμή.',
 'Δήλωσε αντίλογο, υπόθεση και τι την αναιρεί. Πρώτα υποχρεωτική ποιότητα. Χρήσιμη καινοτομία μόνο με ελέγξιμο όφελος.',
 'Η ανεξάρτητη αξιολόγηση και η πολιτική μπορούν να σταματήσουν παράδοση. Ούτε ο GM ούτε ο συντάκτης εγκρίνουν τον εαυτό τους.',
 'Εσωτερικά συνθετικά έργα. Καμία επαφή με πελάτη. Χωρίς αλλαγή πολιτικής, αγορά, εξωτερικό API ή δημοσίευση.'
 ],
 sources:['R09','R19fix','R20','R23','R24fix','R26','Master Prompt §§5–12'],
 limits:{pro:1,apiEUR:0,teams:2,advisors:3,repairs:2,polish:1,blindVotes:2},
 comparison
}
export const edition=hash(JSON.stringify([handbook,release]))
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
export function intake(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['platform','base','digest','scope','fullstack'].includes(k)))return null
 const {platform='web',base=null,digest=null,scope='prototype'}=value
 if(scope==='fullstack'){
  const request=value.fullstack
  if(platform!=='web'||base!==null||digest!==null||!request||typeof request!=='object'||Array.isArray(request))return null
  if(Object.keys(request).length!==3||!['mode','suite','digest'].every(k=>Object.hasOwn(request,k)))return null
  const {mode,suite,digest:expected}=request
  const supported=mode==='create'?['transfer','stock','eight']:mode==='revise'?['transfer','maintenance','eight','stock']:mode==='import'?['maintenance']:[]
  if(!supported.includes(suite))return null
  if(mode==='create'?expected!==null:typeof expected!=='string'||!/^[a-f0-9]{64}$/.test(expected))return null
  return {platform,base,digest,scope,fullstack:{mode,suite,digest:expected}}
 }
 if(Object.hasOwn(value,'fullstack'))return null
 if(typeof platform!=='string'||!Object.hasOwn(platforms,platform)||!['prototype','device','backend','structural'].includes(scope))return null
 if(!(base===null&&digest===null)&&!(typeof base==='string'&&uuid.test(base)&&typeof digest==='string'&&/^[a-f0-9]{64}$/.test(digest)))return null
 return {platform,base,digest,scope}
}
export function dossier(id,text,spec){
 return {id,edition,version:1,briefHash:hash(text),...spec,target:platforms[spec.platform]}
}
export function capability(spec){
 if(spec.scope==='fullstack')return 'Σε αναμονή ελέγχου από το απομονωμένο εργαστήριο Full Stack. Χωρίς κλήση Pro.'
 return ({device:'Απαιτείται δοκιμή σε πραγματική συσκευή.',backend:'Απαιτείται χωριστή σύμβαση και ασφαλής έλεγχος backend.',structural:'Αλλαγή R2. Απαιτείται χωριστή μελέτη στο αποθετήριο.'})[spec.scope]
}
export const isBuild=stage=>['quality','trial0','trial1'].includes(stage)
export const isAuthor=stage=>['author','candidate0','candidate1'].includes(stage)
export const fingerprint=plan=>hash(JSON.stringify([plan.mode,plan.brief,plan.title,plan.risk,
 plan.coordination,plan.teams.map(t=>[t.lead,t.question,t.workers.map(w=>[w.role,w.task])]),
 plan.checks.map(c=>[c.id,c.action,c.value]),handbook.comparison,edition]))
export function measured(result,source,attempt){
 if(result.failure)return {attempt,source:hash(source),eligible:false,reason:result.failure}
 if(hash(source)!==result.sourceHash||result.digest!==hash(result.archive)||result.review!==4||!result.qa)
  throw Error('unbound-evidence')
 return {attempt,source:result.sourceHash,artifact:result.digest,eligible:true,qa:result.qa,
  verification:result.review,benefit:result.benefit===true?1:0,bytes:Buffer.byteLength(source)}
}
export function validReview(x){
 if(x.reviewed!==hash(x.author.source)||x.reviewPolicy!==edition)return false
 if(x.critique?.verdict==='polish')return x.plan.mode==='A'&&
   (x.polish?.phase==='baseline'||(x.polish?.phase==='reverted'&&x.reviewed===x.polish.baseline.source))
 return x.critique?.verdict==='pass'
}
export function decisionGate(x,result){
 if(!x.plan?.checks?.length||!x.file||x.file.edition!==edition||fingerprint(x.plan)!==x.criteriaHash||!validReview(x))return false
 if(x.polish?.phase==='recheck'&&(!x.polish.baseline.eligible||result.qa<x.polish.baseline.qa||
     result.sourceHash===x.polish.baseline.source||x.critique.verdict!=='pass'))return false
 if(x.plan.mode==='Z'){
  const selection=select(x)
  if(selection.hold||selection.winner!==x.selection?.winner)return false
  const winner=[x.trial0,x.trial1].find(e=>e.eligible&&e.source===selection.winner)
  if(!winner||winner.source!==result.sourceHash||winner.benefit!==Number(result.benefit===true))return false
 }
 return result.sourceHash===hash(x.author.source)&&result.digest===hash(result.archive)&&result.review===4&&
   result.qa===3*(4+x.plan.checks.length)
}
