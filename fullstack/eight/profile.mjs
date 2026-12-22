// Loaded only inside the private lab by the temporary GM, under its job lock.
import assert from 'node:assert/strict'
import {activeBinding, activeProfile, assertAction} from '/opt/bcoders/current/runtime/active.mjs'
import {hash} from '/opt/bcoders/current/runtime/rpc.mjs'

export async function checkProfile(c, job, plan, index) {
  const binding = activeBinding(job.id)
  for (const [key, value] of Object.entries(binding)) assert.equal(job.context[key], value)
  const active = await activeProfile(c, true)
  const release = plan.releases[index]
  assert.equal(release.steps.length, 1)
  const [[folder, author, reviewer]] = release.steps
  assert.equal(folder, index ? 'eight/change' : 'eight/product')
  const requireRole = (key, id) => assertAction(active, {key, id})
  requireRole('manager', 1)
  requireRole('lead0', 26)
  requireRole('author', author)
  requireRole('critique', reviewer)
  requireRole('quality', 38)
  assert.throws(() => requireRole('author', 29))
  assert.throws(() => requireRole('author', 30))
  assert.throws(() => requireRole('critique', author))
  console.log('GARDEN_BINDING', JSON.stringify({...binding, author, reviewer, qa:38,
    criteria:hash(JSON.stringify(release)), authorSession:release.authorSession}))
}
