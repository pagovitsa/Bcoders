import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, rmdirSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import net from 'node:net'
import { once } from 'node:events'
import { lab, pool, one, startQueue, close } from '../db.mjs'
import { command, claim, finish, recover } from '../queue.mjs'
import { sendPro } from '../permit.mjs'

assert.ok(lab && existsSync('/run/p1-lab') && !existsSync('/run/bc-pro.sock'))
assert.equal((await one(pool,'SELECT current_database() AS name')).name,lab)
const control = () => one(pool,'SELECT * FROM control')
const submit = async priority => command({action:'submit',project:'all',requestId:randomUUID(),
  version:(await control()).version,fixture:'hotel',priority})
const task = t => one(pool,`SELECT t.state,t.attempts,r.status,r.reason,a.outcome,a.usage
  FROM tasks t JOIN runs r USING(project) JOIN attempts a ON a.task=t.id WHERE a.lease=$1`,[t.lease])
const online = {allowed:true,auth:'chatgpt',plan:'pro',reasons:[]}
const recheck = () => pool.query("UPDATE control SET profile='local-pro',ai=$1,measured_at=now(),next_check=NULL",[online])
const request = t => sendPro({action:'exec',project:t.project,attempt:t.lease,kind:'project',expected:8,goal:'fixture'})

// Keep the real Unix connection code. The only possible peer is this test's local server.
const dir = mkdtempSync('/tmp/bc-rv01-')
const path = dir+'/test.sock'
const connect = net.createConnection
const server = net.createServer(socket => socket.once('data',()=>socket.end()))
const sockets = []
try {
  await startQueue()
  await recheck()
  const first = await submit(9), second = await submit(5)
  const a = await claim('produce')
  assert.equal(a.project,first)
  net.createConnection = target => {
    assert.equal(target,'/run/bc-pro.sock')
    const socket = connect(path)
    sockets.push(socket)
    return socket
  }
  syncBuiltinESMExports()
  await finish(a,await request(a).catch(()=>null))
  assert.equal(sockets.length,1)
  assert.equal(sockets[0].bytesWritten,0)
  const failed = await task(a), offline = await control()
  assert.equal(failed.state,'failed')
  assert.equal(failed.status,'failed')
  assert.equal(failed.outcome,'failed')
  assert.match(failed.reason,/σύνδεσ/i)
  assert.equal(failed.usage.failureCode,'NOT_CONNECTED')
  assert.equal(failed.usage.executionMs,undefined)
  assert.equal(offline.active_ai,null)
  assert.equal(offline.ai.allowed,false)
  assert.equal(offline.next_check - offline.measured_at,300000)
  await recover()
  assert.equal(await claim('produce'),undefined)
  await pool.query("UPDATE control SET next_check=now()-interval '1 second'")
  await recover()
  assert.equal(await claim('produce'),undefined)
  await recheck()
  await recover()
  const b = await claim('produce')
  assert.equal(b.project,second)
  const success = {started:true,allowed:true,elapsedMs:953,after:online,source:'function Studio(){}'}
  await finish(b,{...success,executionMs:214,thread:randomUUID()})
  assert.equal((await task(b)).usage.executionMs,214)

  // Legacy gateways reported elapsed time even if no command was spawned.
  await submit(5)
  const legacy = await claim('produce')
  await finish(legacy,{...success,thread:randomUUID()})
  assert.equal((await task(legacy)).usage.executionMs,undefined)

  // A connected peer receives the request, then disappears. No proof of non-execution.
  server.listen(path)
  await once(server,'listening')
  const third = await submit(5), c = await claim('produce')
  assert.equal(c.project,third)
  await assert.rejects(request(c),/incomplete/)
  assert.equal(sockets.length,2)
  assert.ok(sockets[1].bytesWritten>0)
  await finish(c,null)
  await submit(9)
  await recheck()
  await recover()
  assert.equal(await claim('produce'),undefined)
  assert.equal((await control()).active_ai,c.lease)
  assert.equal((await task(c)).state,'reconcile')
  assert.equal((await task(c)).usage.executionMs,undefined)
  assert.deepEqual(await task(a),failed)
  console.log('PASS RV-01 missing socket, delayed recheck, no replay, lost reply blocks next Pro claim')
} finally {
  net.createConnection = connect
  syncBuiltinESMExports()
  if (server.listening) await new Promise(resolve=>server.close(resolve))
  rmdirSync(dir)
  await close()
}
