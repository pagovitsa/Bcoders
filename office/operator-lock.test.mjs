import assert from 'node:assert/strict'
import {test} from 'node:test'
import {closeSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {lockIdleCLI} from './operator-lock.mjs'

test('operator requires exclusive flock and an inactive recorded process group',async()=>{
 const home=mkdtempSync(tmpdir()+'/office-lock-')+'/'
 const acquire=()=>lockIdleCLI(home)
 const marker=home+'active-group'
 try{
  assert.throws(acquire,/ENOENT/)
  writeFileSync(home+'cli.lock','',{mode:0o600})
  const fd=acquire()
  try{assert.throws(acquire,/blocked/)}finally{closeSync(fd)}
  writeFileSync(marker,'invalid',{mode:0o600})
  assert.throws(acquire,/blocked/)
  const child=spawn(process.execPath,['-e','process.stdin.resume()'],{detached:true})
  await once(child,'spawn')
  const exited=once(child,'exit')
  try{
   writeFileSync(marker,String(child.pid))
   assert.throws(acquire,/blocked/)
  }finally{child.stdin.end();await exited}
  closeSync(acquire())
  assert.equal(readFileSync(marker,'utf8'),String(child.pid))
 }finally{rmSync(home,{recursive:true})}
})
