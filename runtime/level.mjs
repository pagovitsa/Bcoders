import {readFileSync} from 'node:fs'
import {revision} from './db.mjs'
export function level(){
 try{
  const result=JSON.parse(readFileSync('/etc/bcoders/verified.json','utf8'))
  if(result.revision===revision&&result.tests?.length===24&&result.tests[0].status==='PASS'){
    return result.tests.every((row,i)=>row.id==='T'+String(i+1).padStart(2,'0')&&(i===11&&row.status==='BLOCKED'||row.status==='PASS'))?'L1':'L0'
  }
 }catch{}
 return 'Μη επαληθευμένη εγκατάσταση'
}
