import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual as same} from 'node:util'
import {prepare,generate,hash} from './review.mjs'
import {verify} from './verify.mjs'

const read=file=>JSON.parse(readFileSync(file,'utf8'))
const write=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600})

// The scheduler owns image, directory and reference. No value returned by a model selects these.
export function runReview({request,answer},{directory,image,reference=null}) {
  const bundle={request,answer,reference}
  mkdirSync(directory,{mode:0o700})
  write(join(directory,'inputs.json'),bundle)
  let test
  try {test=generate(request,answer)}
  catch {
    const invalid={classification:'inconclusive',reason:'invalid-test',image}
    write(join(directory,'result.json'),invalid)
    return invalid
  }
  write(join(directory,'case.test.json'),test)
  const result={...verify({...bundle,test,image}),bundleHash:hash(JSON.stringify(bundle))}
  write(join(directory,'result.json'),result)
  return result
}

export function replay(directory,image) {
  const bundle=read(join(directory,'inputs.json'))
  const test=read(join(directory,'case.test.json'))
  const prior=read(join(directory,'result.json'))
  const bundleHash=hash(JSON.stringify(bundle))
  if(prior.bundleHash!==bundleHash||prior.testHash!==hash(JSON.stringify(test))||prior.image!==image)
    throw Error('input-drift')
  const result={...verify({...bundle,test,image}),bundleHash}
  return {result,consistent:same(prior,result)}
}

export async function autoReview(sample,reviewer,options) {
  const request=prepare(sample)
  const answer=await reviewer(structuredClone(request))
  return runReview({request,answer},options)
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const [mode,directory,image,referenceFile]=process.argv.slice(2)
  if(mode==='prepare')console.log(JSON.stringify(prepare(read(0))))
  else if(mode==='run'){
    const reference=referenceFile?readFileSync(referenceFile,'utf8'):null
    console.log(JSON.stringify(runReview(read(0),{directory,image,reference})))
  }else if(mode==='replay'){
    const output=replay(directory,image)
    console.log(JSON.stringify(output))
    if(!output.consistent)process.exitCode=1
  }else throw Error('expected prepare, run or replay')
}
