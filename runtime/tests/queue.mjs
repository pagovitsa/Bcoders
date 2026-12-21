import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { hash } from '../rpc.mjs'

const file = fileURLToPath(import.meta.url)
const ids = ['T03', 'T04', 'T05', 'T07', 'T09', 'T10', 'T23']
const report = Object.fromEntries(ids.map(id => [id, { pass: false, observed: 'Δεν ολοκληρώθηκε' }]))
// Reject a missing lab argument before even constructing a pool for the default database.
if (!/^--lab=lab_[a-z0-9]{6,20}$/.test(process.argv[2])) {
  console.log(JSON.stringify(report))
  process.exit(1)
}
const { lab, pool, one, startQueue, close } = await import('../db.mjs')
const { claim, command, delivery, finish, recover, renew, work } = await import('../queue.mjs')
const { reviewValid } = await import('../policy.mjs')
const pass = (id, observed) => { report[id] = { pass: true, observed } }
const row = (sql, args) => one(pool, sql, args)
const sql = (text, args) => pool.query(text, args)
const control = () => row('SELECT * FROM control')
const issue = async (action, extra = {}) => command({
  action, project: 'all', requestId: randomUUID(), version: (await control()).version, ...extra,
})
const task = id => row('SELECT * FROM tasks WHERE id=$1', [id])
const expire = async id => assert.equal((await sql(
  "UPDATE tasks SET deadline=clock_timestamp()-interval '1 second' WHERE id=$1 AND state='running'", [id])).rowCount, 1)
const result = id => row('SELECT * FROM outputs WHERE task=$1', [id])
const stages = ['release', 'verify', 'quality', 'build', 'produce']
const barrier = 27094
let phase = 'lab'

async function localWork(t) {
  assert.ok(t && !t.real && t.j.profile === 'local-test')
  await work(t)
}

// The child receives no project, brief, lease, step or worker result from the supervisor.
async function child(mode) {
  if (mode === 'pause') return issue('pause')
  if (mode === 'blocked') {
    const t = await claim('produce')
    assert.equal(t.j.profile, 'local-test')
    await new Promise(resolve => process.send('blocked', resolve))
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30000)
    throw Error('pause timeout')
  }
  if (mode === 'policy') {
    // Fault limited to this process. No change to installed files.
    const read = fs.readFileSync
    fs.readFileSync = (path, ...args) => path?.pathname?.endsWith('/policy.toml') ? 'invalid' : read(path, ...args)
    syncBuiltinESMExports()
    await assert.rejects(claim('produce'), /policy/)
    return
  }
  await recover()
  if (mode === 'paused') {
    assert.equal((await control()).paused, true)
    for (const step of stages) assert.ok(!await claim(step))
    return
  }
  if (mode === 'reconcile') {
    assert.ok(!await claim('produce'))
    return
  }
  assert.equal(mode, 'epoch')
  for (const step of stages) {
    const t = await claim(step)
    if (!t) continue
    await localWork(t)
    // Test harness observes commit but the coordinator never receives a worker result.
    process.send('committed')
    await new Promise(() => setInterval(() => {}, 60000))
  }
  throw Error('empty epoch')
}

function spawn(mode) {
  return fork(file, ['--lab=' + lab, '--child=' + mode], {
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'], execArgv: [],
  })
}
async function restart(mode) {
  const proc = spawn(mode)
  const [code] = await once(proc, 'exit')
  assert.equal(code, 0)
}

