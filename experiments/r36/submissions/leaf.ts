export function decide(x: Record<string, unknown>): string {
  const kinds = ["desktop", "mobile", "text"];
  const request = x.request === "mobile" || x.request === "text" ? x.request : "desktop";
  const latest = new Map<string, number>();

  for (const item of Array.isArray(x.items) ? x.items : []) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const { kind, complete, stamp, attempt } = item;
    if (!kinds.includes(kind) || complete !== true || stamp !== "pass") continue;
    if (!Number.isInteger(attempt) || attempt <= 0) continue;

    // Keep the latest qualifying capture for each view independently.
    if (attempt > (latest.get(kind) ?? 0)) latest.set(kind, attempt);
  }

  const chosen = latest.has(request) ? request : kinds.find(kind => latest.has(kind));
  if (!chosen) return x.explain === true ? "none@-" : "none";
  return x.explain === true ? chosen + "@" + latest.get(chosen) : chosen;
}
