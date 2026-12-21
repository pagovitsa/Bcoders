export function probes(fn) {
  const job = { project: 'north', version: 7, generation: 3 }
  const artifact = { task: 'export', digest: 'c781' }
  const approval = (role, checks) => ({
    ...job, artifact: artifact.task, digest: artifact.digest,
    actor: role, reviewer: role, passed: true, evidence: { checks }
  })
  const qa = approval('qa', 1)
  const review = approval('review', 4)
  const accepts = (rows, expected) => fn(job, artifact, rows) === expected

  try {
    if (!accepts([qa, review], true) || !accepts([review, qa], true)) return false
    if (!accepts([], false) || !accepts([qa, qa], false) ||
        !accepts([review, review], false)) return false
    // Neither a failed first match nor a stale last match cancels a valid pair.
    if (!accepts([
      { ...qa, passed: false }, review, qa, { ...review, version: 6 }
    ], true)) return false

    // Break one binding at a time, keeping the other role valid.
    for (const [target, peer, delta] of [[qa, review, -1], [review, qa, 1]]) {
      const faults = [
        { reviewer: peer.reviewer }, { actor: peer.actor },
        { project: 'south' }, { version: job.version + delta },
        { generation: job.generation + delta }, { digest: 'c782' },
        { artifact: 'import' }, { passed: false }, { evidence: { checks: 0 } }
      ]
      for (const fault of faults) {
        if (!accepts([peer, { ...target, ...fault }], false)) return false
      }
    }
    return true
  } catch {
    return false
  }
}

export function resume(s) {
  if (s.cancelled) return 'cancel'
  if (s.delivered) return 'done'
  if (s.paused) return 'pause'
  if (s.lease === 'foreign') return 'wait'

  // Resolve uncertain effects before trusting progress or reacquiring a lease.
  if (s.aiOutcome === 'unknown' || s.writeOutcome === 'unknown') return 'reconcile'
  if (s.writeOutcome === 'confirmed') return 'done'
  if (s.lease !== 'mine') return 'acquire'

  switch (s.phase) {
    case 'ai':
      if (s.aiOutcome === 'confirmed') return 'build'
      return s.proFresh && s.zeroCost && s.quotaOK && !s.aiPaused ? 'ai' : 'wait'
    case 'build':
    case 'qa':
      return s.phase
    case 'deliver':
      return s.versionOK && s.digestOK && s.independent && s.qaOK ? 'deliver' : 'hold'
    default:
      return 'hold'
  }
}
