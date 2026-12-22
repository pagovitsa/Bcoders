import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {qualify} from './mutations.mjs'

const inputs=['manager.mjs','operations.mjs','reconcile.mjs','operator-lock.mjs','../current/runtime/permit.mjs','../current/runtime/active.mjs','quality.mjs','qa/worker.py','registry.json','procedures.mjs','company.mjs',
 'selection.mjs','selection.test.mjs','mutations.mjs','evidence.mjs','panel.mjs','pro/office.mjs',
 'pro/gate.mjs','pro/runner.mjs','pro/policy.mjs','pro/turn.mjs','pro/protocol.mjs','pro/config.toml',
 'schema.sql','evolution.mjs','recall.mjs','development.mjs','studies.json','../current/runtime/worker.py','../current/runtime/policy.toml','../current/runtime/revision','../current/runtime/policy.mjs','../current/runtime/roles.json']
export function manifest(){
 const h=createHash('sha256')
 for(const name of inputs){
  const file=readFileSync(new URL(name,import.meta.url))
  h.update(name+'|'+file.length+'|').update(file)
 }
 return h.digest('hex')
}
export const release=manifest()
const mutation=await qualify()
export function qualified(){
 try{return mutation.passed&&release===manifest()}catch{return false}
}
// A delivery without the new stamp is an archive, never a current certificate.
// Hash the evidence as stored (Postgres canonical jsonb), independent of JS key order.
export async function certify(c,id,edition,attempt){
 if(!qualified())throw Error('qualification')
 const result=await c.query(`INSERT INTO office_certificates(job,edition,release,suite,attempt,digest,evidence_hash,plan_hash,checks)
  SELECT id,$2,$3,$4,$5::uuid,digest,sha256(convert_to(evidence::text,'UTF8')),
   (SELECT sha256(convert_to((context->'plan')::text,'UTF8')) FROM office_jobs WHERE id=$1),$6 FROM office_deliveries
  WHERE id=$1 AND encode(sha256(archive),'hex')=digest AND evidence->>'edition'=$2
  AND evidence#>>'{binding,attempt}'=$5::uuid::text AND evidence#>>'{binding,artifact}'=digest
  AND evidence#>>'{binding,source}'=evidence->>'sourceHash'`,
 [id,edition,release,mutation.fingerprint,attempt,mutation])
 if(result.rowCount!==1)throw Error('unbound-certificate')
}
export const parameters=edition=>[edition,release,mutation.fingerprint,qualified()]
// A historical download must still satisfy its original certificate, including revocations.
const historical=`FROM office_deliveries d JOIN office_certificates c ON c.job=d.id
 JOIN LATERAL office_validity(c.edition,c.release,c.suite,true) v ON v.id=d.id AND v.kind='current'
 WHERE c.edition<>$1`
export async function archives(c,edition){
 return (await c.query(`SELECT d.id,d.title,d.digest,c.edition ${historical} ORDER BY d.created DESC LIMIT 100`,[edition])).rows
}
export async function archive(c,edition,id){
 return (await c.query(`SELECT d.archive,d.digest ${historical} AND d.id=$2`,[edition,id])).rows[0]
}
export async function assurance(c,edition,version){
 const passed=qualified()
 const {rows:[counts]}=await c.query(`SELECT count(*) FILTER(WHERE kind='current')::int AS current,
  count(*) FILTER(WHERE kind='legacy')::int AS legacy,count(*) FILTER(WHERE kind='stale')::int AS stale
  ,coalesce(array_agg(id) FILTER(WHERE kind='stale'),'{}') AS excluded
  FROM office_validity($1,$2,$3,$4)`,[edition,release,mutation.fingerprint,passed])
 return {...counts,version,passed,fingerprint:release,killed:mutation.killed,total:mutation.total,controls:mutation.controls}
}
export async function validity(c,id,edition){
 const {rows:[row]}=await c.query('SELECT kind FROM office_validity($1,$2,$3,$4) WHERE id=$5',
  [...parameters(edition),id])
 return row?.kind
}
