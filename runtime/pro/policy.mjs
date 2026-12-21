import { createHash, randomBytes } from 'node:crypto'

const messages = {
  INVALID_REQUEST: 'Η ανάθεση ή η εντολή επιβεβαίωσης δεν είναι έγκυρη.',
  ENV_HOLD: 'Μη επιτρεπόμενο περιβάλλον ή ταυτότητα υπηρεσίας.',
  CONFIG_HOLD: 'Ελέγξτε την έκδοση, τον πάροχο και την απομόνωση του Codex.',
  SLOT_BUSY: 'Δεν αποδείχθηκε αποκλειστική κατοχή της θέσης Codex.',
  AUTH_REQUIRED: 'Απαιτείται επαληθευμένη σύνδεση ChatGPT Pro στη VM.',
  ACCOUNT_CHANGED: 'Άλλαξε η ταυτότητα ή το πρόγραμμα. Απαιτείται νέα επιβεβαίωση.',
  CREDIT_HOLD: 'Ελέγξτε το Automatic Reload και τις πρόσθετες πιστώσεις στο Usage. Απαιτείται έγκυρη δήλωση 24 ωρών.',
  QUOTA_UNKNOWN: 'Λείπει αξιόπιστη νέα μέτρηση. Ελέγξτε Usage ή /status.',
  QUOTA_HOLD: 'Εξαντλήθηκε όριο ή η υπηρεσία δεν επιτρέπει κανονική χρήση.',
  RESERVE_HOLD: 'Η εκτίμηση της εργασίας δεν αφήνει το απόθεμα 10%.',
  PRIORITY_HOLD: 'Η κατηγορία ή το μέγεθος της εργασίας υπερβαίνει το διαθέσιμο περιθώριο.',
  NETWORK_HOLD: 'Δεν ολοκληρώθηκε η επικοινωνία. Θα χρειαστεί νέος έλεγχος.',
  EXEC_TIMEOUT: 'Έληξε ο χρόνος. Απαιτείται συμφωνία πριν από επανάληψη.',
  CONTEXT_HOLD: 'Το πλαίσιο εξαντλήθηκε. Απαιτείται μικρότερη ανάθεση.',
  APPROVAL_HOLD: 'Ζητήθηκε μη επιτρεπόμενη ενέργεια ή έγκριση.',
  INVALID_OUTPUT: 'Ελλιπής ροή ή μη έγκυρο αποτέλεσμα. Απαιτείται έλεγχος της απόπειρας.',
}

export function status(reasons, data = {}) {
  const unique = [...new Set(reasons)]
  return {
    checkedAt: new Date().toISOString(), remaining: null, windows: [], reserve: 10,
    confirmedAt: null, expiresAt: null, auth: null, plan: null, tier: null, limitSource: null,
    ...data, allowed: !unique.length, reasons: unique,
    reason: unique.map(r => messages[r]).join(' ') || 'Οι έλεγχοι Pro πέρασαν.',
  }
}

export function requireSafe(ok, code) {
  if (!ok) throw new Error(code)
}

export function failure(e, fallback) {
  return Object.hasOwn(messages, e?.message) ? e.message : fallback
}

const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const keysIn = (x, fields) => isObject(x) && Object.keys(x).every(k => fields.includes(k))
const nonempty = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 512

export function validateRequest(input) {
  requireSafe(isObject(input), 'INVALID_REQUEST')
  const { action, project, attempt, goal, kind, expected, ack } = input
  if (action === 'confirm') {
    requireSafe(keysIn(input, ['action', 'ack']) && ack === 'MY_PRO_NO_RELOAD_NO_CREDITS_24H', 'INVALID_REQUEST')
    return
  }
  requireSafe(keysIn(input, ['action', 'project', 'attempt', 'goal', 'kind', 'expected']), 'INVALID_REQUEST')
  if (action === 'check') return
  const validId = x => typeof x === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(x)
  requireSafe(action === 'exec' && validId(project) && validId(attempt)
    && typeof goal === 'string' && goal.trim() && !goal.includes('\0') && Buffer.byteLength(goal) <= 16384
    && ['project', 'critical', 'research'].includes(kind)
    && Number.isFinite(expected) && expected > 0 && expected <= 100, 'INVALID_REQUEST')
}

export function isPro(session) {
  const a = session?.account
  return session?.requiresOpenaiAuth === true && a?.type === 'chatgpt' && a.planType === 'pro'
    && keysIn(a, ['type', 'planType', 'email', 'workspaceName'])
    && (session.userId == null || nonempty(session.userId)) && (a.email == null || nonempty(a.email))
    && (a.workspaceName == null || typeof a.workspaceName === 'string')
    && (nonempty(session.userId) || nonempty(a.email))
}

// The digest never leaves the dedicated account's private state directory.
function binding(session, limits, salt) {
  const { userId, account: { email, planType, workspaceName } } = session
  return createHash('sha256').update(JSON.stringify([salt, userId, email, planType, workspaceName, limits.accountId])).digest('hex')
}

const day = 86400_000
export function attest(session, limits, now) {
  requireSafe(isPro(session) && isObject(limits), 'AUTH_REQUIRED')
  const salt = randomBytes(16).toString('hex')
  return {
    salt, binding: binding(session, limits, salt), at: now, expires: now + day,
    source: 'owner-usage', automaticReload: false, extraCredits: false,
  }
}

function creditRisk(c) {
  if (c == null) return false // Missing official data always needs the owner's explicit attestation.
  return !keysIn(c, ['hasCredits', 'unlimited', 'balance']) || c.hasCredits !== false || c.unlimited !== false
    || (c.balance != null && (typeof c.balance !== 'string' || !/^0(?:\.0+)?$/.test(c.balance)))
}

