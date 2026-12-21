import assert from 'node:assert/strict'
import {compare} from './selection.mjs'

const a={attempt:'one',source:'1',eligible:true,benefit:1,bytes:20}
const b={...a,attempt:'two',source:'2',bytes:10}
for(const pair of [[],[a],[a,b,b],[a,{...b,attempt:''}],[a,{...b,attempt:a.attempt}]]){
 assert.throws(()=>compare(pair),/comparison-incomplete/)
}
const tiny={...b,bytes:1,eligible:false}
assert.match(compare([tiny,a]).reason,/Μόνο μία έκδοση πέρασε/)
assert.match(compare([a,{...b,benefit:0}]).reason,/πρόσθετο αποτέλεσμα/)
for(const score of [0,1]){
 const left={...a,benefit:score},right={...b,benefit:score}
 for(const pair of [[left,right],[right,left]]){
  const r=compare(pair)
  assert.equal(r.winner,right.source)
  assert.match(r.reason,/Ισοβαθμία/)
 }
 assert.equal(compare([right,{...left,bytes:right.bytes}]).winner,left.source)
}
