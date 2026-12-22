import {createHash} from 'node:crypto'

// Sources are a knowledge index. Only the candidate ID and its explicit stage keys authorize an assignment.
export const activeVersion=1
export const activeRoles=[
 {key:'gm',id:1,name:'Γενική διεύθυνση και προϊόν',actions:['manager','synthesis'],sources:[1,6,7,8,10,11,12,14,24]},
 {key:'lead',id:26,name:'Τεχνικός επικεφαλής και αρχιτέκτονας',lead:26,actions:['lead0','lead1'],sources:[2,3,26,32,37]},
 {key:'design',id:17,name:'Σχεδιασμός UX/UI',lead:17,actions:['lead0','lead1'],sources:[15,16,17,18,19,20,21,22,23]},
 {key:'frontend',id:27,name:'Ανάπτυξη διεπαφής',actions:['author','candidate0','candidate1'],sources:[25,27,28]},
 {key:'backend',id:29,name:'Backend και βάσεις δεδομένων',lead:26,actions:['w0_0','w1_0'],sources:[29,30,31,33,34,35]},
 {key:'qa',id:38,name:'Δοκιμές ποιότητας',actions:['quality','trial0','trial1'],sources:[38,39,40,41,42,50]},
 {key:'review',id:36,name:'Ανεξάρτητος έλεγχος κώδικα και ασφάλειας',actions:['critique','panel0','panel1'],sources:[4,5,13,36,43,49,51]},
 {key:'ops',id:48,name:'Λειτουργία και εκδόσεις',actions:[],sources:[9,44,45,46,47,48]}
]
for(const role of activeRoles){
 Object.freeze(role.sources)
 Object.freeze(role.actions)
 Object.freeze(role)
}
Object.freeze(activeRoles)
export const activeHash=createHash('sha256').update(JSON.stringify([activeVersion,activeRoles])).digest('hex')

export function activeBinding(projectId){
 if(typeof projectId!=='string'||!projectId.trim())throw Error('Λείπει η ταυτότητα του έργου.')
 return {orgVersion:4,profileVersion:activeVersion,profileHash:activeHash,projectId}
}

// Use a fresh snapshot at each boundary. In a write transaction keep it stable through the permit or commit.
export async function activeProfile(c,lock=false){
 const {roles:registry}=await import('./db.mjs')
 // A row lock cannot stop another transaction inserting a higher version for the same ID.
 if(lock)await c.query('LOCK TABLE roles IN SHARE MODE')
 const {rows}=await c.query('SELECT id,version,profile,enabled FROM roles WHERE id=ANY($1::int[]) ORDER BY id,version',
  [activeRoles.map(r=>r.id)])
 const latest=new Map(rows.map(r=>[r.id,r]))
 const roles=activeRoles.map(role=>{
  const row=latest.get(role.id), card=registry.find(r=>r.id===role.id)
  const available=row?.version===1&&row.enabled===true&&!!card&&
   ['id','role','lead','reviewer','office'].every(key=>row.profile?.[key]===card[key])
  return Object.freeze({...role,available})
 })
 const leadIds=roles.filter(r=>r.available&&r.lead===r.id).map(r=>r.id)
 const catalog=roles.filter(r=>r.available&&leadIds.includes(r.lead)).map(r=>Object.freeze([r.id,r.name,r.lead]))
 return Object.freeze({version:activeVersion,hash:activeHash,roles:Object.freeze(roles),
  catalog:Object.freeze(catalog),leadIds:Object.freeze(leadIds)})
}

export function assertAction(active,step){
 if(active?.version!==activeVersion||active.hash!==activeHash)throw Error('Απαιτείται η τρέχουσα έκδοση της ομάδας.')
 const role=activeRoles.find(r=>r.id===step.id)
 if(!role?.actions.includes(step.key))throw Error('Η ανάθεση δεν επιτρέπεται στη συγκεκριμένη ειδικότητα.')
 if(active.roles.find(r=>r.id===role.id)?.available!==true)throw Error('Μη διαθέσιμη ειδικότητα · '+role.name+' ('+role.id+').')
 return step
}
