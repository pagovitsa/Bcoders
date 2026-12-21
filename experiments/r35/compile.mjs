// Operator-only isolated QA run. No imports from the submitted application in this process.
import {readFileSync} from 'node:fs'
import {call,hash} from '/opt/bcoders/current/runtime/rpc.mjs'
import {proposal} from '/opt/bcoders/office/pro/protocol.mjs'
import {inspectZip} from '/opt/bcoders/office/quality.mjs'
const source=readFileSync(0,'utf8')
if(Buffer.byteLength(source)>12288||proposal(JSON.stringify({source}))!==source)throw Error('brief')
const checks=process.argv[2]==='transfer'?[
 {id:'pick',action:'text',value:'Καμία'},{id:'beta',action:'click'},{id:'pick',action:'text',value:'Βήτα'},
 {id:'undo',action:'keyboard'},{id:'pick',action:'text',value:'Καμία'},
 {id:'alpha',action:'click'},{id:'pick',action:'text',value:'Άλφα'},
 {id:'pick',action:'reload'},{id:'pick',action:'text',value:'Άλφα'}]:[
 {id:'stock',action:'text',value:'4'},{id:'take',action:'click'},{id:'stock',action:'text',value:'3'},
 {id:'undo',action:'keyboard'},{id:'stock',action:'text',value:'4'},
 {id:'give',action:'click'},{id:'stock',action:'text',value:'5'},
 {id:'stock',action:'reload'},{id:'stock',action:'text',value:'5'}]
const start=performance.now()
const result=await call('build',{source,fixture:'office'})
const out={source:hash(source),bytes:Buffer.byteLength(source),built:result.ok===true}
if(result.ok){
 const archive=Buffer.from(result.artifact,'base64')
 const qa=await inspectZip(archive,result.hash,hash(source),checks)
 Object.assign(out,{digest:result.hash,qa:qa.qa||0,review:qa.review||0,failure:qa.failure,
  desktop:qa.images?.[0].toString('base64'),mobile:qa.images?.[1].toString('base64'),zip:result.artifact})
}
out.elapsedMs=Math.round(performance.now()-start)
console.log(JSON.stringify(out))
