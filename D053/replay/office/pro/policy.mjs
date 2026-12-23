import { createHash } from 'node:crypto'

const messages = {
  INVALID_REQUEST: 'Η εντολή δεν είναι έγκυρη.',
  ENV_HOLD: 'Μη επιτρεπόμενο περιβάλλον ή ταυτότητα υπηρεσίας.',
  CONFIG_HOLD: 'Ελέγξτε την έκδοση, τον πάροχο και την απομόνωση του Codex.',
  SLOT_BUSY: 'Δεν αποδείχθηκε αποκλειστική κατοχή της θέσης Codex.',
  AUTH_REQUIRED: 'Απαιτείται επαληθευμένη σύνδεση ChatGPT Pro στη VM.',
  ACCOUNT_CHANGED: 'Άλλαξε η ταυτότητα ή το πρόγραμμα. Απαιτείται νέα επιβεβαίωση.',
  QUOTA_HOLD: 'Εξαντλήθηκε όριο ή η υπηρεσία δεν επιτρέπει κανονική χρήση.',
  NETWORK_HOLD: 'Δεν ολοκληρώθηκε η επικοινωνία. Θα χρειαστεί νέος έλεγχος.',
  EXEC_TIMEOUT: 'Έληξε ο χρόνος. Απαιτείται συμφωνία πριν από επανάληψη.',
  CONTEXT_HOLD: 'Το πλαίσιο εξαντλήθηκε. Απαιτείται μικρότερη ανάθεση.',
  APPROVAL_HOLD: 'Ζητήθηκε μη επιτρεπόμενη ενέργεια ή έγκριση.',
  INVALID_OUTPUT: 'Ελλιπής ροή ή μη έγκυρο αποτέλεσμα. Απαιτείται έλεγχος της απόπειρας.',
}

export function status(reasons, data = {}) {
  const unique = [...new Set(reasons)]
  return {
    checkedAt: new Date().toISOString(),
    auth: null, plan: null,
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
  const { action, project, attempt, goal, kind, expected } = input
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
export function accountBinding(session, salt) {
  requireSafe(isPro(session) && nonempty(salt), 'AUTH_REQUIRED')
  const { userId, account: { email, planType, workspaceName } } = session
  return createHash('sha256').update(JSON.stringify([salt, userId, email, planType, workspaceName])).digest('hex')
}

export function evaluate({ session, measuredAt }, request, now = Date.now()) {
  const valid = isPro(session) && Number.isSafeInteger(measuredAt)
    && measuredAt >= 0 && measuredAt <= now && now - measuredAt <= 60_000
  return valid ? status([], {
    checkedAt: new Date(measuredAt).toISOString(), auth: 'chatgpt', plan: 'pro',
  }) : status(['AUTH_REQUIRED'])
}
