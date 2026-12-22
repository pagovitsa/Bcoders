import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inspectServer, env, readTurn, proposal, verifyConfig } from './protocol.mjs'
import { clearInactiveGroup, lockDescriptor, runChild } from './runner.mjs'

const cli = {
  codexHome: env.CODEX_HOME, platformOs: 'linux', userAgent: 'bcoders/0.179.0 (Ubuntu)',
}
test('T22 · interrupted turn retains only its last validated phase and the handle', async () => {
  const thread_id='12345678-0000-0000-0000-000000000001'
  const rows=[{type:'thread.started',thread_id},{type:'turn.started'},
    {type:'item.completed',item:{type:'agent_message',text:'untrusted partial result'}}]
  const record={}
  await assert.rejects(readTurn({end(){},next:async()=>rows.shift()??null},'fixture',record), /INVALID_OUTPUT/)
  assert.deepEqual(record,{thread:thread_id,phase:'message'})
})
test('T22 · ignore usage without reading it even on missing proposal', async () => {
  const rows=[{type:'thread.started',thread_id:'12345678-0000-0000-0000-000000000001'},
    {type:'turn.started'},{type:'turn.completed',get usage(){assert.fail('read usage counters')}}]
  const record={}
  await assert.rejects(readTurn({end(){},next:async()=>rows.shift()??null},'fixture',record), /INVALID_OUTPUT/)
  assert.equal('usage' in record,false)
  assert.equal(record.phase,'completed')
})
const current = {
  layers: [{ name: { type: 'user', file: env.CODEX_HOME + '/config.toml' } }, { name: { type: 'system' }, config: {} }],
  config: {
    forced_login_method: 'chatgpt', model_provider: 'openai', chatgpt_base_url: 'https://chatgpt.com/backend-api/',
    cli_auth_credentials_store: 'file', sandbox_mode: 'read-only', approval_policy: 'never', web_search: 'disabled',
    agents: { enabled: false }, history: { persistence: 'none' }, analytics: { enabled: false }, allow_login_shell: false,
    features: {
      shell_tool: false, shell_snapshot: false, unified_exec: false, code_mode: false, multi_agent_v2: false,
      apps: false, plugins: false, remote_plugin: false, hooks: false, view_image: false, memories: false,
      fast_mode: false, skill_mcp_dependency_install: false, browser_use: false, computer_use: false,
    },
  },
}
const session = { requiresOpenaiAuth: true, account: { type: 'chatgpt', planType: 'pro', email: 'private@example.invalid' } }

function rpcFixture(...answers) {
  const calls = []
  const io = { send: msg => calls.push(msg), next: async () => answers.shift() ?? null, end: () => calls.push(null) }
  return { calls, io }
}
const init = { id: 1, result: cli }, config = { id: 2, result: current }, auth = { id: 3, result: session }

test('T17 · effective project config, alternative routing, tools and hooks must fail closed', () => {
  verifyConfig(current)
  for (const change of [{ forced_login_method: 'api' }, { model_provider: 'custom' }, { model_providers: { openai: {} } },
    { openai_base_url: 'private' }, { chatgpt_base_url: 'private' }, { mcp_servers: { external: {} } },
    { plugins: { foreign: {} } }, { hooks: {} }, { notify: [] }, { web_search: 'live' },
    { features: { ...current.config.features, shell_tool: true } }, { agents: { enabled: true } }]) {
    assert.throws(() => verifyConfig({ ...current, config: { ...current.config, ...change } }), /CONFIG_HOLD/)
  }
  for (const name of ['project', 'sessionFlags', 'enterpriseManaged']) {
    assert.throws(() => verifyConfig({ ...current, layers: [...current.layers, { name: { type: name } }] }), /CONFIG_HOLD/)
  }
})

test('T18 · private stdio only reads effective settings and Pro identity', async () => {
  const { calls, io } = rpcFixture(init, config, auth)
  const snapshot = await inspectServer(io, '/synthetic')
  assert.deepEqual(snapshot, {session, measuredAt:snapshot.measuredAt})
  assert.ok(Number.isSafeInteger(snapshot.measuredAt))
  assert.deepEqual(calls.map(x => x?.method), ['initialize', 'initialized', 'config/read', 'account/read', undefined])
  assert.deepEqual(calls[3].params, { refreshToken: false })
  assert.equal(calls.at(-1), null)
})

