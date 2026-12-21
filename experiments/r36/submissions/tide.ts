function normalizeId(id: string): string {
  return id.trim().replace(/[A-Z]/g, letter => letter.toLowerCase());
}

function unresolved(note: string): boolean {
  const text = note.trim();
  return text !== "" && !text.startsWith("~");
}

export function decide(x: Record<string, unknown>): string {
  const next = {
    cancelled: "archive",
    duplicate: "inspect",
    stale: "renew",
    blocked: "resolve",
    send: "submit",
  };
  const result = (status: keyof typeof next) => x.explain === true ? next[status] : status;

  if (x.cancelled === true) return result("cancelled");
  const receipt = typeof x.receipt === "string" ? normalizeId(x.receipt) : "";
  if (receipt && receipt === normalizeId(x.job as string)) return result("duplicate");

  // QA reserves the last two ticks for recording results.
  if ((x.ticks as number) <= 2) return result("stale");
  if (Array.isArray(x.blockers) && x.blockers.some(unresolved)) return result("blocked");
  return result("send");
}
