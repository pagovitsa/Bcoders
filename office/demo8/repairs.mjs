import assert from 'node:assert/strict'

// This is a scripted author response for the lab. Only the manager's verified
// previous source is edited. Fail on drift instead of regenerating a new app.
export function revise(source) {
 const changes = [
  ['\n] as const', '\n  { id: "status", label: "Κατάσταση", all: "Όλες οι καταστάσεις" },\n] as const'],
  ['const empty = { search: "", technician: "" }', 'const empty = { search: "", technician: "", status: "" }'],
  ['<span className="state">{row.status}</span>',
   '<button className="state" data-testid={`state-${row.id}`} aria-pressed={filters.status === row.status}\n' +
   '                onClick={() => update({ ...filters, status: row.status })}>{row.status}</button>'],
 ]
 for (const [before, after] of changes) {
  assert.equal(source.split(before).length,2,'Unexpected repair source')
  source = source.replace(before,after)
 }
 return source
}

const create = 'Φτιάξε μια ελληνική λίστα επισκευών για κινητό και υπολογιστή. Θέλω να ψάχνω με μέρος του ονόματος της συσκευής και ταυτόχρονα να επιλέγω τεχνικό, να βλέπω πόσα αποτελέσματα βρέθηκαν και να καθαρίζω τα φίλτρα με ένα πάτημα. Θέλω οι επιλογές μου να παραμένουν μετά την ανανέωση. Δείξε σε κάθε εγγραφή τον αριθμό, τη συσκευή, τον τεχνικό και την κατάσταση.\n1 · Laptop · Άννα · Ανοιχτή\n2 · Laptop · Πέτρος · Σε εξέλιξη\n3 · Tablet · Άννα · Σε εξέλιξη'
const change = 'Στην ίδια εφαρμογή πρόσθεσε φίλτρο κατάστασης που συνδυάζεται με τα άλλα φίλτρα. Να αποθηκεύεται και να καθαρίζεται μαζί τους.'

export function assignment(version) {
 const maintenance = version === 2
 const checks = [
  maintenance ? {id:'tech-1',action:'keyboard',value:''} : {id:'search',action:'fill',value:'lap'},
  {id:'count',action:'text',value:'2'},
  {id:maintenance ? 'state-3' : 'tech-1',action:'click',value:''},
  {id:'count',action:'text',value:'1'},
  {id:'count',action:'reload',value:''},
  {id:'count',action:'text',value:'1'},
  {id:maintenance ? 'row-3' : 'row-1',action:'visible',value:''},
  {id:'clear',action:'keyboard',value:''},
  {id:'count',action:'text',value:'3'},
 ]
 return {
  title:'Εργαστήριο · Επισκευές ' + version,
  command: maintenance ? change : create,
  brief:(maintenance ? change : create) +
   ' Ορατές ενέργειες σε όλα τα πλάτη. Φίλτρα με επιλογείς και συντομεύσεις σε κάθε γραμμή. Χωρίς αποτελέσματα δώσε μήνυμα.',
  checks,
  approach:'Διατήρησε τοπικά μόνο τα φίλτρα. Παρήγαγε το πλήθος και τη λίστα από την ίδια τομή κριτηρίων.',
  evidence:maintenance ? 'Άννα και Σε εξέλιξη αφήνουν μόνο την εγγραφή 3.' : 'Με lap και Άννα αναμένεται μόνο η εγγραφή 1.',
  risk:'Μην αποθηκεύεις κενά φίλτρα κατά την εκκίνηση. Έλεγξε το πρώτο αποτέλεσμα μετά από ανανέωση και τον καθαρισμό.',
 }
}