test('T17 · initial routing ready for the same Pro owner is not a change of identity', async () => {
  const route = { method:'account/updated', emittedAtMs:1797833138626, params:{ reason:'workspaceRoutingReady', authMode:'chatgpt', planType:'pro' } }
  const ok = rpcFixture(init,config,route,auth)
  assert.deepEqual((await inspectServer(ok.io, '/synthetic')).session,session)
  for (const change of [{reason:'unknown'}, {reason:null}, {authMode:'apikey'}, {planType:'plus'},
    {authMode:null}, {planType:null}, {newField:true}]) {
    const bad=rpcFixture(init,config,{...route,params:{...route.params,...change}},auth)
    await assert.rejects(inspectServer(bad.io,'/synthetic'),/CONFIG_HOLD/)
  }
  for(const rows of [[route,route,auth],[auth,route],[{...route,id:3},auth],
    [{...route,emittedAtMs:'invalid'},auth],[{...route,unexpected:true},auth]]) {
    await assert.rejects(inspectServer(rpcFixture(init,config,...rows).io,'/synthetic'),/CONFIG_HOLD/)
  }
  await assert.rejects(inspectServer(rpcFixture(init,config,route,{id:3,result:{account:null}}).io,'/synthetic'),/AUTH_REQUIRED/)
})

test('T21 · locked credential store, disconnected or ambiguous session is rejected', async () => {
  for (const msg of [{ id: 3, error: { message: 'locked keyring private' } }, { id: 3, result: { account: null } },
    { id: 3, result: { requiresOpenaiAuth: true, account: { type: 'apiKey' } } }]) {
    const { io, calls } = rpcFixture(init, config, msg)
    await assert.rejects(inspectServer(io, '/synthetic'), { message: 'AUTH_REQUIRED' })
    assert.equal(calls.length, 4)
  }
  await assert.rejects(inspectServer(rpcFixture(init, config, { id: 3, error: { message: 'network offline private' } }).io,
    '/synthetic'), { message: 'NETWORK_HOLD' })
})

const start = { type: 'thread.started', thread_id: '00000000-0000-0000-0000-000000000001' }
const turn = { type: 'turn.started' }
const source = '"use client";\nimport {useState} from "react";\nexport default function Studio() {return <p>Ok</p>}'
const answer = { type: 'item.completed', item: { type: 'agent_message', text: JSON.stringify({ source }) } }
const done = { type: 'turn.completed', usage: { input_tokens: 31, output_tokens: 18, extra: 'private' } }
function child(code, timeout = 3000, record = {}) {
  return runChild({
    bin: process.execPath, args: ['-e', code], cwd: tmpdir(), env: {}, fd: 'ignore', timeout, fallback: 'INVALID_OUTPUT',
  }, io => readTurn(io, 'synthetic', record))
}
const emit = rows => 'process.stdin.resume(); console.log(' + JSON.stringify(rows.map(x => JSON.stringify(x)).join('\n')) + ')'

test('T22 · RV-08 only a spawned exec with an observed close has a measured duration', async () => {
  const record = {}
  const run = (bin, command='exec') => runChild({ bin, args:[command], cwd:tmpdir(), env:{}, fd:'ignore',
    timeout:3000, fallback:'INVALID_OUTPUT', record })
  await run('/usr/bin/true','login')
  assert.equal(record.executionMs,undefined)
  await assert.rejects(run('/proc/self/no-child'), /CONFIG_HOLD/)
  assert.equal(record.executionMs,undefined)
  await run('/usr/bin/true')
  assert.ok(Number.isSafeInteger(record.executionMs) && record.executionMs>=0)
  delete record.executionMs
  await assert.rejects(run('/usr/bin/false'), /INVALID_OUTPUT/)
  assert.ok(Number.isSafeInteger(record.executionMs) && record.executionMs>=0)
})

test('T06 · real child process, invalid or partial JSONL, late failure, oversized message and timeout', async () => {
  for (const code of [
    'console.log("not JSON")', emit([]), emit([start, turn, answer]), emit([start, turn, done]),
    emit([start, turn, answer, done, done]), emit([start, turn, answer, done]) + ';process.exitCode = 2',
    'console.log("x".repeat(600000))', 'process.stdout.write("null")',
    emit([start, turn, { ...answer, item: { ...answer.item, text: "{}" } }, done]),
  ]) await assert.rejects(child(code), { message: 'INVALID_OUTPUT' })
  await assert.rejects(child('setTimeout(() => {}, 8000)', 100), { message: 'EXEC_TIMEOUT' })
  for (const [message, code] of [['context exceeded', 'CONTEXT_HOLD'], ['network offline', 'NETWORK_HOLD'],
    ['approval pending', 'APPROVAL_HOLD'], ['usage limit reached', 'QUOTA_HOLD'], ['billing refusal','QUOTA_HOLD'], ['authentication', 'AUTH_REQUIRED']]) {
    await assert.rejects(child(emit([start, turn, { type: 'turn.failed', error: { message: message + ' private' } }])), { message: code })
  }
  await assert.rejects(child(emit([start, turn, { type: 'item.started', item: { type: 'command_execution' } }])),
    { message: 'APPROVAL_HOLD' })
})

