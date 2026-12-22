// Read the same isolated database snapshot for all four synthetic deliveries.
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {lab, pool, tx} from '/opt/bcoders/current/runtime/db.mjs'
import {activeBinding, activeProfile, assertActive} from '/opt/bcoders/office/company.mjs'
import {parameters} from '/opt/bcoders/office/evidence.mjs'
import {edition, handbook, validReview} from '/opt/bcoders/office/procedures.mjs'

assert(lab && existsSync('/run/p1-lab'), 'isolated lab required')
const ids = JSON.parse(readFileSync(0, 'utf8'))
assert.equal(new Set(ids).size, 4)
async function snapshot(c) {
  await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
  const active = await activeProfile(c)
  const {rows} = await c.query(`
    SELECT d.id,d.digest,d.evidence,m.body,j.context,
      (SELECT jsonb_agg(jsonb_build_object('attempt',lease,'stage',stage,'thread',result->>'thread',
            'assignment',r.data) ORDER BY started)
          FROM office_attempts a JOIN office_records r ON r.job=a.job AND r.version=a.job_version
          WHERE a.job=d.id AND r.kind='assigned' AND ended IS NOT NULL AND NOT revoked
          AND (stage='quality' OR result->>'accepted'='true')) AS attempts
    FROM office_deliveries d JOIN office_jobs j USING(id)
    JOIN office_project_requests p USING(id) JOIN office_messages m USING(id)
    JOIN office_validity($1,$2,$3,$4) v USING(id)
    WHERE d.id=ANY($5::uuid[]) AND v.kind='current' AND m.role='owner'
      AND NOT j.cancelled AND NOT j.paused AND NOT j.context ? 'withdrawn'
      AND encode(sha256(d.archive),'hex')=d.digest`, [...parameters(edition), ids])
  assert.equal(rows.length, 4, 'missing, revoked or stale delivery')
  const receipts = rows.map(({id,digest,evidence:e,body,context:x,attempts}) => {
    assertActive(x, id, active)
    assert.equal(x.plan.mode, 'A')
    assert(validReview(x) && x.critique.verdict === 'pass' && x.reviewed === e.sourceHash)
    assert.deepEqual(e.binding, {...activeBinding(id),job:id,attempt:attempts.at(-1).attempt,criteria:x.criteriaHash,
      artifact:digest,source:e.sourceHash})
    assert.deepEqual(x.plan.checks, e.checks)
    assert.deepEqual(x.route.map(r=>r.key), attempts.map(a=>a.stage))
    const assigned = attempts.map(({assignment, ...a},i)=>{
      const step = {...a,role:x.route[i].id}
      const expected = {...activeBinding(id),attempt:a.attempt,stage:a.stage,role:step.role,
        edition,briefHash:x.file.briefHash}
      if (a.stage !== 'manager') expected.criteria = x.criteriaHash
      assert.deepEqual(assignment, expected)
      return step
    })
    return [id,{edition,profileVersion:x.profileVersion,profileHash:x.profileHash,
      origin:e.origin,command:body,briefHash:x.file.briefHash,criteriaHash:x.criteriaHash,
      plan:x.plan,brief:x.plan.brief,comparison:handbook.comparison,
      intent:x.plan.intent,base:x.file.base,baseDigest:x.file.digest,
      digest,sourceHash:e.sourceHash,checks:e.checks,qa:e.qa,review:e.review,approvals:e.approvals,
      attempts:assigned}]
  })
  return Object.fromEntries(receipts)
}

try {
  console.log(JSON.stringify(await tx(snapshot)))
} finally {
  await pool.end()
}
