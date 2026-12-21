function normalizeId(id: string): string {
  return id.trim().replace(/[A-Z]/g, letter => letter.toLowerCase())
}

function isUnresolved(note: string): boolean {
  const text = note.trim()
  return text !== "" && !text.startsWith("~")
}

export function decide(x: Record<string, unknown>): string {
  const { job, ticks, cancelled, explain, blockers, receipt } = x
  if (cancelled === true) return explain ? "archive" : "cancelled"

  const prior = typeof receipt === "string" ? normalizeId(receipt) : ""
  if (prior && typeof job === "string" && prior === normalizeId(job)) {
    return explain ? "inspect" : "duplicate"
  }

  // QA reserves the last two ticks for recording results.
  if (typeof ticks !== "number" || ticks <= 2) return explain ? "renew" : "stale"
  if (Array.isArray(blockers) && blockers.some(isUnresolved)) {
    return explain ? "resolve" : "blocked"
  }
  return explain ? "submit" : "send"
}
