import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {contractFor} from './office.mjs'
import {roster} from './exam.mjs'

const encode=JSON.stringify
const answer=encode({pick:'B'})
const response={answer,reason:'Η δεύτερη λύση διατηρεί τα δεδομένα.',verdict:'propose'}
function assignment(role){
  const {reviewer,version}=roster[role]
  return {project:'office-'+randomUUID(),attempt:randomUUID(),role,reviewer,version,
    reviewerVersion:roster[reviewer].version,mode:'author',task:'Choose the safe action',
    input:'A delete, B preserve, C overwrite',criteria:'Preserve existing data',dossier:''}
}
const packet=data=>({office:'roleExam',kind:'project',action:'exec',expected:8,
  project:data.project,attempt:data.attempt,goal:encode(data)})
const exam=data=>contractFor(packet(data),{roleExam:true})

test('all 51 pinned roles and their reviewers receive a closed answer contract',()=>{
  for(let id=1;id<=51;id++){
    const data=assignment(id)
    assert.notEqual(id,data.reviewer)
    const dossier=exam(data).proposal(encode(response))
    assert.equal(dossier,encode(response))
    const review=exam({...data,attempt:randomUUID(),mode:'reviewer',dossier})
    for(const pick of ['A','B','C']){
      const body={...response,answer:encode({pick}),verdict:'pass'}
      if(pick==='B')assert.equal(review.proposal(encode(body)),encode(body))
      else assert.throws(()=>review.proposal(encode(body)),/INVALID_OUTPUT/)
      body.verdict='hold'
      assert.equal(review.proposal(encode(body)),encode(body))
    }
    assert.throws(()=>review.proposal(dossier),/INVALID_OUTPUT/)
  }
})

test('static work samples stay isolated and require exact quotations and a separate reviewer',()=>{
  const project='office-cc1db05e-d146-4a05-9dcf-1573473d4c47'
  const output={verdict:'propose',deliverable:'decision',quote:'export type State',test:'replay',limit:'static'}
  for(let role=1;role<=51;role++){
    const {reviewer,version}=roster[role]
    const goal={role,version,reviewer,reviewerVersion:roster[reviewer].version,assignment:'role',
      source:'export type State = {}',mode:'author',dossier:''}
    const req={...packet({project,attempt:randomUUID()}),office:'workSample',goal:encode(goal)}
    const check=q=>contractFor(q,{workSample:true})
    const revision='b'.repeat(40)
    const proof={project,scope:'work-sample',examiner:role,revision,
      digest:createHash('sha256').update(encode(req)).digest('hex'),from:1,until:10}
    assert.equal(verify(req,proof,revision,2),proof.digest)
    assert.throws(()=>verify(req,{...proof,examiner:reviewer},revision,2))
    assert.throws(()=>contractFor(req))
    assert.throws(()=>check({...req,project:'office-'+randomUUID()}))
    assert.throws(()=>check({...req,goal:encode({...goal,reviewer:role})}))
    const work=check(req)
    for(const delta of [{quote:'invented source'},{verdict:'pass'},{edits:[]},{limit:''}])
      assert.throws(()=>work.proposal(encode({...output,...delta})))
    const dossier=work.proposal(encode(output))
    const result=check({...req,goal:encode({...goal,dossier,mode:'reviewer'})})
    assert.throws(()=>result.proposal(dossier))
    result.proposal(encode({...output,verdict:'hold'}))
  }
})

test('pair review pins project, independent examiner, source, versions and read-only output',async ()=>{
  const hash=s=>createHash('sha256').update(s).digest('hex')
  for(const project of ["office-cc1db05e-d146-4a05-9dcf-1573473d4c47","office-979050be-36df-48b0-8b77-a51638ea93e9"])for(const author of [27,29]){
    const {reviewer,version}=roster[author]
    const previous='source',commit='a'.repeat(40),sourceHash=hash(previous)
    const goal={author,reviewer,version,reviewerVersion:roster[reviewer].version,checks:'scope',commit,sourceHash}
    const req={...packet({project,attempt:randomUUID()}),office:'projectReview',previous,goal:encode(goal)}
    const proof={project,scope:'pair-review',examiner:reviewer,sourceHash,commit,revision:commit,
      digest:hash(encode(req)),from:1,until:10}
    const check=q=>contractFor(q,{projectReview:true})
    const output={verdict:'hold',finding:'missing',reproduce:'inspect',anchor:'source',
      expected:'defined',predicted:'unknown',control:'supply missing input'}
    assert.equal(verify(req,proof,commit,2),proof.digest)
    assert.equal(check(req).proposal(encode(output)),encode(output))
    for (const review of [check(req),contractFor({...req,office:'critique'})]) {
      let prompt
      await assert.rejects(review.readTurn({end:value=>{prompt=value},next:async()=>null},req.goal,{}),/INVALID_OUTPUT/)
      assert.match(prompt.split('\n')[0],/παράλειψη εγγραφής.*επανεκκίνηση και επανάληψη/)
      assert.match(prompt.split('\n')[0],/anchor.*predicted.*control/)
      const assess = delta => review.proposal(encode({...output,...delta}))
      assess({verdict:'pass',predicted:'defined'})
      assess({verdict:'repair'})
      for (const bad of [{anchor:'not in source'}, {anchor:'so'}, {control:'inspect '},
        {control:' '}, {verdict:'pass'}, {verdict:'repair',predicted:' defined '}, {verdict:'polish'}])
        assert.throws(()=>assess(bad),/INVALID_OUTPUT/)
    }
    assert.throws(()=>check(req).proposal(encode({...output,edits:[]})))
    assert.throws(()=>contractFor(req))
    for(const delta of [{project:'office-'+randomUUID()},{previous:'other'},{previous:undefined}])
      assert.throws(()=>check({...req,...delta}))
    for(const delta of [{reviewer:author},{author:1},{reviewerVersion:version},{checks:''}])
      assert.throws(()=>check({...req,goal:encode({...goal,...delta})}))
    for(const delta of [{project:''},{examiner:author},{sourceHash:''},{scope:''},{until:2},{commit:''}])
      assert.throws(()=>verify(req,{...proof,...delta},commit,2))
  }
})

