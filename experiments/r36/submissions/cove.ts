export function decide(x: Record<string, unknown>): string {
  const kinds = ['desktop', 'mobile', 'text']
  type Capture = { attempt: number; complete: boolean; stamp: unknown }
  const latest = new Map<string, Capture>()

  for (const row of Array.isArray(x.items) ? x.items : []) {
    if (!row || typeof row !== 'object') continue
    const { kind, attempt, complete, stamp } = row as Record<string, unknown>
    if (typeof kind !== 'string' || !kinds.includes(kind)) continue
    if (typeof attempt !== 'number' || !Number.isInteger(attempt) || attempt < 1) continue
    // Equal attempts replace the earlier capture, even if the new one failed.
    if (attempt >= (latest.get(kind)?.attempt ?? 0)) {
      latest.set(kind, { attempt, complete: complete === true, stamp })
    }
  }

  const imagesBlocked = latest.get('desktop')?.stamp === 'fail'
    || latest.get('mobile')?.stamp === 'fail'
  function qualifies(kind: string): boolean {
    const item = latest.get(kind)
    if (!item?.complete) return false
    if (kind !== 'text') return !imagesBlocked && item.stamp === 'pass'
    return item.stamp === 'pass'
      || (item.stamp === 'pending' && !qualifies('desktop') && !qualifies('mobile'))
  }

  const request = typeof x.request === 'string' ? x.request : 'desktop'
  const chosen = [request, ...kinds].find(qualifies)
  if (!chosen) return x.explain === true ? 'none@-' : 'none'
  return x.explain === true ? chosen + '@' + latest.get(chosen)?.attempt : chosen
}
