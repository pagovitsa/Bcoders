export function decide(x: Record<string, unknown>): string {
  type Kind = 'desktop' | 'mobile' | 'text'
  type Capture = { attempt: number; complete: unknown; stamp: unknown }
  const latest: Partial<Record<Kind, Capture>> = {}
  const items: readonly unknown[] = Array.isArray(x.items) ? x.items : []

  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const { kind, attempt, complete, stamp } = item as Record<string, unknown>
    if (kind !== 'desktop' && kind !== 'mobile' && kind !== 'text') continue
    if (typeof attempt !== 'number' || !Number.isInteger(attempt) || attempt < 1) continue
    if (attempt >= (latest[kind]?.attempt ?? 0)) {
      latest[kind] = { attempt, complete, stamp }
    }
  }

  const imagesBlocked = latest.desktop?.stamp === 'fail' || latest.mobile?.stamp === 'fail'
  const passed = (row?: Capture) => row?.complete === true && row.stamp === 'pass'
  const hasImage = !imagesBlocked && (passed(latest.desktop) || passed(latest.mobile))
  const request = x.request === 'mobile' || x.request === 'text' ? x.request : 'desktop'
  const order: Kind[] = [request, 'desktop', 'mobile', 'text']

  for (const kind of order) {
    const row = latest[kind]
    if (!row || row.complete !== true) continue
    if (kind !== 'text' && imagesBlocked) continue
    const pendingFallback = kind === 'text' && row.stamp === 'pending' && !hasImage
    if (row.stamp !== 'pass' && !pendingFallback) continue
    return x.explain === true ? kind + '@' + BigInt(row.attempt).toString() : kind
  }
  return x.explain === true ? 'none@-' : 'none'
}