async function pauseAndRestart() {
  const proc = spawn('blocked')
  const exit = once(proc, 'exit')
  let t
  try {
    const [state] = await Promise.race([once(proc, 'message'), exit])
    assert.equal(state, 'blocked')
    t = await row("SELECT * FROM tasks WHERE state='running'")
    await sql("UPDATE control SET ai=$1,measured_at=now(),next_check=now()+interval '1 hour'",
      [{ allowed: false, reasons: ['QUOTA_HOLD'], remaining: 0 }])
    const oldUI = (await control()).version
    await issue('pro-pause')
    await assert.rejects(issue('pause', { version: oldUI }), /stale/)
    await restart('pause')
    assert.equal(proc.exitCode, null)
  } finally {
    if (proc.exitCode === null && !proc.signalCode) proc.kill('SIGKILL')
    await exit
  }
  await assert.rejects(finish(t, { ok: true, source: 'Studio' }), /stale/)
  await assert.rejects(issue('submit'), /paused/)
  assert.equal((await task(t.id)).state, 'paused')
  assert.equal((await renew(t)).rowCount, 0)
  await restart('paused')
  assert.deepEqual((await control()).ai.reasons, ['QUOTA_HOLD'])
  pass('T10', 'Μπλοκαρισμένος κάτοχος ανάθεσης και αποτυχημένη εντολή παλιάς οθόνης. Ανεξάρτητη γενική παύση, απόρριψη παλιάς ανάθεσης, ανανέωσης και νέας υποβολής.')
  await sql("UPDATE control SET ai=$1,measured_at=now(),next_check=NULL",
    [{ allowed: true, reasons: [], remaining: 90, expiresAt: new Date(Date.now() + 3600000).toISOString() }])
  await restart('paused')
  assert.equal((await control()).ai_paused, true)
  await issue('pro-resume')
  await restart('paused')
  await issue('resume')
  await recover()
  assert.equal((await task(t.id)).state, 'ready')
  pass('T23', 'Τρεις νέες διεργασίες. Η γενική παύση επέζησε συνθετικής ανανέωσης ορίου και άρσης της παύσης AI.')
}

// Both connections must actually be waiting for the same locked control row before release.
async function race(left, right) {
  const gate = await pool.connect()
  await gate.query('BEGIN')
  let pending
  try {
    await gate.query('SELECT * FROM control FOR UPDATE')
    pending = Promise.all([claim(left), claim(right)])
    const deadline = Date.now() + 8000
    while (true) {
      const waiting = await one(gate, "SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock' AND query LIKE '%FROM control FOR UPDATE%'")
      if (waiting.n >= 2) break
      assert.ok(Date.now() < deadline, 'race barrier')
      await gate.query('SELECT pg_stat_clear_snapshot()')
      await sleep(20)
    }
  } finally {
    await gate.query('ROLLBACK')
    gate.release()
  }
  return pending
}

async function prepare(a, b) {
  phase = 'policy'
  const before = await control()
  await restart('policy')
  assert.equal((await control()).version, before.version)
  phase = 'race'
  const winners = (await race('produce', 'produce')).filter(Boolean)
  assert.equal(winners.length, 1)
  const old = winners[0]
  assert.equal(old.project, a)
  phase = 'expiry'
  assert.equal((await renew(old)).rowCount, 1)
  await expire(old.id)
  assert.equal((await renew(old)).rowCount, 0)
  const refused = t => assert.rejects(finish(t, { ok: true, source: 'Studio' }), /stale/)
  await refused(old)
  await recover()
  const t = await claim('produce')
  assert.equal(t.id, old.id)
  assert.notEqual(t.lease, old.lease)
  assert.notEqual(t.message, old.message)
  await refused(old)
  for (const override of [{ project: b }, { actor: 'qa' }, { generation: 2 }, { version: 2 }, { input_hash: hash('other') }]) {
    await refused({ ...t, ...override })
  }
  assert.ok(!await result(t.id))
  await localWork(t)
  assert.equal((await result(t.id)).lease, t.lease)
  await refused(old)
  pass('T04', 'Ληγμένη ανάθεση, παλιός κάτοχος, άλλο έργο, ρόλος, έκδοση, γενιά και περιεχόμενο απορρίφθηκαν. Μία αποδεκτή έξοδος του νέου κατόχου.')

  phase = 'build A'
  await localWork(await claim('build'))
  phase = 'author B'
  await localWork(await claim('produce'))
  phase = 'parallel QA and build'
  const [qa, build] = await race('quality', 'build')
  assert.equal(qa.project, a)
  assert.equal(build.project, b)
  await assert.rejects(finish({ ...qa, actor: 'author' }, {}), /stale/)
  await assert.rejects(finish(qa, { ok: true, passed: true, checks: 42, hash: hash('other') }), /wrong artifact/)
  assert.equal((await task(qa.id)).state, 'running')
  assert.ok(!await result(qa.id))
  await Promise.all([localWork(qa), localWork(build)])
  const overlap = await row('SELECT least(x.finished,y.finished)>greatest(x.started,y.started) AS ok FROM attempts x,attempts y WHERE x.lease=$1 AND y.lease=$2', [qa.lease, build.lease])
  assert.equal(overlap.ok, true)
  assert.equal((await task(qa.id)).state, 'failed')
  assert.equal((await task(build.id)).state, 'accepted')
  phase = 'QA B'
  await localWork(await claim('quality'))
  const ready = await row("SELECT count(*)::int AS n FROM tasks WHERE generation=2 AND state='ready' AND step='produce'")
  assert.equal(ready.n, 2)
  pass('T09', 'Δύο συνδέσεις περίμεναν την τελευταία θέση παραγωγής. Ένας νικητής, παράλληλο QA και build. Η ελαττωματική πολιτική απέκλεισε ανάθεση.')
}

