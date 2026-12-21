import assert from 'node:assert/strict'
import {interval,stamp} from '../watch.mjs'
import {retryIn} from '../account.mjs'
import {status} from '../pro/policy.mjs'
const a={...stamp(),ai:false,ok:true}
assert(Number.isSafeInteger(a.mono))
assert.notEqual(a.boot,'')
const b={...a,utc:a.utc+300000,mono:a.mono+300000}
assert.equal(interval(a,b).verified,300000)
assert.equal(interval(a,b).ai,0)
for(const changes of [{boot:'other'},{utc:b.utc+466144},{mono:b.mono-181000},{ok:false},{utc:a.utc-2}]){
 const i=interval(a,{...b,...changes})
 assert.equal(i.verified,0)
}
const reset={windows:[{remaining:0,resetsAt:a.utc/1000+3600}]}
assert.equal(retryIn(reset,a.utc),3600)
assert.equal(retryIn(status(['NETWORK_HOLD']),a.utc),300)
console.log(JSON.stringify({T24:{pass:true,observed:'Real boot id and monotonic sample. Five synthetic sleep, clock, worker or boot changes. No time credited in any gap.'}}))
