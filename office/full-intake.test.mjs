import {test} from 'node:test'
import assert from 'node:assert/strict'
import {capability,dossier,intake} from './procedures.mjs'

const digest='a'.repeat(64)
const create={mode:'create',suite:'transfer',digest:null}
const request={scope:'fullstack',fullstack:create}

test('only explicit synthetic projects produce a held full-stack dossier',()=>{
 for(const fullstack of [create,{...create,suite:'stock'},{...create,suite:'eight'},
   {mode:'revise',suite:'stock',digest},
   {mode:'revise',suite:'eight',digest},{mode:'import',suite:'maintenance',digest},
   {mode:'revise',suite:'maintenance',digest},{mode:'revise',suite:'transfer',digest}]){
  const spec=intake({...request,fullstack})
  assert.deepEqual(dossier('test','synthetic',spec).fullstack,fullstack)
  assert.match(capability(spec),/Full Stack/)
 }
 assert.deepEqual(intake(),{platform:'web',base:null,digest:null,scope:'prototype'})
 assert.equal(capability(intake()),undefined)
})
test('full-stack scope cannot accept shell options, unbound revisions or prototype metadata',()=>{
 for(const fullstack of [null,undefined,[],{},{mode:'import',suite:'eight',digest},{mode:'revise',suite:'eight',digest:null}, {...create,path:'/tmp'}, {...create,mode:'revise'},
   {mode:'import',suite:'stock',digest},{mode:'revise',suite:'stock',digest:null},
   {...create,mode:'import',digest},{...create,digest},{...create,suite:'../stock'},
   {...create,mode:'revise',digest:[digest]},{...create,mode:'revise',digest:'abc'}]){
  assert.equal(intake({...request,fullstack}),null)
 }
 for(const extra of [{platform:'android'},{scope:'prototype'},{scope:'backend'},{base:'other'},{digest}]){
  assert.equal(intake({...request,...extra}),null)
 }
})