async function interrupted(before) {
  const gate = await pool.connect()
  let proc, exit
  try {
    if (before) await gate.query('SELECT pg_advisory_lock($1)', [barrier])
    proc = spawn('epoch')
    exit = once(proc, 'exit')
    let committed = false
    proc.on('message', msg => { committed = msg === 'committed' })
    const deadline = Date.now() + 165000
    for (;;) {
      assert.equal(proc.exitCode, null, 'worker exited early')
      assert.ok(Date.now() < deadline, 'worker timeout')
      if (before) {
        assert.ok(!committed, 'missed barrier')
        const waiting = await one(gate, "SELECT 1 FROM pg_locks WHERE database=(SELECT oid FROM pg_database WHERE datname=current_database()) AND locktype='advisory' AND objid=$1 AND NOT granted", [barrier])
        if (waiting) break
      } else if (committed) break
      await sleep(80)
    }
    assert.equal(proc.kill('SIGKILL'), true)
    assert.equal((await exit)[1], 'SIGKILL')
  } finally {
    if (proc && proc.exitCode === null && !proc.signalCode) { proc.kill('SIGKILL'); await exit }
    if (before) await gate.query('SELECT pg_advisory_unlock($1)', [barrier])
    gate.release()
  }
  // The backend holding control must finish rolling back before state is inspected.
  await sql('SELECT * FROM control FOR UPDATE')
}

async function recoverChain(a, b) {
  await sql('CREATE FUNCTION lab_barrier() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM pg_advisory_xact_lock(' + barrier + '); RETURN NEW; END $$')
  await sql('CREATE TRIGGER lab_barrier AFTER INSERT ON outputs FOR EACH ROW EXECUTE FUNCTION lab_barrier()')
  for (const step of stages.toReversed()) {
    phase = 'precommit ' + step
    await interrupted(true)
    const abandoned = await row("SELECT * FROM tasks WHERE state='running'")
    assert.equal(abandoned.project, a)
    assert.equal(abandoned.step, step)
    assert.ok(!await result(abandoned.id))
    assert.ok(!await row('SELECT 1 FROM deliveries'))
    assert.ok(!await row('SELECT 1 FROM reviews WHERE task=$1', [abandoned.id]))
    await expire(abandoned.id)
    phase = 'postcommit ' + step
    await interrupted(false)
    const accepted = await task(abandoned.id)
    assert.equal(accepted.state, 'accepted')
    assert.notEqual(accepted.lease, abandoned.lease)
    assert.equal((await result(accepted.id)).lease, accepted.lease)
    await assert.rejects(finish(accepted, { ok: true }), /stale/)
  }
  await sql('DROP TRIGGER lab_barrier ON outputs')
  await sql('DROP FUNCTION lab_barrier()')
  phase = 'other project'
  for (const step of stages.toReversed()) {
    await recover()
    const t = await claim(step)
    assert.equal(t.project, b)
    await localWork(t)
    assert.equal((await task(t.id)).state, 'accepted')
  }
  await recover()
  assert.equal((await row("SELECT count(*)::int n FROM commands WHERE action='submit'")).n, 2)
  assert.equal((await row('SELECT count(DISTINCT receipt)::int n FROM deliveries')).n, 2)
  for (const id of [a, b]) {
    const { manifest, data } = await delivery(id)
    assert.equal(manifest.project, id)
    assert.equal(manifest.generation, 2)
    assert.equal(manifest.origin, 'SIMULATED_AI')
    assert.equal(hash(data), manifest.hash)
    assert.equal(manifest.reviews.length, 2)
    const rows = await sql("SELECT step,count(*)::int n FROM tasks t JOIN outputs o ON o.task=t.id WHERE t.project=$1 AND t.generation=2 AND t.state='accepted' GROUP BY step", [id])
    assert.equal(rows.rowCount, 5)
    assert.ok(rows.rows.every(r => r.n === 1))
  }
  assert.ok(!await row("SELECT 1 FROM tasks WHERE state IN ('running','ready','paused','reconcile')"))
  pass('T03', 'Δύο έργα χωρίς νέα υποβολή. 10 SIGKILL πριν και μετά το COMMIT κάθε βήματος του πρώτου έργου. Εξαναγκασμένη λήξη ανάθεσης, δύο παραδόσεις και 10 μοναδικές αποδεκτές έξοδοι στη δεύτερη γενιά.')
}

