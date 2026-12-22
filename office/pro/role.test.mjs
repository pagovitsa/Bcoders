import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {contractFor} from './office.mjs'
import {assignments} from './role.mjs'
import {verify} from './isolated.mjs'

const fixture='/study/fullstack/team/cancellation.json'
const packet=({project,attempt,...fields})=>({
  action:'exec',kind:'project',office:'roleEvidence',expected:8,project,attempt,
  goal:JSON.stringify({project,attempt,...fields})
})
const contract=data=>contractFor(packet(data),{roleEvidence:true})
const defaultProject='office-'+randomUUID()
function pair([id,role,reviewer,criteria],project=defaultProject) {
  const identity={project,id,role,reviewer,attempt:randomUUID(),mode:'author'}
  const author={...identity,criteria,evidence:'One cancellation',corroboration:'One seat restored',dossier:''}
  const result={...identity,verdict:'propose',finding:'Atomic transition',evidence:'One seat',risk:'Double update'}
  const review={...author,mode:'reviewer',attempt:randomUUID(),dossier:JSON.stringify(result)}
  return {author,result,review}
}

test('all cancellation dossiers use distinct author and reviewer attempts',()=>{
  assert.equal(assignments.length,14)
  if(existsSync(fixture))assert.deepEqual(assignments,JSON.parse(readFileSync(fixture,'utf8'))
    .map(({id,role,reviewer,criteria})=>[id,role,reviewer,criteria]))
  for(const task of assignments){
    const {author,result,review}=pair(task)
    assert.equal(contract(author).proposal(JSON.stringify(result)),review.dossier)
    const judge=contract(review)
    for(const verdict of ['pass','hold']){
      const output=JSON.stringify({...result,mode:'reviewer',attempt:review.attempt,verdict})
      assert.equal(judge.proposal(output),output)
    }
    assert.throws(()=>judge.proposal(review.dossier),/INVALID_OUTPUT/)
  }
})

test('dossier cannot authorize edits, self-review, substitutions or malformed inputs',()=>{
  const {author,result,review}=pair(assignments[0])
  for(const options of [{},{patch:true}]){
    assert.throws(()=>contractFor(packet(author),options),/INVALID_REQUEST/)
  }
  for(const change of [{reviewer:author.role},{role:51},{criteria:'new'},{id:'missing'},
    {allowed:[]},{dossier:'x'},{evidence:' '},{corroboration:''},{mode:'patch'}]){
    assert.throws(()=>contract({...author,...change}),/INVALID_REQUEST/)
  }
  for(const change of [{attempt:author.attempt},{dossier:''},{project:'office-'+randomUUID()},
    {dossier:JSON.stringify({...result,id:'other'})},{dossier:JSON.stringify({...result,edits:[]})}]){
    assert.throws(()=>contract({...review,...change}),/INVALID_REQUEST/)
  }
  for(const change of [{role:22},{attempt:randomUUID()},{id:'other'},{verdict:'pass'},
    {mode:'reviewer'},{edits:[]},{finding:' '},{risk:'x'.repeat(601)}]){
    assert.throws(()=>contract(author).proposal(JSON.stringify({...result,...change})),/INVALID_OUTPUT/)
  }
})

test('isolated permit pins exact role evidence request and expires',()=>{
  const {author,review}=pair(assignments[0])
  const request=packet(author)
  const digest=createHash('sha256').update(JSON.stringify(request)).digest('hex')
  const revision='a'.repeat(40)
  const proof={digest,revision,from:1,until:10}
  assert.equal(verify(request,proof,revision,1),digest)
  assert.throws(()=>verify(packet(review),proof,revision,2),/CONFIG_HOLD/)
  assert.throws(()=>verify(request,proof,revision,10),/CONFIG_HOLD/)
})

import {examination} from './assessment.mjs'
test('temporary examination binds project, actor, mode, digest and lifetime',()=>{
 const project='office-000eed8d-9437-499b-86e5-939974b64b92'
 const approved={flow:[15],screens:[16,39],access:[30,43],atomic:[33],interface:[40],privacy:[43],restore:[46]}
 for(const spec of assignments){
  const {author,review}=pair(spec,project)
  for(const item of [author,review]){
   const req=packet(item)
   contract(item)
   const actor=item.mode==='author'?item.role:item.reviewer
   const proof={project,scope:'cancellation-exam',examiner:actor,from:1,until:101,revision:'v',
     digest:createHash('sha256').update(JSON.stringify(req)).digest('hex')}
   const check=(patch={},now=1)=>examination(req,{...proof,...patch},actor,'v',now)
   assert.equal(check(),approved[item.id]?.includes(actor)??false)
   const revision='b'.repeat(40)
   const signed={...proof,revision}
   if(check()){
    assert.equal(verify(req,signed,revision,2),proof.digest)
    assert.throws(()=>verify(req,{...signed,scope:undefined},revision,2),/CONFIG_HOLD/)
   }else assert.throws(()=>verify(req,signed,revision,2),/CONFIG_HOLD/)
   for(const patch of [{scope:'release'},{examiner:1},{digest:'x'},{project:'wrong'},{revision:'other'},{until:600002}])
    assert.equal(check(patch),false)
   assert.equal(check({},101),false)
   assert.equal(examination({...req,office:'projectPatch'},proof,actor,'v',2),false)
  }
 }
})
