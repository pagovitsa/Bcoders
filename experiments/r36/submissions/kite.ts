type Kind = 'desktop' | 'mobile' | 'text'
type Capture = { attempt: number, complete: boolean, stamp: unknown }

function isKind(value: unknown): value is Kind {
  return value === 'desktop' || value === 'mobile' || value === 'text'
}

export function decide(x: Record<string, unknown>): string {
  const latest: Partial<Record<Kind, Capture>> = {}
  for (const item of Array.isArray(x.items) ? x.items : []) {
    if (!item || typeof item !== 'object') continue
    const { kind, attempt, complete, stamp } = item as Record<string, unknown>
    if (!isKind(kind) || typeof attempt !== 'number' || !Number.isInteger(attempt) || attempt < 1) continue
    // Replace on ties so the last capture controls approval and completeness.
    if (attempt >= (latest[kind]?.attempt ?? 0)) {
      latest[kind] = { attempt, complete: complete === true, stamp }
    }
  }

  const blocked = latest.desktop?.stamp === 'fail' || latest.mobile?.stamp === 'fail'
  function imageQualifies(kind: 'desktop' | 'mobile'): boolean {
    const image = latest[kind]
    return !blocked && image?.complete === true && image.stamp === 'pass'
  }

  const requested = isKind(x.request) ? x.request : 'desktop'
  const order: Kind[] = [requested, 'desktop', 'mobile', 'text']
  for (const kind of order) {
    const capture = latest[kind]
    if (!capture?.complete) continue
    if (kind === 'text') {
      const fallback = capture.stamp === 'pending' && !imageQualifies('desktop') && !imageQualifies('mobile')
      if (capture.stamp !== 'pass' && !fallback) continue
    } else if (!imageQualifies(kind)) continue
    return x.explain === true ? kind + '@' + capture.attempt : kind
  }
  return x.explain === true ? 'none@-' : 'none'
}
