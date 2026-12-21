import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

// Only curated additions for the existing author. Never take instructions, IDs or permissions from model text.
const guides={
 persistence:['Συγχρονισμός τοπικής κατάστασης','Έλεγξε διαδοχικά ενέργεια, ανανέωση και δεύτερη καρτέλα. Απομόνωσε αποθήκευση ανά χώρο, διάβασε την τελευταία έκδοση πριν από εγγραφή και ακύρωσε αναίρεση παλιάς έκδοσης.'],
 interaction:['Όρια και ανάκτηση ενέργειας','Σχεδίασε από το λάθος προς τη λύση. Δώσε μία συγκεκριμένη επόμενη ενέργεια σε κάθε όριο, ευδιάκριτο αποτέλεσμα και ισότιμη πρόσβαση με αφή και πληκτρολόγιο.'],
 layout:['Ορατότητα σε στενή οθόνη','Δοκίμασε νοητά σε στενή οθόνη μεγάλες ετικέτες, εστίαση και κύρια ενέργεια. Μην αποκρύπτεις απαραίτητες πληροφορίες.'],
 keyboard:['Πλοήγηση χωρίς ποντίκι','Διατήρησε λογική σειρά Tab, ορατή εστίαση και εγγενή κουμπιά με μία ενέργεια για Enter ή Space.'],
 build:['Αυστηροί τύποι TypeScript','Χειρίσου ανεξάρτητα κενές τιμές, μη ορισμένα πεδία και την πρώτη απόδοση χωρίς browser.']
}
const sum=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function profile(issue){
 if(!Object.hasOwn(guides,issue))return null
 const [name,instruction]=guides[issue]
 const digest=sum([27,issue,name,instruction])
 return {role:27,name,instruction,digest,skill:'guide-'+digest.slice(0,16)}
}
export function category(failure,checks){
 if(!failure)return 'none'
 if(failure.startsWith('Αποτυχία build'))return 'build'
 if(failure.includes('διάταξης ή προσβασιμότητας'))return 'layout'
 const step=/Αστοχία στο βήμα (\d+)\./.exec(failure)
 if(!step||!checks[Number(step[1])-1])return 'review'
 const last=checks.slice(0,Number(step[1])).findLast(c=>['keyboard','fill','click','reload','second-tab'].includes(c.action))
 if(!last)return 'interaction'
 return last.action==='keyboard'?'keyboard':['reload','second-tab'].includes(last.action)?'persistence':'interaction'
}
const digest=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
const integer=v=>Number.isSafeInteger(v)&&v>=0
const reject=reason=>({status:'rejected',reason})
const hold=reason=>({status:'shadow',reason})

// One record per independent pair of frozen builds. The release manifest pins the evidence file.
// The only writer of approved studies is the reviewed release process, never an office task.
export function assess(issue,study){
 const p=profile(issue)
 if(!p||!study)return hold('Αναμονή ανεξάρτητης σύγκρισης.')
 if(study.guide!==p.digest||study.role!==27||!Array.isArray(study.pairs))return reject('Ασυμφωνία έκδοσης ή ρόλου.')
 const domains=new Set(),artifacts=new Set(),projects=new Set()
 const authors=new Set(),judges=new Set()
 let better=false,transfer=false
 for(const pair of study.pairs){
  if(!pair)return reject('Ελλιπής απόδειξη.')
  const {baseline:a,candidate:b,judge,project,domain,criteria}=pair
  if(typeof pair.transfer!=='boolean'||!digest(project)||projects.has(project)||!digest(criteria)||!digest(domain)||!digest(judge)||
     pair.hidden!==true||pair.controlDetected!==true||!a||!b||!digest(a.budget)||a.budget!==b.budget||
     !integer(pair.required)||!pair.required||!integer(pair.optional)||!pair.optional)
    return reject('Ανεπαρκής ανεξαρτησία ή άνισοι πόροι.')
  for(const entry of [a,b]){
   if(!digest(entry.author)||entry.author===judge||a.author===b.author||
      !digest(entry.artifact)||artifacts.has(entry.artifact)||
      !integer(entry.quality)||entry.quality>pair.required||!integer(entry.innovation)||entry.innovation>pair.optional)
    return reject('Ασυνεπές τεκμήριο, αυτοέγκριση ή επανάληψη.')
   authors.add(entry.author)
   judges.add(judge)
   if(authors.has(judge)||judges.has(entry.author))return reject('Σύγκρουση συντάκτη και κριτή στη μελέτη.')
   artifacts.add(entry.artifact)
  }
  if(pair.recovery!==undefined){
   const {total,baseline,candidate}=pair.recovery||{}
   if(!integer(total)||!total||!integer(baseline)||baseline>total||candidate!==total)
    return reject('Αστοχία στον πρόσθετο έλεγχο ανάκτησης.')
  }
  if(b.quality!==pair.required||b.innovation<a.innovation)return reject('Υποχώρηση σε υποχρεωτικό έλεγχο ή όφελος.')
  if(b.quality>a.quality||b.innovation>a.innovation)better=true
  if(pair.transfer===true)transfer=true
  projects.add(project)
  domains.add(domain)
 }
 if(projects.size<2||domains.size<2||!transfer||!study.pairs.some(p=>!p.transfer))return hold('Χρειάζεται δεύτερο πεδίο και ανεξάρτητο έργο μεταφοράς.')
 return better?{status:'trial',reason:'Βελτίωση χωρίς υποχώρηση. Περιορισμένη χρήση για επτά ημέρες.'}:
  hold('Ισοπαλία χωρίς τεκμηριωμένο πρόσθετο όφελος.')
}
const studies=JSON.parse(readFileSync(new URL('./studies.json',import.meta.url),'utf8'))
export const judgment=issue=>assess(issue,studies[issue])

// Public aggregate only. Research never populates production job counts or model prompts.
export function experiments(){
 return Object.entries(studies).map(([issue,study])=>{
  const [first,second]=study.pairs
  const report=p=>[p.candidate.quality,p.required,p.candidate.innovation,p.optional]
  return {name:profile(issue).name,...judgment(issue),first:report(first),second:report(second),
   recovery:[first.recovery.candidate,first.recovery.total],
   reference:[first.baseline.quality,second.baseline.quality,first.recovery.baseline,
    first.baseline.innovation,second.baseline.innovation]}
 })
}
