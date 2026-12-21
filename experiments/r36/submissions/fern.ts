export function decide(x: Record<string, unknown>): string {
  const normalize = (id: string) =>
    id.trim().replace(/[A-Z]/g, letter => letter.toLowerCase())

  const next = {
    cancelled: 'archive',
    duplicate: 'inspect',
    stale: 'renew',
    blocked: 'resolve',
    send: 'submit',
  }
  const result = (status: keyof typeof next) =>
    x.explain === true ? next[status] : status

  if (x.cancelled === true) return result('cancelled')

  const receipt = typeof x.receipt === 'string' ? normalize(x.receipt) : ''
  if (receipt && typeof x.job === 'string' && receipt === normalize(x.job)) {
    return result('duplicate')
  }

  // Reserve the final two ticks for recording results.
  if (typeof x.ticks !== 'number' || x.ticks <= 2) return result('stale')

  const unresolved = (entry: string) => {
    const note = entry.trim()
    return note !== '' && !note.startsWith('~')
  }
  if (Array.isArray(x.blockers) && x.blockers.some(unresolved)) {
    return result('blocked')
  }
  return result('send')
}
