import {requireSafe} from './policy.mjs'

// Pin the reviewed assignment in the permit bundle, never load caller-supplied task files.
export const assignments = [
  ["plan",2,5,"Όρισε εξαρτήσεις, συμβόλαιο ακύρωσης και κριτήρια για μία αποδέσμευση ανά κράτηση και απομόνωση επιχειρήσεων."],
  ["flow",15,38,"Περιέγραψε επιβεβαίωση, υπαναχώρηση, απώλεια απάντησης και ανάκτηση κατάστασης μετά την ακύρωση."],
  ["screens",16,39,"Προδιέγραψε οθόνες κινητού και υπολογιστή για εκκρεμή, απορριφθείσα και ολοκληρωμένη ακύρωση."],
  ["schema",31,49,"Τεκμηρίωσε μοναδική ταυτότητα κράτησης ανά επιχείρηση και ασφαλή μετάβαση κατάστασης με διατήρηση δεδομένων."],
  ["atomic",33,45,"Σύνδεσε ατομικά την πρώτη ακύρωση με την επιστροφή της θέσης. Δεύτερη ταυτόχρονη ακύρωση δεν αλλάζει το απόθεμα."],
  ["access",30,43,"Έλεγξε δικαίωμα ακύρωσης βάσει ενεργής συνεδρίας και επιχείρησης χωρίς εμπιστοσύνη σε ταυτότητα που στέλνει ο χρήστης."],
  ["service",29,36,"Σύνδεσε την υπηρεσία με τον έλεγχο πρόσβασης και την ατομική αποδέσμευση. Επανάληψη επιστρέφει την ίδια ακύρωση."],
  ["interface",27,40,"Υλοποίησε επιβεβαίωση με πληκτρολόγιο και προβολή της πραγματικής κατάστασης μετά την επανασύνδεση."],
  ["integrate",26,36,"Σύνδεσε UI και υπηρεσία με κοινό συμβόλαιο. Έλεγξε τύπους και κατασκευή Next.js."],
  ["review",36,49,"Ανασκόπησε το τελικό diff για διπλή αποδέσμευση, μερική εγγραφή και παράκαμψη δικαιωμάτων με αναφορές σε αρχεία."],
  ["behavior",38,5,"Εκτέλεσε δύο επικαλυπτόμενες ακυρώσεις μίας θέσης και έλεγξε ότι βάση και οθόνη δείχνουν ακριβώς μία επιπλέον θέση."],
  ["privacy",43,49,"Επιβεβαίωσε άρνηση ανάγνωσης και ακύρωσης από δεύτερη επιχείρηση χωρίς διαρροή ή αλλαγή αποθέματος."],
  ["restore",46,49,"Επανέφερε αντίγραφο σε χωριστή βάση και έλεγξε ότι επανάληψη της ακύρωσης δεν επιστρέφει δεύτερη θέση."],
  ["package",48,5,"Κατέγραψε αποτύπωμα πακέτου και επαλήθευσε καθαρή εγκατάσταση και επανάληψη ελέγχων στο ίδιο πακέτο."],
].map(Object.freeze)
Object.freeze(assignments)

const string = {type:'string'}
const integer = {type:'integer'}
const object = properties => ({type:'object',additionalProperties:false,required:Object.keys(properties),properties})
const identity = {project:string,attempt:string,id:string,role:integer,reviewer:integer,
  mode:{type:'string',enum:['author','reviewer']}}
const goal = object({...identity,criteria:string,evidence:string,corroboration:string,dossier:string})
export const roleSchema = object({...identity,verdict:{type:'string',enum:['propose','pass','hold']},
  finding:string,evidence:string,risk:string})
export const roleInstructions = [
  'Cancellation dossier only. No patches or instructions to execute. Copy project, attempt, id, role, reviewer and mode exactly.',
  'In author mode work as role. Propose a specific solution to criteria with a failure case, verdict propose.',
  'In reviewer mode work independently as reviewer. Challenge the dossier against criteria, evidence and corroboration.',
  'Return pass only for a substantiated dossier, hold for a gap or contradiction. Never authorize release.',
  'In Greek provide finding, evidence citing supplied facts, and risk with a concrete verification step, each 1–600 characters.',
  'Distinguish observations from recommendations. Never claim to run tests or modify files.'
]

function validResult(body,data) {
  return Object.keys(identity).every(k=>body[k]===data[k]) &&
    (data.mode==='author'?body.verdict==='propose':['pass','hold'].includes(body.verdict)) &&
    [body.finding,body.evidence,body.risk].every(s=>s.trim() && s.length<=600)
}

export function validateRole(data,base,matches,uuid) {
  requireSafe(matches(data,goal) && data.project===base.project && data.attempt===base.attempt &&
    assignments.some(([id,role,reviewer,criteria])=>id===data.id && role===data.role &&
      reviewer===data.reviewer && criteria===data.criteria) &&
    data.evidence.trim() && data.corroboration.trim(),'INVALID_REQUEST')
  if(data.mode==='author') {
    requireSafe(data.dossier==='','INVALID_REQUEST')
  } else {
    let author
    try { author=JSON.parse(data.dossier) } catch { throw Error('INVALID_REQUEST') }
    requireSafe(matches(author,roleSchema) && uuid.test(author.attempt) &&
      author.attempt.toLowerCase()!==data.attempt.toLowerCase() &&
      validResult(author,{...data,attempt:author.attempt,mode:'author'}),'INVALID_REQUEST')
  }
}

export function checkRoleResult(body,data) {
  requireSafe(validResult(body,data),'INVALID_OUTPUT')
}
