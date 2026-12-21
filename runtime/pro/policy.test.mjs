import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { attest, evaluate, validateRequest } from './policy.mjs'
import { env, verifyEnvironment } from './protocol.mjs'

const now = Date.UTC(2026, 11, 21, 12)
const session = { requiresOpenaiAuth: true, account: { type: 'chatgpt', planType: 'pro', email: 'private@example.invalid' }, userId: 'private-id' }
const window = (remaining, mins = 300) => ({ usedPercent: 100 - remaining, resetsAt: now / 1000 + 500, windowDurationMins: mins })
const credits = { hasCredits: false, balance: '0.00', unlimited: false }
const limits = { ordinaryUsageAllowed: true, accountId: 'private-account', rateLimits: { primary: window(91), credits } }
const receipt = attest(session, limits, now)
const task = { action: 'exec', kind: 'project', goal: 'synthetic', project: 'demo', attempt: 'a1', expected: 2 }
const run = (options = {}, proof = receipt, request = task, time = now) =>
  evaluate({ session, limits, measuredAt: now, ...options }, proof, request, time)
const held = (result, code) => {
  assert.equal(result.allowed, false)
  assert.ok(result.reasons.includes(code), result.reasons.join(','))
  assert.ok(!JSON.stringify(result).includes('private'))
}

test('T17 · rejects environment contamination, arbitrary commands and missing owner acknowledgement before CLI', () => {
  verifyEnvironment(env)
  for (const key of ['OPENAI_API_KEY', 'CODEX_API_KEY', 'CODEX_ACCESS_TOKEN', 'OPENAI_BASE_URL',
    'HTTPS_PROXY', 'NODE_OPTIONS', 'MODEL_PROVIDER', 'LD_PRELOAD', 'CODEX_BIN', 'CODEX_HOME', 'PATH']) {
    assert.throws(() => verifyEnvironment({ ...env, [key]: 'private' }), /ENV_HOLD/)
  }
  validateRequest(task)
  validateRequest({ action: 'check' })
  validateRequest({ action: 'confirm', ack: 'MY_PRO_NO_RELOAD_NO_CREDITS_24H' })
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
  assert.ok(!JSON.stringify(receipt).includes('private'))
  for (const account of [null, {}, { type: 'apiKey' }, { type: 'amazonBedrock' },
    { type: 'gcp' }, { ...session.account, planType: 'plus' }, { ...session.account, planType: 'unknown' }]) {
    held(run({ session: { ...session, account } }), 'AUTH_REQUIRED')
  }
  held(run({ session: { ...session, requiresOpenaiAuth: false } }), 'AUTH_REQUIRED')
  held(run({ session: { ...session, userId: 'another' } }), 'ACCOUNT_CHANGED')
  held(run({ limits: { ...limits, accountId: 'another' } }), 'ACCOUNT_CHANGED')
  held(run({ limits: { ...limits, rateLimits: { ...limits.rateLimits, planType: 'plus' } } }), 'CREDIT_HOLD')
})

test('T18 · most restrictive primary or secondary, per-limit view, legacy fallback and special limits', () => {
  const multiple = { ...limits, rateLimitsByLimitId: {
    private: { primary: window(68), secondary: window(78, 10080) },
    second: { primary: window(34, 10080), secondary: window(22, 300) },
  } }
  const result = run({ limits: multiple })
  assert.equal(result.remaining, 22)
  assert.equal(result.windows.length, 4)
  assert.equal(result.limitSource, 'rateLimitsByLimitId')
  assert.equal(run().limitSource, 'rateLimits')
  assert.equal(run().remaining, 91)
  assert.ok(!JSON.stringify(result).includes('private'))
  multiple.rateLimitsByLimitId.second.rateLimitReachedType = 'rate_limit_reached'
  held(run({ limits: multiple }), 'QUOTA_HOLD')
  held(run({ limits: { ...limits, ordinaryUsageAllowed: false } }), 'QUOTA_HOLD')
  held(run({ limits: { ...limits, ordinaryUsageAllowed: null } }), 'QUOTA_UNKNOWN')
  held(run({ limits: { ...limits, ordinaryUsageAllowed: undefined } }), 'QUOTA_UNKNOWN')
})

