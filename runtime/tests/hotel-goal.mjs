import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { hash } from '../rpc.mjs'

assert.equal(process.argv.length, 3)
assert.match(process.argv[2], /^--lab=lab_[a-z0-9]{6,20}$/)
const { lab, pool, one, startQueue, close, revision } = await import('../db.mjs')
const { allowed } = await import('../policy.mjs')
const { command, claim, finish, recover } = await import('../queue.mjs')
const { convene } = await import('../proposals.mjs')
const { state } = await import('../state.mjs')
const submit = async (goal, fixture) => command({
  action: 'submit', project: 'all', goal, ...(fixture === undefined ? {} : { fixture }),
  requestId: randomUUID(), version: (await state()).version,
})

try {
  assert.equal((await one(pool, 'SELECT current_database() AS name')).name, lab)
  assert.ok(!await one(pool, 'SELECT 1 FROM runs'))
  await startQueue()
  // Simulated worker replies only. Never invoke work(), the provider or an installed service.
  const after = { allowed: true, reasons: [], auth: 'chatgpt', plan: 'pro' }
  await pool.query("UPDATE control SET profile='local-pro',ai=$1,measured_at=now()", [after])
  const goal = 'πρόσθεσε φίλτρο πρωινού'
  const project = await submit(goal, 'hotel-full')
  await recover()
  const produce = await claim('produce')
  if (produce) {
    // Counterexample: even valid tip markup and positive checks cannot certify a breakfast filter.
    await convene(produce)
    const source = `"use client"; export default function Studio(){return <aside>
      <p>Άφιξη την ημέρα αναχώρησης.</p><p>Arrival on a departure day.</p></aside>}`
    await finish(produce, { allowed: true, started: true, thread: 'synthetic', after, source })
    const data = Buffer.alloc(128, 1)
    const ok = { ok: true, passed: true, hash: hash(data) }
    await finish(await claim('build'), { ...ok, artifact: data.toString('base64') })
    await finish(await claim('quality'), { ...ok, checks: 17 })
    await finish(await claim('verify'), { ...ok, checks: 4 })
    await finish(await claim('release'), { ok: true })
  }
  const small = await submit(goal, 'hotel')
  const implicit = await submit(goal)
  await recover()
  const snapshot = await state()
  for (const id of [project, small, implicit]) {
    const job = snapshot.jobs.find(row => row.id === id)
    assert.equal(job.title, goal)
    assert.equal(job.status, 'held')
    assert.equal(job.fixture, 'brief')
    if (id !== implicit) assert.match(job.reason, /ξεχωριστή ανάθεση/)
    assert.equal(job.receipt, null)
    assert.equal(job.needsOwner, true)
  }
  for (const fixture of ['hotel', 'hotel-full', undefined]) await assert.rejects(submit('  ', fixture), /brief/)
  await assert.rejects(submit(), /brief/)
  assert.ok(!await one(pool, 'SELECT 1 FROM tasks UNION ALL SELECT 1 FROM deliveries'))
  assert.match(snapshot.demoGoals['hotel-full'], /δίγλωσση συμβουλή/)
  assert.equal(snapshot.demoGoals.hotel, 'Δίγλωσση επιλογή δωματίου και τιμή')
  const release = { status: 'running', criteria: { revision }, step: 'release' }
  const control = await one(pool, 'SELECT * FROM control')
  for (const fixture of ['hotel', 'hotel-full', 'brief', undefined]) {
    assert.equal(allowed(control, { ...release, fixture, goal }), false)
  }
  for (const [fixture, expected] of Object.entries(snapshot.demoGoals)) {
    assert.equal(allowed(control, { ...release, fixture, goal: expected }), true)
    for (const input of [expected, undefined]) {
      const id = await submit(input, fixture)
      const { goal, criteria, plan } = await one(pool, `SELECT goal,criteria,plan
        FROM briefs JOIN runs USING(project,version) WHERE project=$1`, [id])
      assert.equal(goal, expected)
      assert.equal(plan.fixture, fixture)
      assert.equal(criteria.tests, fixture === 'hotel' ? 'hotel-v1' : 'booking-v1')
      assert.equal(plan.tasks.find(row => row.name === 'verify').role, 49)
      assert.ok(await one(pool, "SELECT 1 FROM tasks WHERE project=$1 AND state='ready'", [id]))
    }
  }
  console.log('PASS RV02 hotel, hotel-full and omitted scenario · custom goals held without assignment or delivery')
} finally {
  await close()
}
