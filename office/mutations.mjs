import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs/promises'
import vm from 'node:vm'

// Only reviewed, immutable HQ files. A VM context limits time, it is not a security boundary.
const sha256=text=>createHash('sha256').update(text).digest('hex')
const pins={
 'selection.mjs':'263c0e92dbe2e26fa5b7a3d1b891d89a5e84ba775b3d7cc4199d90d9aa4ec210',
 'selection.test.mjs':'c9c9e8f865bfc91ba54073c3ac0de3abca4307aeb76c22845f579841e0116362',
}
const faults=[
 ['pair-count','evidence.length!==2','evidence.length<2'],
 ['missing-attempt','evidence.some(e=>!e?.attempt)','false'],
 ['duplicate-attempt','evidence[0].attempt===evidence[1].attempt','false'],
 ['ineligible','evidence.filter(e=>e.eligible)','evidence'],
 ['no-winner','return {hold:','return {winner:'],
 ['threshold','gain>=delta','gain>delta'],
 ['ignore-bonus','best-e.benefit<=epsilon','true'],
 ['size','a.bytes-b.bytes','b.bytes-a.bytes'],
 ['digest','a.source.localeCompare(b.source)','b.source.localeCompare(a.source)'],
 ['position','winner:winner.source','winner:evidence[0].source'],
]
const equivalents=[
 ['reversed-comparison','gain>=delta','delta<=gain'],
 ['explicit-boolean','e=>e.eligible','e=>Boolean(e.eligible)'],
]

function change(source,find,replace){
 const parts=source.split(find)
 if(parts.length!==2||find===replace)throw Error('mutation-anchor')
 return parts.join(replace)
}

function selectionSuite(tests){
 const body=change(change(tests,"import assert from 'node:assert/strict'",""),"import {compare} from './selection.mjs'","")
 // A correct explanation alone does not establish that the right candidate was selected.
 return body+`
 assert.equal(compare([tiny,a]).winner,a.source)
 assert.equal(compare([a,{...b,benefit:0}]).winner,a.source)
 const held=compare([{...a,eligible:false},tiny])
 assert.ok(held.hold)
 assert.equal(held.winner,undefined)
 `
}

function accepts(code,suite){
 try{
  vm.runInNewContext(`"use strict"\n${code.replaceAll('export ','')}\n${suite}`,{assert},
   {timeout:250,contextCodeGeneration:{strings:false,wasm:false}})
  return true
 }catch(error){
  if(error instanceof assert.AssertionError)return false
  throw error
 }
}

export async function qualify(){
 const result={passed:false,killed:0,total:faults.length,controls:0,survivors:[],fingerprint:''}
 try{
  const files={}
  for(const name of ['mutations.mjs',...Object.keys(pins)]){
   const path=new URL(name,import.meta.url)
   const stat=await fs.lstat(path)
   if(!stat.isFile()||stat.size>65536)throw Error('mutation-input')
   files[name]=(await fs.readFile(path,'utf8')).replaceAll('\r\n','\n')
  }
  result.fingerprint=sha256(JSON.stringify(files))
  for(const [name,digest] of Object.entries(pins)){
   if(sha256(files[name])!==digest)throw Error('stale-input')
  }
  const source=files['selection.mjs']
  const suite=selectionSuite(files['selection.test.mjs'])
  if(!accepts(source,suite))throw Error('baseline')
  for(const [,find,replace] of equivalents){
   if(!accepts(change(source,find,replace),suite))throw Error('false-alarm')
   result.controls++
  }
  for(const [id,find,replace] of faults){
   if(accepts(change(source,find,replace),suite))result.survivors.push(id)
   else result.killed++
  }
  result.passed=result.killed===result.total && result.controls===equivalents.length
 }catch{
  result.passed=false
 }
 return result
}
