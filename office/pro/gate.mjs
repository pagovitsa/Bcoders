import { bridge } from './egress.mjs'
import { networkInterfaces } from 'node:os'
import { createInterface } from 'node:readline'
import { userInfo } from 'node:os'
import { existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, join } from 'node:path'
import { attest, evaluate, failure, requireSafe, status } from './policy.mjs'
import { cliVersion, env, inspectServer, verifyEnvironment } from './protocol.mjs'
import { contractFor } from './office.mjs'
import { lockDescriptor, runChild } from './runner.mjs'

const home = env.HOME
const receiptPath = join(home, 'confirmation.json')
const marker = join(home, 'active-group')
let started = false
// Leave space for both account checks and teardown inside the service lifetime.
export const turnTimeout = 420000

export function currentGrant(line,now=Number(process.hrtime.bigint()/1000000n)){
  const {until}=JSON.parse(line)
  return Number.isSafeInteger(until)&&until>now&&until-now<=750
}

export function deployment() {
  verifyEnvironment(process.env)
  requireSafe(!existsSync('/etc/bcoders/installer'), 'SLOT_BUSY')
  requireSafe(Object.keys(networkInterfaces()).join() === 'lo', 'ENV_HOLD')
  requireSafe(userInfo().username === 'bc-pro' && !process.execArgv.length, 'ENV_HOLD')
  for (const dir of [home, env.CODEX_HOME]) {
    const stat = lstatSync(dir)
    requireSafe(stat.isDirectory() && stat.uid === process.getuid() && !(stat.mode & 0o077)
      && realpathSync(dir) === dir, 'CONFIG_HOLD')
  }
  const config = join(env.CODEX_HOME, 'config.toml')
  const binary = realpathSync(env.CODEX_BIN)
  requireSafe(binary.startsWith(realpathSync('/opt/bcoders/current/runtime/node_modules/@openai/codex') + '/'), 'CONFIG_HOLD')
  for (const file of [config, binary, process.execPath]) {
    const stat = lstatSync(file)
    requireSafe(stat.isFile() && stat.uid === 0 && !(stat.mode & 0o022), 'CONFIG_HOLD')
  }
  requireSafe(readFileSync(config).equals(readFileSync(new URL('./config.toml', import.meta.url))), 'CONFIG_HOLD')
  for (const path of ['/etc/codex/config.toml', '/etc/codex/managed_config.toml', '/etc/codex/requirements.toml',
    ...['hooks.json', 'AGENTS.md', 'AGENTS.override.md', 'rules'].map(name => join(env.CODEX_HOME, name))]) {
    requireSafe(!existsSync(path), 'CONFIG_HOLD')
  }
  for (let dir = home; ; dir = dirname(dir)) {
    for (const name of ['.codex', '.agents', '.git', 'AGENTS.md', 'AGENTS.override.md']) {
      requireSafe(!existsSync(join(dir, name)), 'CONFIG_HOLD')
    }
    if (dir === '/') break
  }
  return lockDescriptor(join(home, 'cli.lock'))
}

function readReceipt() {
  if (!existsSync(receiptPath)) return null
  const st = lstatSync(receiptPath)
  requireSafe(st.isFile() && st.uid === process.getuid() && !(st.mode & 0o077) && st.size <= 1024, 'CREDIT_HOLD')
  try { return JSON.parse(readFileSync(receiptPath, 'utf8')) } catch { throw new Error('CREDIT_HOLD') }
}

function invalidate(reasons) {
  if (reasons.some(r => ['AUTH_REQUIRED', 'ACCOUNT_CHANGED', 'CREDIT_HOLD'].includes(r))) {
    rmSync(receiptPath, { force: true })
  }
}

