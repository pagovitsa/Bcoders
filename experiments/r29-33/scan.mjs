import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const path=process.env.HOME+'/.100x/pkg/lib/eval/blind.mjs'
const digest=buf=>createHash('sha256').update(buf).digest('hex')
assert.equal(digest(readFileSync(path)),'d181522402ee050b0b25d9e422a8ff754d7aaf79c25e253f7b6773077905727d')
const {leakPatterns,scanForLeaks}=await import(path)
const report={key:digest(readFileSync('blind-map.json')),panels:{}}
for(const who of ['north','south','west']){
 const dir='blind/'+who+'/'
 const scan=scanForLeaks(dir,leakPatterns(['EAST','LAKE','REED']))
 const hashes=Object.fromEntries([...('ABCDEFGHIJKLMN')].map(k=>[k,digest(readFileSync(dir+k+'.jpg'))]))
 const pairs=JSON.parse(readFileSync(dir+'pairs.json'))
 console.log(who,scan.scanned,scan.binary,scan.hits.length,scan.unscanned.length)
 assert.deepEqual(scan.hits,[])
 assert.deepEqual(scan.unscanned,[])
 report.panels[who]={scan,hashes,pairs}
}
writeFileSync('seal.json',JSON.stringify(report,null,2)+'\n')
