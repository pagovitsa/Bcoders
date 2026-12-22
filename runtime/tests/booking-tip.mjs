import assert from 'node:assert/strict'
import {integrate} from '../proposal.mjs'
import {proposal} from '../pro/protocol.mjs'
const source = `"use client";
export default function Studio () {
 return (
 <aside><p>Άφιξη την ημέρα αναχώρησης: ελέγξτε τη διαθεσιμότητα.</p>
 <p>You can check in on another guest's departure day.</p></aside>
 );
}`
const parsed = proposal(JSON.stringify({source}))
const output = integrate('hotel-full', parsed)
assert.ok(output.includes("another guest's departure day."))
assert.ok(output.includes('Άφιξη την ημέρα'))
for (const bad of ['{run()}', '<b>tip</b>', '"', '\\', 'x'.repeat(261)]) {
 assert.throws(()=>integrate('hotel-full',source.replace('another',bad)), /proposal/)
}
console.log('PASS booking tip')
