// Run from the canonical LF checkout. Role labels are pseudonyms, not signatures.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {profile,assess} from '../../office/development.mjs'

const read=f=>readFileSync(new URL(f,import.meta.url))
const json=f=>JSON.parse(read(f+'.json'))
const sha=x=>createHash('sha256').update(x).digest('hex')
const files=(...names)=>sha(JSON.stringify(names.map(f=>[f,sha(read(f))])))
const receipt=(name,expected)=>{
 const r=json(name)
 assert(r.built&&r.hidden.completed)
 for(const [key,n] of [['quality',expected],['innovation',3]]){
  const group=r.hidden[key], values=Object.values(group.cases)
  assert.equal(values.length,n)
  assert(values.every(v=>typeof v==='boolean'))
  assert.equal(group.total,n)
  assert.equal(group.passed,values.filter(Boolean).length)
 }
 return r
}
const recovery=json('recovery')
function recovered(name){
 const rows=recovery[name]
 assert.deepEqual(rows.map(x=>x.width),[320,768,1280])
 for(const row of rows){
  assert(row.storageFailure&&row.expected===2)
  assert.equal(row.passed,row.observed===row.expected)
 }
 return rows.filter(x=>x.passed).length
}
function pair(base,test,transfer){
 const doc=transfer?'TRANSFER.md':'PROTOCOL.md'
 const required=transfer?15:21
 const judge=transfer?'transfer.py':'judge.py'
 const control=receipt(transfer?'control-transfer':'control',required)
 assert.equal(control.hidden.quality.passed,0)
 const extra=receipt('mutant',15)
 for(const width of [320,768,1280]){
  const c=extra.hidden.quality.cases
  assert(c[width+'_basic']&&!c[width+'_cross']&&!c[width+'_fault'])
 }
 assert.equal(extra.qa,39)
 const criteria=files('judge.py','compile.mjs','benchmark.py',...(transfer?['transfer.py','negative.py']:['recovery.py']))
 const budget=sha(JSON.stringify(['gpt-6.3-astra','ultra',12288,1,1,[320,768,1280],criteria,sha(read(doc))]))
 function arm(name){
  const source=read(name+'.tsx'),r=receipt(name,required)
  assert.equal(sha(source),r.source)
  assert.equal(source.length,r.bytes)
  assert(r.bytes<=12288&&r.qa===39&&r.review===4)
  return {author:sha('author/'+name),artifact:r.digest,source:r.source,budget,quality:r.hidden.quality.passed,
   innovation:r.hidden.innovation.passed}
 }
 return {project:sha(read(doc)),domain:sha(transfer?'agenda':'containers'),criteria,judge:sha('independent/'+judge),
  required,optional:3,hidden:true,transfer,controlDetected:true,
  evidence:files(base+'.json',test+'.json',...(transfer?['control-transfer.json','mutant.json']:['control.json','recovery.json'])),
  baseline:arm(base),candidate:arm(test),
  ...(!transfer?{recovery:{total:3,baseline:recovered(base),candidate:recovered(test)}}:{})}
}
const out={}
for(const [issue,a,b] of [['persistence','cedar','swift'],['interaction','pine','dove']]){
 const guide=profile(issue)
 assert(read('PROTOCOL.md').toString().includes(guide.instruction))
 out[issue]={role:27,guide:guide.digest,pairs:[pair('olive',a,false),pair('owl',b,true)]}
 const result=assess(issue,out[issue])
 console.error(issue,result)
 assert.equal(result.status,'rejected')
}
console.log(JSON.stringify(out,null,2))
