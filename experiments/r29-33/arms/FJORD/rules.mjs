export function probes(fn) {
  const job = { project: 'Atlas', version: 4, generation: 7 }
  const artifact = { task: 'T-12', digest: 'abc123' }
  const approval = actor => ({
    ...job, reviewer: actor, actor, artifact: artifact.task, digest: artifact.digest,
    passed: true, evidence: { checks: 1 }
  })
  const qa = approval('qa')
  const review = approval('review')
  const accepts = rows => fn(job, artifact, rows) === true
  const refuses = rows => fn(job, artifact, rows) === false

  try {
    if (!accepts([qa, review])) return false
    // Neither order nor unrelated failures may invalidate a complete pair.
    if (!accepts([
      { ...qa, passed: false }, { ...review, version: 3 },
      { ...review, evidence: { checks: 3 } }, { ...qa, evidence: { checks: 2 } },
      { ...review, passed: false }, { ...qa, generation: 6 }
    ])) return false

    if (!refuses([]) || !refuses([qa, { ...qa }]) || !refuses([review, { ...review }])) {
      return false
    }

    for (const row of [qa, review]) {
      const other = row === qa ? review : qa
      const changes = [
        { reviewer: other.reviewer }, { actor: 'worker' },
        { project: 'atlas' }, { version: 3 }, { generation: 6 },
        { digest: 'abc124' }, { artifact: 'T-120' },
        { passed: false }, { evidence: { checks: 0 } }
      ]
      for (const change of changes) {
        const invalid = { ...row, ...change }
        if (!refuses(row === qa ? [invalid, review] : [qa, invalid])) return false
      }
    }

    // Evidence from a failed check cannot complete a different approval.
    return refuses([qa, { ...review, passed: false }, { ...review, evidence: { checks: 0 } }])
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
  if (s.phase === 'deliver') {
    return s.versionOK && s.digestOK && s.independent && s.qaOK ? 'deliver' : 'hold'
  }
  return s.phase
}