async function invoke(request, cwd, fd, lines, url, { schema, readTurn, proposal, claim }) {
  const { CODEX_BIN: bin, ...childEnv } = env
  childEnv.HTTPS_PROXY=childEnv.HTTP_PROXY=url
  const run = async (args, timeout, fallback, handler) => {
    process.stdout.write(JSON.stringify({requestStart:args[0]})+'\n')
    const grant=(await lines.next()).value
    requireSafe(!existsSync('/etc/bcoders/installer'), 'SLOT_BUSY')
    requireSafe(currentGrant(grant),'SLOT_BUSY')
    if(args[0]==='exec'){
      if (claim) {
        claim()
        requireSafe(!existsSync('/etc/bcoders/installer') && currentGrant(grant),'SLOT_BUSY')
      }
      const now=Date.now()
      requireSafe(now>=Date.parse(before.checkedAt)&&now-Date.parse(before.checkedAt)<=60000&&
        Date.parse(before.expiresAt)>now&&before.windows.every(w=>w.resetsAt==null||w.resetsAt*1000>now),'QUOTA_UNKNOWN')
      started=true
    }
    const pending = runChild({ bin, args, env: childEnv, cwd, fd, timeout, fallback, marker }, handler)
    process.stdout.write('{"spawned":true}\n')
    return pending
  }
  const check = async input => {
    try {
      requireSafe(await run(['--version'], 3500, 'CONFIG_HOLD') === 'codex-cli ' + cliVersion, 'CONFIG_HOLD')
      const login = await run(['login', 'status'], 5000, 'AUTH_REQUIRED')
      requireSafe(login === 'Logged in using ChatGPT', 'AUTH_REQUIRED')
      const snapshot = await run(['app-server', '--strict-config', '--stdio'], 15000, 'QUOTA_UNKNOWN',
        io => inspectServer(io, cwd))
      let receipt = readReceipt()
      if (input.action === 'confirm') {
        receipt = attest(snapshot.session, snapshot.limits, Date.now())
      }
      const result = evaluate(snapshot, receipt, input)
      invalidate(result.reasons)
      if (input.action === 'confirm' && result.confirmedAt) {
        requireSafe(result.remaining !== null, 'QUOTA_UNKNOWN')
        const temp = join(home, '.' + randomUUID())
        writeFileSync(temp, JSON.stringify(receipt), { flag: 'wx', mode: 0o600, flush: true })
        renameSync(temp, receiptPath)
      }
      return result
    } catch (e) {
      const code = failure(e, 'QUOTA_UNKNOWN')
      const reasons = [code]
      if (['AUTH_REQUIRED', 'NETWORK_HOLD', 'EXEC_TIMEOUT'].includes(code)) reasons.push('QUOTA_UNKNOWN')
      if (code === 'AUTH_REQUIRED') reasons.push('CREDIT_HOLD')
      invalidate(reasons)
      return status(reasons)
    }
  }

  const before = await check(request)
  if (request.action !== 'exec' || !before.allowed) return { ...before, started:false } // explicit no-start evidence
  const schemaFile = join(cwd, 'schema.json'), resultFile = join(cwd, 'result.json')
  writeFileSync(schemaFile, JSON.stringify(schema), { flag: 'wx' })
  requireSafe(deployment() === fd, 'SLOT_BUSY')
  const start = Date.now()
  const age = start - Date.parse(before.checkedAt)
  requireSafe(age >= 0 && age <= 60_000 && Date.parse(before.expiresAt) > start
    && before.windows.every(w => w.resetsAt == null || w.resetsAt * 1000 > start), 'QUOTA_UNKNOWN')
  const record = { started:true, thread: null, usage: null }
  let source, error
  const t0 = performance.now()
  try {
    const fromStream = await run(['exec', '--strict-config', '--json', '--ephemeral', '--no-subagents',
      '--skip-git-repo-check', '--sandbox', 'read-only', '--output-schema', schemaFile,
      '--output-last-message', resultFile, '-'], turnTimeout, 'INVALID_OUTPUT', io => readTurn(io, request.goal, record))
    const stat = lstatSync(resultFile)
    requireSafe(stat.isFile() && stat.size <= 131072, 'INVALID_OUTPUT')
    const fromFile = proposal(readFileSync(resultFile, 'utf8'))
    requireSafe(fromFile === fromStream, 'INVALID_OUTPUT')
    source = fromFile
  } catch (e) {
    error = failure(e, 'INVALID_OUTPUT')
    record.failureCode = error
    record.resultPresent = existsSync(resultFile)
  }
  record.elapsedMs = Math.round(performance.now() - t0)
  try {
    if (error) invalidate([error])
    record.after = await check({ action: 'check' })
  } catch {
    record.after = status(['CREDIT_HOLD', 'QUOTA_UNKNOWN'])
  }
  if (error) return status([error, ...record.after.reasons], { ...before, ...record })
  return { ...before, ...record, source }
}

async function main(resolve) {
  process.umask(0o077)
  const inputStream = createInterface({input:process.stdin,crlfDelay:Infinity})
  const lines=inputStream[Symbol.asyncIterator]()
  const input=(await lines.next()).value
  // Only an author may receive a complete previous component in addition to the ordinary request.
  requireSafe(input && input.length <= 196608, 'INVALID_REQUEST')
  let request
  try { request = JSON.parse(input) } catch { throw new Error('INVALID_REQUEST') }
  requireSafe(input.length <= 32768 || (['author','critique'].includes(request?.office) && typeof request.previous === 'string'), 'INVALID_REQUEST')
  const contract = resolve(request)
  const fd = deployment()
  const cwd = mkdtempSync(join(home, 'work-'))
  let proxy
  try {
    proxy=await bridge()
    return await invoke(request, cwd, fd, lines, proxy.url, contract)
  } finally {
    await proxy?.close()
    inputStream.close()
    rmSync(cwd, { force: true, recursive: true })
  }
}

export async function serve(resolve) {
  const result = await main(resolve).catch(e => status([failure(e, 'CONFIG_HOLD')], { started }))
  process.stdout.write(JSON.stringify(result) + '\n')
}

if (import.meta.main) await serve(contractFor)