async function independence(a) {
  const { manifest } = await delivery(a)
  const votes = manifest.reviews
  const job = { project: a, generation: 2, version: 1 }
  const build = { task: votes[0].artifact, digest: manifest.hash }
  assert.equal(reviewValid(job, build, votes), true)
  assert.equal(reviewValid(job, build, [votes[0], votes[0]]), false)
  for (const patch of [{ actor: 'author' }, { reviewer: 'author' }, { artifact: randomUUID() },
    { generation: 1 }, { digest: hash('changed') }, { passed: false }, { evidence: { checks: 0 } }]) {
    assert.equal(reviewValid(job, build, [{ ...votes[0], ...patch }, votes[1]]), false)
  }
  await assert.rejects(sql("UPDATE outputs SET data='changed' WHERE task=$1", [build.task]), /immutable/)
  await assert.rejects(sql('UPDATE reviews SET passed=false WHERE artifact=$1', [build.task]), /immutable/)
  assert.equal((await delivery(a)).manifest.hash, manifest.hash)
  pass('T07', 'Δύο πραγματικοί μηχανικοί έλεγχοι. Απορρίφθηκαν αυτοέγκριση, διπλή ψήφος, άλλο build και μεταβολή έγκρισης ή αρχείου.')
}

async function lostResponse() {
  // Synthetic DB state only. Never call work() or the Pro socket in this case.
  await sql("UPDATE control SET profile='local-pro',ai=$1,measured_at=now(),next_check=NULL", [
    { allowed: true, remaining: 90, reasons: [], expiresAt: new Date(Date.now() + 3600000).toISOString() },
  ])
  const project = await issue('submit', { fixture: 'hotel' })
  const t = await claim('produce')
  assert.equal(t.real, true)
  assert.equal(t.project, project)
  await finish(t, { started: true, allowed: false, reasons: ['NETWORK_HOLD'], reason: 'Συνθετική απώλεια απάντησης' })
  await restart('reconcile')
  assert.equal((await task(t.id)).state, 'reconcile')
  assert.equal((await control()).active_ai, t.lease)
  assert.ok(!await result(t.id))
  assert.equal((await row('SELECT count(*)::int n FROM attempts WHERE task=$1', [t.id])).n, 1)
  pass('T05', 'Απόρριψη επανάληψης πέντε αποθηκευμένων αποτελεσμάτων. Η συνθετική απώλεια απάντησης AI κράτησε μία μόνο απόπειρα σε συμφωνία μετά την επανεκκίνηση.')
}

async function suite() {
  assert.equal((await control()).profile, 'local-test')
  assert.ok(!await row('SELECT 1 FROM briefs'))
  assert.ok(!await row('SELECT 1 FROM tasks'))
  const a = await issue('submit', { priority: 9, fixture: 'hotel' })
  const b = await issue('submit', { priority: 1, fixture: 'hotel' })
  phase = 'pause'
  await pauseAndRestart()
  await prepare(a, b)
  await recoverChain(a, b)
  phase = 'independence'
  await independence(a)
  phase = 'lost'
  await lostResponse()
}

const mode = process.argv[3]?.slice(8)
try {
  assert.ok(lab && process.argv[2] === '--lab=' + lab && (process.argv.length === 3 ||
    (process.argv.length === 4 && process.send && process.argv[3] === '--child=' + mode)))
  const db = await row('SELECT current_database() name,current_user AS actor')
  assert.deepEqual(db, { name: lab, actor: 'bc-core' })
  await startQueue()
  if (mode) await child(mode)
  else await suite()
} catch (e) {
  process.exitCode = 1
  const line = e.stack?.split('\n').find(s => s.includes('tests/queue.mjs:'))?.match(/queue\.mjs:(\d+)/)?.[1]
  console.error(JSON.stringify({ phase, mode, line, code: e.code || e.name }))
  for (const r of Object.values(report)) if (!r.pass) r.observed = 'Διακοπή στο στάδιο ' + phase
} finally {
  if (lab) await close()
  if (!mode) console.log(JSON.stringify(report))
}