const bucketKeys = ['limitId', 'limitName', 'normalModelSlug', 'planType', 'credits', 'individualLimit',
  'primary', 'secondary', 'rateLimitReachedType', 'spendControlReached']
const limitKeys = ['accountId', 'ordinaryUsageAllowed', 'rateLimits', 'rateLimitsByLimitId',
  'rateLimitResetCredits', 'rateLimitUpsell']

function quota(limits, measuredAt, now, holds) {
  const windows = []
  const multi = limits?.rateLimitsByLimitId
  const entries = multi == null ? [[null, limits?.rateLimits]] : isObject(multi) ? Object.entries(multi) : []
  const limitSource = multi == null ? 'rateLimits' : 'rateLimitsByLimitId'
  const unknown = () => holds.add('QUOTA_UNKNOWN')
  if (!keysIn(limits, limitKeys) || !isObject(limits?.rateLimits) || !entries.length || entries.length > 64
      || (limits?.accountId != null && !nonempty(limits.accountId))
      || !Number.isSafeInteger(measuredAt) || measuredAt > now || now - measuredAt > 60_000) unknown()
  if (limits?.ordinaryUsageAllowed === false) holds.add('QUOTA_HOLD')
  else if (limits?.ordinaryUsageAllowed !== true) unknown()

  // The legacy view can carry adverse account-level flags even with per-limit windows.
  for (const b of new Set([limits?.rateLimits, ...entries.map(([, b]) => b)])) {
    if (!keysIn(b, bucketKeys)) unknown()
    if (b?.planType != null && b.planType !== 'pro') holds.add('ACCOUNT_CHANGED')
    if (creditRisk(b?.credits) || b?.individualLimit != null || b?.spendControlReached === true
        || String(b?.rateLimitReachedType).includes('credits')) holds.add('CREDIT_HOLD')
    if (b?.rateLimitReachedType != null || b?.spendControlReached === true) holds.add('QUOTA_HOLD')
    if (b?.spendControlReached != null && typeof b.spendControlReached !== 'boolean') unknown()
    if (b?.primary?.usedPercent === 100 || b?.secondary?.usedPercent === 100) holds.add('QUOTA_HOLD')
  }

  for (const [i, [id, b]] of entries.entries()) {
    if (id !== null && (!nonempty(id) || (b?.limitId != null && b.limitId !== id))) unknown()
    if (b?.primary == null && b?.secondary == null) unknown()
    for (const window of ['primary', 'secondary']) {
      const row = b?.[window]
      if (row == null) continue
      const { usedPercent, resetsAt = null, windowDurationMins = null } = row
      if (!keysIn(row, ['usedPercent', 'resetsAt', 'windowDurationMins'])
          || !Number.isInteger(usedPercent) || usedPercent < 0 || usedPercent > 100
          || (resetsAt !== null && (!Number.isSafeInteger(resetsAt) || resetsAt * 1000 <= now || resetsAt > 9999999999))
          || (windowDurationMins !== null && (!Number.isSafeInteger(windowDurationMins) || windowDurationMins < 1))) {
        unknown()
        continue
      }
      windows.push({ bucket: i + 1, window, usedPercent, remaining: 100 - usedPercent, windowDurationMins, resetsAt })
    }
  }
  const remaining = holds.has('QUOTA_UNKNOWN') ? null : Math.min(...windows.map(w => w.remaining))
  return { windows, remaining, limitSource }
}

function prioritize(r, request, holds) {
  if (r == null) return null
  const { kind, expected } = request.action === 'exec' ? request : { kind: 'critical', expected: 0 }
  if (r <= 0) return 'exhausted'
  if (r <= 10 || r - expected < 10) holds.add('RESERVE_HOLD')
  if (r <= 10) return 'reserve'
  if ((r < 20 && (kind !== 'critical' || expected > 2))
      || (kind === 'research' && (r < 60 || (r < 80 && expected > 2)))) holds.add('PRIORITY_HOLD')
  return r >= 80 ? 'normal' : r >= 60 ? 'limited-research' : r >= 40 ? 'production' : r >= 20 ? 'active' : 'critical'
}

export function evaluate({ session, limits, measuredAt }, receipt, request, now = Date.now()) {
  const holds = new Set()
  const validLogin = isPro(session)
  if (!validLogin) holds.add('AUTH_REQUIRED')
  const usage = quota(limits, measuredAt, now, holds)
  const tier = prioritize(usage.remaining, request, holds)
  const matches = validLogin && isObject(limits) && receipt && typeof receipt.salt === 'string'
    && receipt.binding === binding(session, limits, receipt.salt)
  if (receipt && !matches) holds.add('ACCOUNT_CHANGED')
  if (!matches || receipt.source !== 'owner-usage' || receipt.automaticReload !== false || receipt.extraCredits !== false
      || !Number.isSafeInteger(receipt.at) || receipt.at > now || receipt.expires !== receipt.at + day
      || now >= receipt.expires || holds.has('ACCOUNT_CHANGED')) holds.add('CREDIT_HOLD')
  const confirmed = !holds.has('CREDIT_HOLD')
  return status(holds, {
    ...usage, tier, checkedAt: new Date(Number.isSafeInteger(measuredAt) && Math.abs(measuredAt) <= 8.64e15 ? measuredAt : now).toISOString(),
    auth: validLogin ? 'chatgpt' : null, plan: validLogin ? 'pro' : null,
    confirmedAt: confirmed ? new Date(receipt.at).toISOString() : null,
    expiresAt: confirmed ? new Date(receipt.expires).toISOString() : null,
  })
}
