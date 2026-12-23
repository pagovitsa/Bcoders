// Run from the checkout with a staged office or use the bundled office from the offline kit.
import {mkdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const [office,image,dest,only]=process.argv.slice(2)
if(!office||!/^sha256:[a-f0-9]{64}$/.test(image)||!dest || (only&&!/^H(0[1-9]|10)$/.test(only)))
  throw Error('node replay.mjs STAGED_OFFICE IMAGE_ID NEW_DIRECTORY [H01...H10]')
const {autoReview}=await import(pathToFileURL(resolve(office,'autotest/index.mjs')))
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const packets=read('packets.json')
const reference=read('references.json')
const records=read('verified.json')
const seen=new Set()
mkdirSync(dest,{mode:0o700})
for(const {name,response,observed} of records) {
  assert(/^H(0[1-9]|10)-[BD]$/.test(name) && !seen.has(name))
  const id=name.slice(0,3)
  if(only && only!==id)continue
  const sample=packets.find(p=>p.id===id)
  assert.equal(typeof reference[id],'string')
  const result=await autoReview(sample, async()=>response,{
    image,directory:join(dest,name),reference:reference[id]})
  // Fresh request UUIDs and a locally imported image have different identities.
  const comparable=({bundleHash,image,...rest})=>rest
  assert.deepEqual(comparable(result),comparable(observed),name)
  console.log(name,result.classification,result.reason)
  seen.add(name)
}
assert.equal(seen.size,only?2:20)
console.log('Verified',seen.size)
