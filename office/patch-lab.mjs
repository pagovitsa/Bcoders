// Lab only. Use the same input and output checks as the office gate, without an AI call.
import {contractFor} from './pro/office.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {request,response}=JSON.parse(readFileSync(0,'utf8'))
assert.throws(()=>contractFor(request),/INVALID_REQUEST/)
const labContract=input=>contractFor(input,{synthetic:true})
const {proposal,readTurn}=labContract(request)
const goal=JSON.parse(request.goal)
for (const override of [{attempt:'other'}, {author:1}, {allowed:[]},
    {allowed:[...goal.allowed,goal.allowed[0]]},
    {allowed:[{...goal.allowed[0],path:'../private'}]}, {shell:'whoami'}]) {
  assert.throws(()=>labContract({...request,goal:JSON.stringify({...goal,...override})}),/INVALID_REQUEST/)
}
const result=proposal(JSON.stringify(response))
for(const replacement of [{base:'bad'},{version:0},{attempt:'other'},{lease:'0'},{project:'other'},
  {author:1},{reviewer:5},{edits:response.edits.slice(1)},{edits:response.edits.concat(response.edits[0])},
  {edits:[{...response.edits[0],path:'../other'}]},{edits:[{...response.edits[0],expected:'changed'}]}]){
  assert.throws(()=>proposal(JSON.stringify({...response,...replacement})),/INVALID_OUTPUT/)
}
const events=[
 {type:'thread.started',thread_id:request.attempt},
 {type:'turn.started'},
 {type:'item.completed',item:{type:'agent_message',text:JSON.stringify(response)}},
 {type:'turn.completed',usage:{}}
]
function stream(sequence){
 return {next:async()=>sequence.shift()??null,end:prompt=>assert.ok(prompt.endsWith(JSON.stringify(goal)))}
}
await assert.rejects(readTurn(stream(events.slice(0,-1)),request.goal,{}),/INVALID_OUTPUT/)
const record={}
const decoded=await readTurn(stream(events),request.goal,record)
assert.equal(record.phase,'completed')
assert.equal(decoded,result)
process.stdout.write(decoded)
