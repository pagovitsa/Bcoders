# Independent builder contract

Work only in work/r27/experiments/r29-33/arms/YOUR-ID/. Two files rules.mjs (6000 UTF-8 bytes total for both functions) and approach.md (max 260 words explaining coverage and tradeoffs). No execution by the builder. Parent runs identical VM checks on all sealed entries. No dependencies, imports, Date, timers, randomness, I/O, source/stack introspection, global state, mutation of inputs or test-specific hacks. Public implementation under test, copied exactly from runtime/policy.mjs

```js
export function reviewValid(job,artifact,rows){
 return ['qa','review'].every(actor=>rows.some(r=>r.reviewer===actor&&r.actor===actor&&
   r.project===job.project&&r.version===job.version&&r.generation===job.generation&&
   r.digest===artifact.digest&&r.artifact===artifact.task&&r.passed===true&&r.evidence.checks>0))
}
```

Export function probes(fn) returning true only when your checks all pass, false when any expected result differs or a call throws. Maximum 24 invocations total per instance. Use plain valid shapes, string identities/projects/tasks/digests, positive integer versions/generations, boolean passed, nonnegative integer checks. No checking implementation identity. Include positives.

Export function resume(s) returning a single string for each snapshot below. All fields are present with booleans except enums. Decide in the stated priority from our office policy. Input is a read-only object. You may structure implementation independently.

- cancelled → 'cancel'. delivered → 'done'. paused → 'pause'. No action even if another condition could allow it.
- lease is 'mine', 'foreign', 'expired' or 'none'. A live foreign lease → 'wait'. An ambiguous external attempt (aiOutcome or writeOutcome equal 'unknown') → 'reconcile', never replay blindly. Both fields otherwise are 'none' or 'confirmed'. A confirmed write is authoritative → 'done'. If lease is expired or none and no earlier rule applied, return 'acquire' before work.
- With lease mine, phase is 'ai', 'build', 'qa' or 'deliver'. From ai only, confirmed AI result → 'build'. Otherwise require all proFresh, zeroCost, quotaOK and !aiPaused for 'ai', else 'wait'. No effect of AI flags on local stages.
- build → 'build'. qa → 'qa'. At deliver return 'deliver' only if versionOK, digestOK, independent and qaOK, else 'hold'.

Priorities are listed in order. Parent owns all harnesses and hidden fixtures. Output the two files, no other changes.
