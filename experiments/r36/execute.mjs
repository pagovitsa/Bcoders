// Run one untrusted module per process inside a disposable OS sandbox. No answer key.
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'
const inputs=JSON.parse(readFileSync(0,'utf8'))
const program=readFileSync('out/submission.js','utf8')
const script=new Script(`
 const exports = {}
 ${program}
 const freeze = o=>{
  if(o&&typeof o==='object'){
   Object.values(o).forEach(freeze)
   Object.freeze(o)
  }
  return o
 }
 JSON.stringify(JSON.parse(data).map(x=>{
  try{
   const value=exports.decide(freeze(x))
   return typeof value==='string' && value.length<=100 ? value : '#invalid'
  }catch{return '#exception'}
 }))
`)
const result=script.runInNewContext({data:JSON.stringify(inputs)},{
 timeout:1500,contextCodeGeneration:{strings:false,wasm:false}})
process.stdout.write(result)
