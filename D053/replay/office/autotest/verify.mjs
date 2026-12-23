import {isDeepStrictEqual as same} from 'node:util'
import {repeat} from './sandbox.mjs'
import {hash,generate} from './review.mjs'

function checkRef(ref) {
  if(ref?.kind==='ok' && Object.hasOwn(ref,'value'))return
  if(ref?.kind==='invalid')return
  if(ref?.kind==='ambiguous' && Array.isArray(ref.choices) && ref.choices.length>=2 &&
     ref.choices.some(v=>!same(v,ref.choices[0])))return
  throw Error('bad-reference')
}

// A divergent test with no trusted expectation never proves an application defect.
export function classify(test,primary,control) {
  const unknown=reason=>({classification:'inconclusive',reason})
  if(!primary.reference || !control.reference)return unknown('missing-reference')
  checkRef(primary.reference)
  checkRef(control.reference)
  if(primary.reference.kind==='invalid'||control.reference.kind==='invalid')return unknown('invalid-input')
  if(control.reference.kind!=='ok'||!same(control.actual,control.reference.value)||
     !same(test.control.expected,control.reference.value))return unknown('failed-control')
  if(primary.reference.kind==='ambiguous')
    return primary.reference.choices.some(v=>same(v,primary.actual))
      ? {classification:'ambiguous',reason:'unresolved-rule'} : unknown('outside-choices')
  if(!same(primary.reference.value,primary.actual))
    return {classification:'confirmed',reason:'repeated-discrepancy'}
  if(test.verdict==='repair')return {classification:'false_alarm',reason:'matches-reference'}
  if(test.verdict==='hold')return unknown('hold-not-demonstrated')
  if(!same(test.primary.expected,primary.actual))return unknown('bad-expectation')
  return {classification:'no_finding',reason:'tested-cases-only'}
}

export function verify({request,answer,test,reference=null,image}) {
  const result={image,format:test.format,sourceHash:test.sourceHash,testHash:hash(JSON.stringify(test)),
    referenceHash:typeof reference==='string'?hash(reference):null}
  if(!same(generate(request,answer),test))throw Error('test-drift')
  const run=({input})=>{
    const ref=reference===null?null:repeat(image,reference,input)
    if(reference!==null)checkRef(ref)
    if(ref?.kind==='invalid')return {reference:ref}
    return {reference:ref,actual:repeat(image,request.previous,input)}
  }
  try {
    result.primary=run(test.primary)
    result.control=run(test.control)
    result.predictionCorrect=Object.hasOwn(result.primary,'actual')&&same(result.primary.actual,test.primary.predicted)
    result.expectationCorrect=result.primary.reference?.kind==='ok'
      ?same(result.primary.reference.value,test.primary.expected):null
    return {...result,...classify(test,result.primary,result.control)}
  } catch(e) {
    return {...result,classification:'inconclusive',reason:e.message}
  }
}
