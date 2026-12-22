// Run from the disposable copy described in README.md. Only construct plans.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'

assert.equal(process.cwd(), '/tmp/study')
assert.equal(existsSync('/run/bc-db'), false)
assert.equal(existsSync('/opt/bcoders/current'), false)
const {organizeLegacy:organize} = await import('./office/company.mjs')
const {handbook} = await import('./office/procedures.mjs')
const {qualified} = await import('./office/evidence.mjs')
assert.ok(qualified())
assert.equal(handbook.limits.pro, 1)
assert.equal(handbook.limits.apiEUR, 0)
const task = 'Έλεγξε την αναδίπλωση και την ορατότητα της κρίσιμης ενέργειας.'
const fingerprints = new Set()
for (const title of ['Επισκευές', 'Βιβλιοθήκη']) {
  const base = {
    title, mode: 'A', risk: 'internal', coordination: 'gm',
    reason: 'Έλεγχος της επίδρασης μίας πρόσθετης συμβουλευτικής ανάθεσης.',
    brief: 'Εντόπισε την εγγραφή και τη διαθέσιμη ενέργεια σε στενή οθόνη.',
    checks: [{id:'record', action:'visible', value:''}]
  }
  const plan = workers => organize({...base, teams:[{
    lead:15, question:'Ποια ενέργεια φαίνεται στην επιλεγμένη εγγραφή;', workers
  }]})
  const lean = plan([])
  const expanded = plan([{role:19, task}])
  assert.deepEqual(lean.team, [15])
  assert.deepEqual(expanded.team, [15,19])
  fingerprints.add(lean.criteriaHash)
  fingerprints.add(expanded.criteriaHash)
  assert.deepEqual(lean.route.map(s => s.id), [1,15,1,27,36,38])
  assert.deepEqual(expanded.route.map(s => s.id), [1,19,15,1,27,36,38])
  const extra = expanded.route.find(s => s.id === 19)
  assert.deepEqual(expanded.route.find(s => s.id === 15).deps, [extra.key])
  const remaining = expanded.route.filter(s => s !== extra)
  assert.deepEqual(remaining.map(s => ({...s, deps:s.deps.filter(k => k !== extra.key)})), lean.route)
  assert.throws(() => plan([{role:29, task}]), /γραφείο/)
  assert.throws(() => plan([{role:19, task}, {role:19, task}]), /διαχωρισμού/)
  assert.deepEqual(plan([]), lean)
  for (const {route} of [lean, expanded]) {
    const pro = route.filter(s => s.kind === 'Pro').length
    assert.equal(route.at(-1).kind, 'local')
    const expected = route === lean.route ? 5 : 6
    assert.equal(pro, expected)
    assert.equal(new Set(route.map(s => s.id)).size, expected)
    assert.equal(route.length - pro, 1)
    console.log(title, 'roles', new Set(route.map(s => s.id)).size, 'planned Pro', pro, 'local', route.length-pro)
  }
}
assert.equal(fingerprints.size, 4)
