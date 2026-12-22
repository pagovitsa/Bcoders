export function approve(patterns, facts) {
  if (typeof facts !== 'string' || !/^[01]{5}$/.test(facts) ||
      !Array.isArray(patterns) || patterns.length > 8 ||
      !patterns.every(p => typeof p === 'string' && /^[01-]{5}$/.test(p))) return false
  return patterns.some(p => [...p].every((v,i) => v === '-' || v === facts[i]))
}
