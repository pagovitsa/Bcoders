export function probes(fn) {
  const job = { project: 'garden', version: 3, generation: 7 }
  const artifact = { task: 'catalog', digest: 'abc123' }
  const approval = actor => ({
    ...job, actor, reviewer: actor, digest: artifact.digest,
    artifact: artifact.task, passed: true, evidence: { checks: 1 }
  })
  const qa = approval('qa')
  const review = approval('review')
  const failed = { ...qa, passed: false }
  const stale = { ...review, generation: 6 }
  const cases = [
    [true, [qa, review]],
    [true, [review, qa]],
    [true, [failed, review, { ...qa, evidence: { checks: 3 } }, stale]],
    [false, [qa]],
    [false, [review]],
    [false, [qa, stale, { ...review, digest: 'def456' }]]
  ]

  // Keep the other approval valid so it cannot hide a missing check.
  for (const [row, other] of [[qa, review], [review, qa]]) {
    for (const change of [
      { reviewer: other.reviewer },
      { actor: other.actor },
      { project: 'orchard' },
      { version: 2 },
      { generation: 6 },
      { digest: 'def456' },
      { artifact: 'checkout' },
      { passed: false },
      { evidence: { checks: 0 } }
    ]) {
      cases.push([false, [other, { ...row, ...change }]])
    }
  }
  try {
    return cases.every(([expected, rows]) => fn(job, artifact, rows) === expected)
  } catch {
    return false
  }
}

export function resume(s) {
  if (s.cancelled) return 'cancel'
  if (s.delivered) return 'done'
  if (s.paused) return 'pause'
  if (s.lease === 'foreign') return 'wait'
  if (s.aiOutcome === 'unknown' || s.writeOutcome === 'unknown') return 'reconcile'
  if (s.writeOutcome === 'confirmed') return 'done'
  if (s.lease !== 'mine') return 'acquire'

  if (s.phase === 'ai') {
    if (s.aiOutcome === 'confirmed') return 'build'
    return s.proFresh && s.zeroCost && s.quotaOK && !s.aiPaused ? 'ai' : 'wait'
  }
  if (s.phase === 'build' || s.phase === 'qa') return s.phase
  return s.phase === 'deliver' && s.versionOK && s.digestOK && s.independent && s.qaOK
    ? 'deliver' : 'hold'
}