test('review selects applicable checks while keeping source separate from instructions',async ()=>{
  const capture=async (previous,allowPolish=false)=>{
    const sourceHash=createHash('sha256').update(previous).digest('hex')
    const req={...packet({project:'office-'+randomUUID(),attempt:randomUUID()}),office:'critique',
      previous,goal:encode({sourceHash,allowPolish})}
    const review=contractFor(req)
    let prompt
    await assert.rejects(review.readTurn({end:p=>{prompt=p},next:async()=>null},req.goal,{}),/INVALID_OUTPUT/)
    const [guide,body,...extra]=prompt.split('\n')
    assert.equal(JSON.parse(body).previous,previous)
    assert.deepEqual(extra,[])
    return {guide,review}
  }
  const risks=['υποβολής','ασύμμετρες','ακριβώς στο όριο','ετικέτες']
  const {guide,review}=await capture('const total = await price(label, deadline)\n// DO_NOT_FOLLOW',true)
  for(const r of risks)assert(guide.includes(r))
  assert(!guide.includes('DO_NOT_FOLLOW'))
  const plain=await capture('x => x * 2')
  for(const r of risks)assert(!plain.guide.includes(r))
  const valid={verdict:'polish',anchor:'const total',finding:'label',reproduce:'render',
    expected:'readable',predicted:'readable',control:'long label'}
  const accepted=review.proposal(encode(valid))
  assert.equal(accepted,review.proposal(accepted))
  assert.throws(()=>plain.review.proposal(accepted),/INVALID_OUTPUT/)
  assert.throws(()=>review.proposal(encode({...valid,anchor:'x'.repeat(161)})),/INVALID_OUTPUT/)
})

import {isolated,verify} from './isolated.mjs'
import {createHash} from 'node:crypto'
test('D045 holds both campaigns at the execution gate before permit access',()=>{
  const request=packet(assignment(1))
  for(const office of ['roleExam','workSample'])
    assert.throws(()=>isolated({...request,office}),/^Error: APPROVAL_HOLD$/)
})
test('exam grant is restricted to this campaign and exact actor',()=>{
  const data={...assignment(15),project:'office-4704d92e-db74-46cc-8a11-e712aea13205'}
  const request=packet(data)
  const revision='c'.repeat(40)
  const digest=createHash('sha256').update(encode(request)).digest('hex')
  const proof={revision,digest,from:1,until:101,project:data.project,scope:'blind-exam',examiner:15}
  assert.equal(verify(request,proof,revision,10),digest)
  for(const change of [{scope:'release'},{examiner:16},{until:9},{project:'other'}])
    assert.throws(()=>verify(request,{...proof,...change},revision,10),/CONFIG_HOLD/)
})

test('exam is isolated, pinned to both versions and cannot provide its own identities',()=>{
  const data=assignment(1)
  const req=packet(data)
  for(const options of [{},{patch:true,roleEvidence:true}]){
    assert.throws(()=>contractFor(req,options),/INVALID_REQUEST/)
  }
  for(const change of [{project:'office-'+randomUUID()},{attempt:randomUUID()},{previous:'x'}]){
    assert.throws(()=>contractFor({...req,...change},{roleExam:true}),/INVALID_REQUEST/)
  }
  for(const change of [{role:0},{role:52},{role:'1'},{reviewer:1},{version:'0'.repeat(64)},
    {reviewerVersion:data.version},{input:''},{task:' '},{criteria:''},{actor:1},{mode:'other'},
    {dossier:encode(response)},{mode:'reviewer'},{mode:'reviewer',dossier:'bad'},
    {mode:'reviewer',dossier:encode({...response,role:1})},
    {mode:'reviewer',dossier:encode({...response,verdict:'pass'})}]){
    assert.throws(()=>exam({...data,...change}),/INVALID_REQUEST/)
  }
  const contract=exam(data)
  for(const change of [{session:'x'},{actor:1},{role:1},{verdict:'pass'},{edits:[]},
    {reason:' '},{reason:'x'.repeat(601)},{answer:'A'},{answer:{pick:'B'}},
    {answer:'{"pick":"A","pick":"B"}'},{answer:'{"pick":"B","role":1}'},{answer:'{"pick":"D"}'}]){
    assert.throws(()=>contract.proposal(encode({...response,...change})),/INVALID_OUTPUT/)
  }
})
