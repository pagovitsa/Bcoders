import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { accountBinding, evaluate, validateRequest } from './policy.mjs'
import { env, verifyEnvironment } from './protocol.mjs'

const now = Date.UTC(2026, 11, 21, 12)
const session = { requiresOpenaiAuth: true, account: { type: 'chatgpt', planType: 'pro', email: 'private@example.invalid' }, userId: 'private-id' }
const pin = accountBinding(session, "fixture")
const task = { action: 'exec', kind: 'project', goal: 'synthetic', project: 'demo', attempt: 'a1', expected: 2 }
const run = (options = {}, request = task, time = now) =>
  evaluate({ session, measuredAt: now, ...options }, request, time)
const held = (result, code) => {
  assert.equal(result.allowed, false)
  assert.ok(result.reasons.includes(code), result.reasons.join(','))
  assert.ok(!JSON.stringify(result).includes('private'))
}

test('T17 · rejects environment contamination, arbitrary commands and obsolete commands before CLI', () => {
  verifyEnvironment(env)
  for (const key of ['OPENAI_API_KEY', 'CODEX_API_KEY', 'CODEX_ACCESS_TOKEN', 'OPENAI_BASE_URL',
    'HTTPS_PROXY', 'NODE_OPTIONS', 'MODEL_PROVIDER', 'LD_PRELOAD', 'CODEX_BIN', 'CODEX_HOME', 'PATH']) {
    assert.throws(() => verifyEnvironment({ ...env, [key]: 'private' }), /ENV_HOLD/)
  }
  validateRequest(task)
  validateRequest({ action: 'check' })
  assert.throws(() => validateRequest({ action: 'confirm' }), /INVALID_REQUEST/)
  for (const override of [{ action: 'confirm' }, { action: 'enable' }, { action: 'confirm', ack: true },
    { provider: 'new' }, { goal: '' }, { goal: 'x'.repeat(16385) }, { expected: 0 }, { expected: Infinity },
    { expected: '1' }, { kind: 'cli' }, { project: '../' }, { attempt: null }]) {
    assert.throws(() => validateRequest({ ...task, ...override }), /INVALID_REQUEST/)
  }
  const proc = spawnSync(process.execPath, [fileURLToPath(new URL('gate.mjs', import.meta.url))], {
    input: JSON.stringify(task) + '\n', encoding: 'utf8', env: { ...env, CODEX_API_KEY: 'private' },
  })
  assert.equal(proc.status, 0)
  assert.equal(proc.stderr, '')
  held(JSON.parse(proc.stdout), 'ENV_HOLD')
  const interactive = spawnSync(process.execPath, [fileURLToPath(new URL('login.mjs', import.meta.url))], {
    encoding: 'utf8', env, input: '',
  })
  assert.equal(interactive.status, 1)
  assert.equal(interactive.stdout, '')
  assert.match(interactive.stderr, /τοπικό τερματικό/)
})

test('T17 · explicit Pro, changed account, alternate provider and unknown identity', () => {
  assert.equal(run().allowed, true)
  assert.ok(!JSON.stringify(run()).includes('private'))
  assert.ok(!pin.includes('private'))
  for (const account of [null, {}, { type: 'apiKey' }, { type: 'amazonBedrock' },
    { type: 'gcp' }, { ...session.account, planType: 'plus' }, { ...session.account, planType: 'unknown' }]) {
    held(run({ session: { ...session, account } }), 'AUTH_REQUIRED')
  }
  held(run({ session: { ...session, requiresOpenaiAuth: false } }), 'AUTH_REQUIRED')
  assert.notEqual(accountBinding({ ...session, userId: 'another' }, 'fixture'), pin)
  assert.notEqual(accountBinding(session, 'another'), pin)
  assert.throws(() => accountBinding(null, 'fixture'), /AUTH_REQUIRED/)
})

test('T18 · a valid Pro session needs no additional account metadata', () => {
  const result = run()
  assert.deepEqual(Object.keys(result).sort(), ['allowed','auth','checkedAt','plan','reason','reasons'])
  assert.equal(result.checkedAt, new Date(now).toISOString())
  assert.equal(result.plan, 'pro')
  assert.equal(result.auth, 'chatgpt')
})

test('T18 · stale, future, malformed or missing identity timestamps fail closed', () => {
  assert.equal(run({ measuredAt: now - 60_000 }).allowed, true)
  for (const measuredAt of [now - 60_001, now + 1, null, NaN, undefined]) held(run({ measuredAt }), 'AUTH_REQUIRED')
})

test('T19 · assignment category and size do not set local usage limits', () => {
  for (const kind of ['critical', 'project', 'research']) {
    for (const expected of [1, 8, 100]) assert.equal(run({}, { ...task, kind, expected }).allowed, true)
  }
})

test('T19 · elapsed time never replaces a fresh identity check', () => {
  const later = now + 86400_001
  held(run({}, task, later), 'AUTH_REQUIRED')
  assert.equal(run({ measuredAt: later }, task, later).allowed, true)
})

test('T20 · identity includes the owner and workspace without exposing either', () => {
  for (const account of [{ ...session.account, email: 'new@example.invalid' }, { ...session.account, workspaceName: 'team' }]) {
    const changed = accountBinding({ ...session, account }, 'fixture')
    assert.notEqual(changed, pin)
    assert.match(changed, /^[a-f0-9]{64}$/)
  }
  assert.equal(accountBinding(session, 'fixture'), pin)
})

test('T21 · reconnection requires Pro identity', () => {
  held(run({ session: null }), 'AUTH_REQUIRED')
  held(run({ session: { ...session, userId: undefined, account: {type:'chatgpt',planType:'pro'} } }), 'AUTH_REQUIRED')
  assert.equal(run().allowed, true)
})
