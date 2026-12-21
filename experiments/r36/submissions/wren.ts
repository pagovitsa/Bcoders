export function decide(x: Record<string, unknown>): string {
  const nextStep = {
    cancelled: "archive",
    duplicate: "inspect",
    stale: "renew",
    blocked: "resolve",
    send: "submit",
  };

  function normalizeId(value: unknown): string {
    return typeof value === "string"
      ? value.trim().replace(/[A-Z]/g, letter => letter.toLowerCase())
      : "";
  }

  function unresolved(note: unknown): boolean {
    if (typeof note !== "string") return false;
    const text = note.trim();
    return text !== "" && !text.startsWith("~");
  }

  function status(): keyof typeof nextStep {
    if (x.cancelled === true) return "cancelled";
    const receipt = normalizeId(x.receipt);
    if (receipt && receipt === normalizeId(x.job)) return "duplicate";

    // The final two ticks are reserved for recording results.
    if (typeof x.ticks !== "number" || x.ticks <= 2) return "stale";
    if (Array.isArray(x.blockers) && x.blockers.some(unresolved)) return "blocked";
    return "send";
  }

  const result = status();
  return x.explain === true ? nextStep[result] : result;
}
