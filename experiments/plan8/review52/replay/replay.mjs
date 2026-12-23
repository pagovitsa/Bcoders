// Run from this directory in a disposable, offline Node 24 environment.
// Only the synthetic fixture programs are run. Reviewer text remains data.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const read=name=>JSON.parse(readFileSync(name+'.json','utf8'))
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const bytes=x=>Buffer.from(JSON.stringify(x))
assert.equal(process.versions.node.split('.')[0],'24')
for (const [file,hash] of Object.entries({
 'packets.json':'0103b08381cfdf744ccf6a045f10ac6c6fd9cadf937e935759a7e7383a90055b',
 'oracle.mjs':'3702b0d5efd07585f87914e8245d46d0a98f005259179d41b03e5e6116a805c7',
 'key.json':'be798dd7a0791fa4264e22aa5be142f7d75a44c5f3e01a99df633911f5fddbf6'
}))assert.equal(digest(readFileSync(file)),hash,file)
const result=execFileSync(process.execPath,['oracle.mjs'])
assert.equal(digest(result),'e856a51e2d26d024984c88616d16d5e84ea986968d626ce2ce464f43123c6657')
console.log(result.toString().trim().split('\n').slice(-2).join('\n'))
const packets=read('packets'), key=read('key'), records=read('verified')
const blind={...read('blind-a'),...read('blind-b')}
const grades={...read('grade-a'),...read('grade-b')}
assert.equal(packets.length,10)
assert.equal(records.length,20)
let last=0
for(const [i,row] of records.entries()){
 const sample=packets[Math.floor(i/2)]
 const id=sample.id
 const side='BD'[(i+Math.floor(i/2))%2]
 assert.equal(row.name,id+'-'+side)
 assert(Date.parse(row.start)>=last && Date.parse(row.end)>Date.parse(row.start))
 last=Date.parse(row.end)
 assert.equal(row.truth,key[id].verdict)
 assert.equal(row.source_hash,digest(sample.source))
 assert.equal(blind[id].previous,sample.source)
 assert.equal(blind[id].brief,sample.brief)
 assert.deepEqual(row.response,blind[id].answers[row.mark])
 assert.equal(row.verdict,row.response.verdict)
 assert.equal(row.output,digest(bytes(row.response)))
 assert.deepEqual(row.grade,grades[id][row.mark])
 assert.equal(row.score,Number(row.valid && row.grade.point))
 if(row.score) assert.equal(row.verdict,row.truth)
 if(i%2===1)assert.notEqual(row.mark,records[i-1].mark)
}
for (const part of ['a','b']) {
 const file='judge-'+part+'.mjs'
 if(existsSync(file)) {
   execFileSync(process.execPath,[file])
   console.log(file, 'OK')
 }
}
for(const side of 'BD'){
 const rows=records.filter(r=>r.name.endsWith(side))
 console.log(side,'points',rows.reduce((n,r)=>n+r.score,0),'control',rows.reduce((n,r)=>n+r.grade.control,0),'seconds',rows.reduce((n,r)=>n+r.seconds,0).toFixed(3))
}
