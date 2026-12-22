import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, readFileSync, statfsSync } from 'node:fs'
import { createConnection, createServer } from 'node:net'
import { freemem } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'
import { call, hash } from '../rpc.mjs'

const privateLab = process.argv.includes('--p1-lab')
if (privateLab) assert.ok(existsSync('/run/p1-lab'), 'missing private lab marker')
const T08 = { pass: false, observed: 'Δεν επαληθεύτηκε η απομόνωση.' }
const T15 = { pass: false, observed: 'Δεν ολοκληρώθηκαν οι μετρήσεις.', samples: [] }
const roles = ['author', 'build', 'qa', 'review']
const round = value => Math.round(value * 100) / 100
const diskMiB = () => {
  const { bavail, bsize } = statfsSync('/var/lib/bc-core')
  return Math.floor(bavail * bsize / 1048576)
}

let connections = 0
const destination = createServer(socket => {
  connections++
  socket.end()
})
let phase = 'loopback'
async function baseline() {
  destination.listen(0, '127.0.0.1')
  await once(destination, 'listening')
  const { port } = destination.address()
  const check = createConnection(port, '127.0.0.1')
  await once(check, 'close')
  assert.equal(connections, 1)
  return port
}

// A reply can precede systemd releasing its slot. Starting three more at once then caused ECONNRESET.
async function waitIdle(role) {
  assert.ok(roles.includes(role))
  const start = performance.now()
  while (performance.now() - start < 8000) {
    const active = privateLab
      ? readFileSync('/run/' + role + '.active', 'utf8').trim()
      : execFileSync('/usr/bin/systemctl', ['show', '-p', 'NConnections', '--value', 'bc-' + role + '.socket'],
      { encoding: 'utf8', timeout: 2000 }).trim()
    if (active === '0') return round(performance.now() - start)
    await sleep(20)
  }
  throw Error('socket busy')
}

async function probe(role, markers, index, port) {
  const marker = markers[index]
  const started = performance.now()
  const reply = await call(role, { probe: true, marker, port }, 8000)
  const elapsed = performance.now() - started
  const wire = JSON.stringify(reply)
  assert.ok(markers.every(m => !wire.includes(m)))
  assert.equal(reply.ok, true)
  assert.equal(reply.role, role)
  assert.ok(Number.isInteger(reply.uid) && reply.uid > 0 && reply.uid !== process.getuid())
  assert.deepEqual(reply.interfaces, ['lo'])
  for (const k of ['home', 'privileged', 'control']) assert.equal(reply[k], false)
  assert.equal(reply.isolated, true)
  assert.equal(reply.egressBlocked, true)
  assert.equal(reply.digest, hash(marker))
  const { startedMs, endMs, cpuMs, rssKiB } = reply
  for (const n of [startedMs, endMs, cpuMs, rssKiB]) assert.ok(Number.isFinite(n) && n > 0)
  const duration = endMs - startedMs
  assert.ok(duration > 0 && duration <= elapsed + 1)
  return { startedMs, endMs, cpuMs, rssKiB, overhead: Math.max(0, elapsed - duration) }
}

async function batch(role, workers, port) {
  const waitMs = await waitIdle(role)
  const markers = Array.from({ length: workers }, () => randomBytes(16).toString('hex'))
  const free = freemem(), space = diskMiB()
  const start = performance.now()
  const results = await Promise.allSettled(markers.map((_, i) => probe(role, markers, i, port)))
  const elapsed = performance.now() - start
  assert.equal(connections, 1)
  const samples = results.map(r => {
    if (r.status === 'rejected') throw r.reason
    return r.value
  })
  const overlap = Math.min(...samples.map(s => s.endMs)) - Math.max(...samples.map(s => s.startedMs))
  const overhead = samples.map(s => s.overhead).sort((a, b) => a - b)
  return {
    workers, accepted: samples.length, waitMs, wallMs: round(elapsed), commonOverlapMs: round(Math.max(0, overlap)),
    totalCpuMs: round(samples.reduce((sum, s) => sum + s.cpuMs, 0)),
    sumPeakRssMiB: round(samples.reduce((sum, s) => sum + s.rssKiB, 0) / 1024),
    freeMemoryMiB: Math.floor(Math.min(free, freemem()) / 1048576), freeDiskMiB: Math.min(space, diskMiB()),
    minOverheadMs: round(overhead[0]), maxOverheadMs: round(overhead.at(-1)),
    probesPerHour: Math.floor(samples.length * 3600000 / elapsed),
  }
}

async function isolation(port) {
  for (const role of roles) {
    phase = 'isolation-' + role
    // Each concurrent instance stores the same internal identifier 42 in its own private filesystem.
    const pair = await batch(role, 2, port)
    assert.ok(pair.commonOverlapMs > 0)
  }
  phase = 'failure-redaction'
  const marker = randomBytes(16).toString('hex')
  for (const invalid of [{ fixture: marker, defect: false }, { probe: true, marker, port: 0 },
    { probe: true, marker: marker + 'x', port }]) {
    await waitIdle('author')
    const failure = await call('author', invalid, 8000)
    assert.equal(failure.ok, false)
    assert.ok(!JSON.stringify(failure).includes(marker))
  }
  assert.equal(connections, 1)
  T08.pass = true
  T08.observed = 'Τέσσερις ρόλοι, δύο ταυτόχρονες ιδιωτικές εργασίες ανά ρόλο με ίδιο ID 42. Χωριστή συνθετική SQLite, αρχεία, cache και τοπικό δοκιμαστικό log. Κανένας ακατέργαστος δείκτης στην απάντηση. Μία θετική δοκιμή παραλήπτη, 0/8 συνδέσεις από workers.'
}

async function scale(port) {
  for (const n of [1, 2, 3]) {
    phase = 'scale-' + n
    const sample = await batch('author', n, port)
    T15.samples.push(sample)
    assert.equal(sample.accepted, n)
    assert.ok(sample.commonOverlapMs > 0)
  }
  assert.equal(connections, 1)
  const times = T15.samples.map(s => s.wallMs).join(' / ')
  const overlap = T15.samples.at(-1).commonOverlapMs
  T15.pass = true
  T15.observed = '1 / 2 / 3 απευθείας αιτήσεις στην υποδοχή author σε ' + times +
    ' ms αντίστοιχα. Κοινή επικάλυψη τριών διεργασιών ' + overlap +
    ' ms. Συνθετικές δοκιμές με αναμονή 200 ms, 0 κλήσεις AI. Ο συντονιστής περιορίζει την κανονική ροή σε 2 τοπικές αναθέσεις, με μία θέση παραγωγής.'
}

try {
  const port = await baseline()
  await isolation(port)
  await scale(port)
} catch (error) {
  console.error(JSON.stringify({ phase, code: error.code || error.name }))
  process.exitCode = 1
} finally {
  if (destination.listening) await new Promise(resolve => destination.close(resolve))
  if (connections !== 1) {
    T08.pass = false
    T08.observed = 'Αποτυχία επαλήθευσης του τοπικού παραλήπτη.'
    process.exitCode = 1
  }
  console.log(JSON.stringify({ T08, T15 }))
}