test('T06 · only one schema-valid proposal, no raw events or reasoning in metadata', async () => {
  const record = {}
  const reasoning = { type: 'item.completed', item: { type: 'reasoning', text: 'private' } }
  assert.equal(await child(emit([start, turn, reasoning, answer, done]), 3000, record), source)
  assert.equal(record.thread, start.thread_id)
  assert.equal('usage' in record,false)
  assert.ok(!JSON.stringify(record).includes('private'))
  for (const invalid of [{ source, extra: true }, { source: 'text' }, { source: source + '\nfetch("/")' },
    { source: source.replace('"react"', '"other"') }, { source: source.repeat(1024) }]) {
    assert.throws(() => proposal(JSON.stringify(invalid)), /INVALID_OUTPUT/)
  }
})

test('T22 · actual flock holder excludes contender, inherited fd and stale file handoff', { timeout: 8000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'pro-lock-'))
  const path = join(dir, 'cli.lock')
  writeFileSync(path, '', { mode: 0o600 })
  assert.throws(() => lockDescriptor(path), /SLOT_BUSY/)
  const script = [
    'import {lockDescriptor,runChild} from ' + JSON.stringify(new URL('runner.mjs', import.meta.url).href),
    'const fd=lockDescriptor(process.argv[1])',
    'const options={bin:process.execPath,env:{},cwd:process.cwd(),fd,marker:process.argv[1]+".group",timeout:3000,fallback:"SLOT_BUSY"}',
    'console.log("locked")',
    'for await (const _ of process.stdin) {}',
    'for(const step of ["read","exec","after"]){',
    'const code="setTimeout(()=>console.log(Date.now()), 50)"',
    'const end=await runChild({...options,args:["-e",code]})',
    'console.log(JSON.stringify({step,end:Number(end),closed:Date.now()}))',
    '}',
  ].join('\n')
  const args = ['-n', path, process.execPath, '--input-type=module', '-e', script, path]
  const holder = spawn('/usr/bin/flock', args, { stdio: ['pipe', 'pipe', 'pipe'] })
  t.after(() => { holder.stdin.end(); rmSync(dir, { recursive: true, force: true }) })
  const exit = once(holder, 'close')
  let output = ''
  holder.stdout.on('data', data => { output += data })
  await Promise.race([once(holder.stdout, 'data'), exit])
  assert.equal(output.trim(), 'locked')
  const contender = spawnSync('/usr/bin/flock', args, { encoding: 'utf8', input: '' })
  assert.equal(contender.status, 1)
  assert.equal(contender.stdout, '')
  holder.stdin.end()
  assert.equal((await exit)[0], 0)
  const steps = output.trim().split('\n').slice(1).map(s => JSON.parse(s))
  assert.deepEqual(steps.map(s => s.step), ['read', 'exec', 'after'])
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i].end > steps[i - 1].closed)
  assert.equal(spawnSync('/usr/bin/flock', ['-n', path, '/usr/bin/true']).status, 0)
})

test('T22 · a living process group excludes work, a dead group can be recovered', { timeout: 5000 }, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'pro-guard-'))
  const marker = join(dir, 'active-group')
  const proc = spawn(process.execPath, ['-e', 'process.stdin.resume()'], { detached: true })
  t.after(() => { proc.stdin.end(); rmSync(dir, { recursive: true, force: true }) })
  const exit = once(proc, 'close')
  writeFileSync(marker, String(proc.pid))
  assert.throws(() => clearInactiveGroup(marker), /SLOT_BUSY/)
  proc.stdin.end()
  await exit
  clearInactiveGroup(marker)
  assert.equal(existsSync(marker), false)
  writeFileSync(marker, '')
  assert.throws(() => clearInactiveGroup(marker), /SLOT_BUSY/)
})