test('T18 · stale, future, malformed, missing or ambiguous snapshots fail closed', () => {
  for (const invalid of [{}, { ...limits, rateLimitsByLimitId: {} }, { ...limits, rateLimitsByLimitId: [] },
    { ...limits, rateLimitsByLimitId: { first: limits.rateLimits, second: {} } },
    { ...limits, rateLimitsByLimitId: { one: { limitId: 'other', primary: window(92) } } },
    { ...limits, unexpectedLimit: true }, { ...limits, rateLimits: { primary: window(91), tertiary: {} } }]) {
    held(run({ limits: invalid }), 'QUOTA_UNKNOWN')
  }
  for (const primary of [{}, null, { usedPercent: -1 }, { usedPercent: 101 }, { usedPercent: '2' },
    { usedPercent: 1.5 }, { usedPercent: 40, resetsAt: now }, { usedPercent: 40, resetsAt: now / 1000 },
    { usedPercent: 1, windowDurationMins: 0 }]) {
    held(run({ limits: { ...limits, rateLimits: { primary } } }), 'QUOTA_UNKNOWN')
  }
  assert.equal(run({ measuredAt: now - 60_000 }).allowed, true)
  for (const measuredAt of [now - 60_001, now + 1, null, NaN, undefined]) held(run({ measuredAt }), 'QUOTA_UNKNOWN')
})

test('T19 · threshold table and reserve for the entire step including QA', () => {
  const at = (r, kind = 'critical', expected = 1) => run({
    limits: { ...limits, rateLimits: { primary: window(r) } },
  }, receipt, { ...task, kind, expected })
  for (const [r, tier] of [[81, 'normal'], [80, 'normal'], [60, 'limited-research'], [40, 'production'],
    [20, 'active'], [11, 'critical'], [10, 'reserve'], [1, 'reserve'], [0, 'exhausted']]) {
    assert.equal(at(r).tier, tier)
    assert.equal(at(r).allowed, r > 10)
  }
  held(at(11, 'critical', 2), 'RESERVE_HOLD')
  held(at(15, 'critical', 3), 'PRIORITY_HOLD')
  held(at(19, 'project'), 'PRIORITY_HOLD')
  assert.equal(at(20, 'project').allowed, true)
  held(at(59, 'research'), 'PRIORITY_HOLD')
  held(at(60, 'research', 3), 'PRIORITY_HOLD')
  assert.equal(at(60, 'research', 2).allowed, true)
  held(at(0), 'QUOTA_HOLD')
})

test('T19 · elapsed reset never unblocks without fresh official evidence', () => {
  const later = now + 501_000
  held(run({ measuredAt: later }, receipt, task, later), 'QUOTA_UNKNOWN')
  const refreshed = { ...limits, rateLimits: { primary: { ...window(83), resetsAt: later / 1000 + 600 } } }
  assert.equal(run({ measuredAt: later, limits: refreshed }, receipt, task, later).allowed, true)
})

test('T20 · credit risk, uncertain balance, missing reload attestation, expiry, reset credits separate', () => {
  for (const proof of [null, {}, { ...receipt, automaticReload: true }, { ...receipt, extraCredits: true },
    { ...receipt, extraCredits: undefined }, { ...receipt, expires: now + 90000000 }, attest(session, limits, now - 86400_000)]) {
    held(run({}, proof), 'CREDIT_HOLD')
  }
  for (const bad of [{}, { ...credits, balance: '0.01' }, { ...credits, balance: 0 }, { ...credits, balance: 'unknown' },
    { ...credits, hasCredits: true }, { ...credits, unlimited: true }, { ...credits, automaticReload: true }]) {
    held(run({ limits: { ...limits, rateLimits: { primary: window(90), credits: bad } } }), 'CREDIT_HOLD')
  }
  const missing = { ...limits, rateLimits: { primary: window(90) }, rateLimitResetCredits: { availableCount: 2 } }
  held(run({ limits: missing }, null), 'CREDIT_HOLD')
  assert.equal(run({ limits: missing }).allowed, true)
  const both = run({ limits: { ...limits, rateLimits: { primary: window(0), spendControlReached: true } } })
  held(both, 'CREDIT_HOLD')
  held(both, 'QUOTA_HOLD')
})

test('T21 · reconnection does not replace credit or rate verification', () => {
  held(run({ session: null }), 'AUTH_REQUIRED')
  held(run({}, null), 'CREDIT_HOLD')
  held(run({ limits: null }), 'QUOTA_UNKNOWN')
  assert.equal(run().allowed, true)
})
