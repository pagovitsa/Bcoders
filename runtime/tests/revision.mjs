import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'

// Only the child reads an older revision. Both versions use the real queue and frozen briefs.
const previous = process.argv[3]
if (previous) {
  const read = fs.readFileSync
  fs.readFileSync = (path,...args) => path?.pathname?.endsWith('/runtime/revision') ? 'previous' : read(path,...args)
  syncBuiltinESMExports()
}
const { lab, pool, one, startQueue, close, revision } = await import('../db.mjs')
const { claim, command, finish, recover, renew } = await import('../queue.mjs')
assert.ok(lab && fs.existsSync('/run/p1-lab') && !fs.existsSync('/run/bc-pro.sock'))
assert.equal((await one(pool,'SELECT current_database() AS name')).name,lab)
const control = () => one(pool,'SELECT * FROM control')
const issue = async (action,project='all') => command({action,project,version:(await control()).version,
  requestId:randomUUID(),fixture:'hotel',priority:previous ? 9 : 1})
const source = {ok:true,source:'function Studio(){}'}
async function expireOld(step) {
  execFileSync(process.execPath,[process.argv[1],'--lab='+lab,step])
  const old = await one(pool,"SELECT * FROM tasks WHERE state='running'")
  assert.equal(old.step,step)
  await recover()
  assert.equal(await claim('build'),undefined)
  assert.equal((await renew(old)).rowCount,1)
  await pool.query("UPDATE tasks SET deadline=now()-interval '1 second' WHERE id=$1",[old.id])
  await recover()
  await recover()
  return old
}
async function held(t,state) {
  const row = await one(pool,`SELECT t.state,t.attempts,t.lease,t.deadline,r.status,r.reason,a.outcome,a.finished
    FROM tasks t JOIN runs r USING(project) JOIN attempts a ON a.task=t.id WHERE a.lease=$1`,[t.lease])
  assert.equal(row.state,state)
  assert.equal(row.status,'held')
  assert.equal(row.outcome,state)
  assert.ok(row.finished)
  assert.equal(row.attempts,1)
  assert.equal(row.deadline,null)
  assert.equal(row.lease,null)
  assert.equal((await renew(t)).rowCount,0)
  await assert.rejects(finish(t,source),/stale/)
  return row.reason
}
try {
  await startQueue()
  if (previous) {
    assert.equal(revision,'previous')
    if (previous==='produce') await pool.query("UPDATE control SET profile='local-pro',ai=$1,measured_at=now()",
      [{allowed:true,auth:'chatgpt',plan:'pro'}])
    const project = await issue('submit')
    const author = await claim('produce')
    assert.equal(author.project,project)
    if (previous==='build') {
      await finish(author,source)
      assert.equal((await claim('build')).project,project)
    } else assert.equal((await control()).active_ai,author.lease)
  } else {
    const project = await issue('submit')
    await finish(await claim('produce'),source)
    const old = await expireOld('build')
    assert.match(await held(old,'paused'),/έκδοση/)
    const current = await claim('build')
    assert.equal(current.project,project)
    await issue('cancel',project)
    const pro = await expireOld('produce')
    assert.match(await held(pro,'reconcile'),/συμφωνία/i)
    assert.equal((await control()).active_ai,pro.lease)
    await issue('submit')
    assert.equal(await claim('produce'),undefined)
    console.log('PASS RV-04 expired old build held, fresh build claimed, uncertain Pro lease retained')
  }
} finally {
  await close()
}
