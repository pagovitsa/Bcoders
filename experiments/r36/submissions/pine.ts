type Kind = 'desktop' | 'mobile' | 'text'

type Capture = {
  kind: Kind
  attempt: number
  complete: boolean
  stamp: 'pass' | 'pending' | 'fail'
}

function isKind(value: unknown): value is Kind {
  return value === 'desktop' || value === 'mobile' || value === 'text'
}

function isCapture(value: unknown): value is Capture {
  return typeof value === 'object' && value !== null
    && 'kind' in value && isKind(value.kind)
    && 'attempt' in value && typeof value.attempt === 'number'
    && Number.isInteger(value.attempt) && value.attempt > 0
    && 'complete' in value && typeof value.complete === 'boolean'
    && 'stamp' in value
    && (value.stamp === 'pass' || value.stamp === 'pending' || value.stamp === 'fail')
}

export function decide(x: Record<string, unknown>): string {
  const latest: Partial<Record<Kind, Capture>> = {}
  const items: unknown[] = Array.isArray(x.items) ? x.items : []
  for (const item of items) {
    if (!isCapture(item)) continue
    const previous = latest[item.kind]
    if (!previous || item.attempt >= previous.attempt) latest[item.kind] = item
  }

  const { desktop, mobile, text } = latest
  const imagesBlocked = desktop?.stamp === 'fail' || mobile?.stamp === 'fail'
  function imageQualifies(image: Capture | undefined): boolean {
    return !imagesBlocked && image?.complete === true && image.stamp === 'pass'
  }

  const hasImage = imageQualifies(desktop) || imageQualifies(mobile)
  const textQualifies = text?.complete === true
    && (text.stamp === 'pass' || (text.stamp === 'pending' && !hasImage))

  const request = isKind(x.request) ? x.request : 'desktop'
  const order = new Set<Kind>([request, 'desktop', 'mobile', 'text'])
  for (const kind of order) {
    const item = latest[kind]
    if (!item || !(kind === 'text' ? textQualifies : imageQualifies(item))) continue
    return x.explain === true ? kind + '@' + item.attempt : kind
  }
  return x.explain === true ? 'none@-' : 'none'
}
