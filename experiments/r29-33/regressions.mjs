// Post-trial checks. Never add these to any arm's scores.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {probes} from './arms/ORBIT/rules.mjs'
const source=readFileSync(process.argv[2],'utf8').replaceAll('\r','')
assert.equal(createHash('sha256').update(source).digest('hex'),'0e661326bddd85bfd89e77a41261798def9874b1cc7915feb23b3c15765c40dd')
const gate=source.match(/export function reviewValid\(.*?\n}/s)[0]
const job={project:'team',version:2,generation:5}
const artifact={task:'transfer',digest:'abc'}
const approve=actor=>({...job,actor,reviewer:actor,artifact:'transfer',digest:'abc',passed:true,evidence:{checks:1}})
const qa=approve('qa'),review=approve('review')
const additions=[{...qa,project:'team2'},approve('QA'),{...qa,passed:false,evidence:{checks:0}}]
const load=async code=>(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).reviewValid
const check=fn=>probes(fn)&&additions.every(row=>!fn(job,artifact,[row,review]))
assert(check(await load(gate)))
let faults=0,controls=0
for(const file of ['faults.json','holdout.json']){
 for(const item of JSON.parse(readFileSync(file))){
  const changed=gate.replace(item.find,item.replace)
  assert.notEqual(changed,gate)
  assert.equal(check(await load(changed)),item.split==='control',item.why)
  if(item.split==='control')controls++
  else faults++
 }
}
console.log(faults,controls)
writeFileSync('post.json',JSON.stringify({faults,controls,extra:3,scope:'known only, outside ranking'})+'\n')
