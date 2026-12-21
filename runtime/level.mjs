import {readFileSync} from 'node:fs'
import {revision} from './db.mjs'
export function evidence(result){
 if(result.suite!=='local'||result.revision!==revision||result.tests?.length!==24||
    !result.environment||!result.path||!result.boot||result.installations?.length!==2||
    !result.installations.every(entry=>entry.startsWith(revision+' ')))return null
 const valid=(r,i)=>r.id==='T'+String(i+1).padStart(2,'0')&&r.command&&r.expected&&r.observed&&
    r.evidence===result.path+'#'+r.id&&Date.parse(r.ended)>=Date.parse(r.started)&&r.batchSeconds>0&&r.exit===0
 if(!valid(result.tests[0],0)||result.tests[0].status!=='PASS')return null
 return result.level==='L1'&&result.tests.every((row,i)=>valid(row,i)&&
   (i===11&&row.status==='BLOCKED'||row.status==='PASS'))?'L1':'L0'
}
export function level(){
 try{
  const result=JSON.parse(readFileSync('/etc/bcoders/verified.json','utf8'))
  const level=evidence(result)
  if(level)return level
 }catch{}
 return 'Μη επαληθευμένη εγκατάσταση'
}
