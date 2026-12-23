import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {contractFor} from '../pro/office.mjs'
import {autoReview,replay,runReview} from './index.mjs'
import {classify} from './verify.mjs'
import {prepare,generate} from './review.mjs'
import {isolated} from './sandbox.mjs'

const source='export function solve({n}) {return n === 4 ? 1 : n * 2}'
const sample={brief:'Double n for integers from 0 to 10.',source}
const request=prepare(sample)
const answer={verdict:'repair',finding:'n=4 gives 1',anchor:'n === 4 ? 1',reproduce:'{"n":4}',expected:'8',
  predicted:'1',control:'{"input":{"n":3},"expected":6}'}
const trial=generate(request,answer)
const clean='export function solve({n}) {return n * 2}'
const reference="export function solve({n}) {return Number.isInteger(n) && n>=0 && n<=10 ? {kind:'ok',value:n*2} : {kind:'invalid'}}"
const normal=(actual,value=actual)=>({actual,reference:{kind:'ok',value}})
const control=normal(6)
test('bounded declarative JSON, evidence and strict control input',()=>{
  assert.equal(trial.primary.input.n,4)
  for(const delta of [{control:'{"input":{"n":4},"expected":6}'},{control:'{"input":{},"expected":6,"extra":1}'},
    {reproduce:'console.log(4)'},{control:'null'},{reproduce:'[]'},{reproduce:'{"n":1e309}'},
    {anchor:'not present'},{expected:'1 '},{expected:'1.0'},{reproduce:'{"n":0.1}'},
    {predicted:'{"a":1,"b":2}',expected:'{"b":2,"a":1}'},{predicted:' '.repeat(17000)+'1'}])
    assert.throws(()=>generate(request,{...answer,...delta}))
  assert.throws(()=>generate({...request,previous:clean},answer))
  for(const delta of [{testFormat:'other'},{allowPolish:true}])
    assert.throws(()=>contractFor({...request,goal:JSON.stringify({...JSON.parse(request.goal),...delta})}))
})
test('untrusted response text is data and cannot configure execution',async()=>{
  let prompt
  const contract=contractFor(request)
  await assert.rejects(contract.readTurn({end:p=>{prompt=p},next:async()=>null},request.goal,{}))
  assert.match(prompt,/αυτόματες δοκιμές solve/)
  assert.equal(JSON.parse(prompt.split('\n').at(-1)).previous,source)
  assert.throws(()=>generate(request,{...answer,command:'arbitrary'}))
  assert.throws(()=>isolated('latest',source,{}),/invalid-target/)
})
test('independent agreement, ambiguity, invalid input and failed control are distinct',()=>{
  const status=(p,c=control)=>classify(trial,p,c).classification
  assert.equal(status(normal(1,8)),'confirmed')
  assert.equal(status(normal(1)),'false_alarm')
  assert.equal(status({actual:1,reference:{kind:'ambiguous',choices:[1,8]}}),'ambiguous')
  assert.equal(status({actual:3,reference:{kind:'ambiguous',choices:[1,8]}}),'inconclusive')
  assert.equal(status({actual:1}),'inconclusive')
  assert.equal(status({reference:{kind:'invalid'}}),'inconclusive')
  assert.equal(status(normal(1,8),normal(9)),'inconclusive')
  assert.equal(status(normal(1,8),normal(6,9)),'inconclusive')
  assert.throws(()=>status({actual:1,reference:{kind:'ambiguous',choices:[1,1]}}))
})

const integration=process.env.BCODERS_TEST_IMAGE
if(integration){
  const image=integration
  test('real isolated execution, saved test, replay, all statuses and refusal on drift',async t=>{
    const temp=mkdtempSync(join(tmpdir(),'autotest-'))
    t.after(()=>rmSync(temp,{recursive:true,force:true}))
    const directory=join(temp,'red')
    const result=await autoReview(sample,async req=>{
      assert(!req.goal.includes(reference))
      return answer
    },{directory,image,reference})
    assert.equal(result.classification,'confirmed')
    assert.deepEqual(result.primary,normal(1,8))
    assert(replay(directory,image).consistent)
    const file=join(directory,'case.test.json')
    const old=JSON.parse(readFileSync(file))
    old.primary.input.n=1
    writeFileSync(file,JSON.stringify(old))
    assert.throws(()=>replay(directory,image),/input-drift/)
    assert.throws(()=>runReview({request,answer},{directory,image,reference}),/EEXIST/)
    const check=(name,response,ref,program=sample)=>{
      const r=runReview({request:prepare(program),answer:response},{directory:join(temp,name),image,reference:ref})
      assert.equal(r.classification,name)
      return r
    }
    const ok={...sample,source:clean}
    check('no_finding',{...answer,verdict:'pass',predicted:'8',anchor:'return n * 2'},reference,ok)
    check('false_alarm',{...answer,expected:'9',predicted:'8',anchor:'return n * 2'},reference,ok)
    check('ambiguous',{...answer,verdict:'hold',expected:'null'},
      "export function solve({n}) {return n===4?{kind:'ambiguous',choices:[1,8]}:{kind:'ok',value:n*2}}")
    assert.equal(check('inconclusive',answer,null).reason,'missing-reference')
    assert.equal(runReview({request,answer:{...answer,control:'x'}},{directory:join(temp,'invalid'),image,reference}).reason,'invalid-test')
  })
  test('non-root worker with no runtime file permission, no imports from the host or environment leakage',()=>{
    const probe='export function solve() { return [process.getuid(),process.permission.has("fs.read"),process.permission.has("fs.write"),process.permission.has("child"),Boolean(process.env.OPENAI_API_KEY)] }'
    assert.deepEqual(isolated(image,probe,{}),[65534,false,false,false,false])
    assert.throws(()=>isolated(image,'export function solve() {throw Error("synthetic")}',{}),/program-error/)
    assert.throws(()=>isolated(image,'export function solve() {return "a".repeat(20000)}',{}),/program-error/)
    assert.throws(()=>isolated(image,'export function solve() {return new Promise(r=>setTimeout(r,15000))}',{}),/timeout/)
  })
}
