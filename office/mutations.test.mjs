import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import {qualify} from './mutations.mjs'

test('the frozen office cases and equivalent controls are reproducible',async()=>{
 const report=await qualify()
 assert.match(report.fingerprint,/^[a-f0-9]{64}$/)
 assert.deepEqual(report,{passed:true,killed:10,total:10,controls:2,survivors:[],fingerprint:report.fingerprint})
 assert.deepEqual(await qualify(),report)
})

test('a stale test suite is never evaluated',async t=>{
 const read=fs.readFile
 t.mock.method(fs,'readFile',async(path,...args)=>{
  const contents=await read(path,...args)
  return path.pathname.endsWith('/selection.test.mjs')?contents+'\n// drift':contents
 })
 const execute=t.mock.method(vm,'runInNewContext',()=>assert.fail('stale code'))
 const report=await qualify()
 assert.equal(report.passed,false)
 assert.equal(execute.mock.callCount(),0)
})

test('a vacuous evaluator leaves every fault alive',async t=>{
 t.mock.method(vm,'runInNewContext',()=>true)
 const report=await qualify()
 assert.equal(report.passed,false)
 assert.equal(report.killed,0)
 assert.equal(report.survivors.length,report.total)
 assert.equal(new Set(report.survivors).size,report.total)
})

test('an equivalent rejected by the suite blocks qualification',async t=>{
 const execute=vm.runInNewContext
 t.mock.method(vm,'runInNewContext',(code,...args)=>{
  if(code.includes('delta<=gain'))assert.fail('false positive')
  return execute(code,...args)
 })
 const report=await qualify()
 assert.equal(report.passed,false)
 assert.equal(report.killed,0)
})

test('a harness exception is never counted as a detected fault',async t=>{
 const execute=vm.runInNewContext
 t.mock.method(vm,'runInNewContext',(code,...args)=>{
  if(code.includes('evidence.length<2'))throw Error('interrupted')
  return execute(code,...args)
 })
 const report=await qualify()
 assert.equal(report.passed,false)
 assert.equal(report.killed,0)
})
