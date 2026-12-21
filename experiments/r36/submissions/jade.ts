export function decide(x: Record<string, unknown>): string {
  const { job, ticks, cancelled, explain, blockers, receipt } = x
  const help = explain === true

  if (cancelled === true) return help ? "archive" : "cancelled"
  if (receipt === job) return help ? "inspect" : "duplicate"
  if (typeof ticks !== "number" || ticks <= 0) return help ? "renew" : "stale"
  if (Array.isArray(blockers) && blockers.some(note => note.trim() !== "")) {
    return help ? "resolve" : "blocked"
  }
  return help ? "submit" : "send"
}
