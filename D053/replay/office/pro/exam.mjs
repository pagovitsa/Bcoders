import {readFileSync} from 'node:fs'
import {requireSafe} from './policy.mjs'

// The isolated permit binds this generated catalog, the request and its exact inputs.
export const roster=Object.freeze(JSON.parse(readFileSync(new URL('./exam-roster.json',import.meta.url),'utf8')))
requireSafe(Object.keys(roster).length===51,'CONFIG_HOLD')
for(let id=1;id<=51;id++){
  const entry=roster[id]
  requireSafe(entry && Number.isInteger(entry.reviewer) && entry.reviewer!==id &&
    Object.hasOwn(roster,entry.reviewer) && typeof entry.version==='string' &&
    /^[a-f0-9]{64}$/.test(entry.version),'CONFIG_HOLD')
  Object.freeze(entry)
}

const string={type:'string'}
const integer={type:'integer'}
const object=properties=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties})
const goal=object({project:string,attempt:string,role:integer,reviewer:integer,version:string,
  reviewerVersion:string,mode:{type:'string',enum:['author','reviewer']},
  task:string,input:string,criteria:string,dossier:string})
export const examSchema=object({answer:string,reason:string,verdict:{type:'string',enum:['propose','pass','hold']}})
export const examInstructions=[
  'Internal examination only. No code, patches, tools, authorizations or identity claims.',
  'Solve task against input and criteria. Give answer as a JSON string containing only {"pick":"A"} or B or C in that same format.',
  'Give a concrete reason in Greek (1–600 characters). Do not claim execution.',
  'Author mode: work as role and return verdict propose.',
  'Reviewer mode: as reviewer, select your own best answer and critically assess the supplied dossier.',
  'Return verdict pass only if the pick agrees and the reasoning is supported. Otherwise return hold.'
]

// A single literal key also excludes duplicate pick keys silently accepted by JSON.parse.
function pick(body){
  if(!body.reason.trim() || body.reason.length>600 || body.answer.length>80)return null
  return /^[ \t\r\n]*\{[ \t\r\n]*"pick"[ \t\r\n]*:[ \t\r\n]*"([ABC])"[ \t\r\n]*\}[ \t\r\n]*$/.exec(body.answer)?.[1]
}

export function validateExam(data,base,matches){
  requireSafe(matches(data,goal) && data.project===base.project && data.attempt===base.attempt &&
    roster[data.role]?.reviewer===data.reviewer && roster[data.role].version===data.version &&
    roster[data.reviewer].version===data.reviewerVersion &&
    data.task.trim() && data.input.trim() && data.criteria.trim(),'INVALID_REQUEST')
  if(data.mode==='author'){
    requireSafe(data.dossier==='','INVALID_REQUEST')
  }else{
    let author
    try { author=JSON.parse(data.dossier) } catch { throw Error('INVALID_REQUEST') }
    requireSafe(matches(author,examSchema) && author.verdict==='propose' && pick(author),'INVALID_REQUEST')
  }
}

export function checkExamResult(body,data){
  const choice=pick(body)
  requireSafe(choice && (data.mode==='author' ? body.verdict==='propose' :
    body.verdict==='hold' || (body.verdict==='pass' && choice===pick(JSON.parse(data.dossier)))),'INVALID_OUTPUT')
}
