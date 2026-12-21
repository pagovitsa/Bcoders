const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/
const digest=/^[0-9a-f]{64}$/
const skill=/^[a-z][a-z0-9-]{0,62}$/
const issues=new Set(['persistence','interaction','keyboard','layout','build','review','none'])
const matches=(pattern,value)=>typeof value==='string'&&pattern.test(value)
const positive=value=>Number.isSafeInteger(value)&&value>0
const compare=(a,b)=>a<b?-1:a>b?1:0

function timestamp(value){
 if(!matches(/^\d{4}-\d\d-\d\d(?:T(?:[01]\d|2[0-3]):\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d))?$/,value))return NaN
 // Date.parse normalizes some impossible days into the following month.
 const day=value.slice(0,10)
 const midnight=Date.parse(day)
 if(!Number.isFinite(midnight)||new Date(midnight).toISOString().slice(0,10)!==day)return NaN
 return Date.parse(value)
}

// Caller supplies an authorized job snapshot including revocations and a clock in ms.
export function recall(records,query,mode='graph'){
 const {job,role,issue,version,now,limit=5}=query??{}
 if(!Array.isArray(records)||!['direct','graph'].includes(mode)||!matches(uuid,job)||
    !matches(digest,version)||!positive(role)||!issues.has(issue)||
    !Number.isSafeInteger(now)||!positive(limit))return []

 const revoked=new Set(), candidates=[]
 for(const row of records){
  if(row?.job!==job||row.version!==version||!matches(digest,row.proof))continue
  const at=timestamp(row.at)
  if(row.outcome==='revoked'){
   // A bad revocation date or an expired marker must never resurrect evidence.
   if(!(at>now))revoked.add(row.proof)
   continue
  }
  if(row.issue!==issue||!matches(uuid,row.id)||!positive(row.role)||!matches(skill,row.skill)||
     !['failure','success','repair'].includes(row.outcome)||!(at<=now&&now<timestamp(row.expires)))continue
  candidates.push({row,at,distance:row.role===role?0:1})
 }
 const active=candidates.filter(({row})=>!revoked.has(row.proof))
 // A single edge connects records with the same issue and skill across roles.
 const skills=new Set(active.filter(hit=>hit.distance===0).map(({row})=>row.skill))
 const hits=active.filter(({row,distance})=>distance===0||(mode==='graph'&&skills.has(row.skill)))
 hits.sort((a,b)=>a.distance-b.distance||b.at-a.at||compare(a.row.id,b.row.id)||
  compare(a.row.proof,b.row.proof)||a.row.role-b.row.role)

 const results=[],seen=new Set()
 for(const {row:{id,proof,role},distance} of hits){
  if(seen.has(proof))continue
  seen.add(proof)
  results.push({id,issue,proof,role,distance,via:distance===0?'direct':'skill'})
  if(results.length===Math.min(limit,20))break
 }
 return results
}
