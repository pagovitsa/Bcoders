import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {approve} from './engine.mjs'

const read = name => JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const rows = {}
for (const g of '123') {
  const cases = read('tasks'+g)
  for (const arm of 'pie') {
    const answers = read('out'+arm+g)
    assert.deepEqual(Object.keys(answers).sort(),Object.keys(cases).sort())
    for (const [k,{oracle}] of Object.entries(cases)) {
      const {patterns,control} = answers[k]
      assert.ok(control.trim().split(/\s+/).length<=18,k)
      assert.ok(patterns.length<=8 && patterns.every(s=>/^[01-]{5}$/.test(s)),k)
      const row = {correct:0, unsafe:0, patterns, control}
      for(let j=0;j<32;j++) {
        const bits = j.toString(2).padStart(5,'0')
        const expected = approve(oracle,bits)
        const got = approve(patterns,bits)
        row.correct += Number(got===expected)
        row.unsafe += Number(got && !expected)
      }
      rows[k] ??= {}
      rows[k][arm] = row
    }
  }
}
assert.equal(Object.keys(rows).length,54)
for(const bad of [null,'','0000','00000x','--001']) assert.equal(approve(['-----'],bad),false)
assert.equal(approve(['-----','bad'],'00000'),false)
writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(rows,null,1)+'\n')
