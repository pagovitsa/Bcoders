import { spawn } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { failure, requireSafe } from './policy.mjs'

// A real flock descriptor must be inherited from the launcher. File existence proves nothing.
export function lockDescriptor(path) {
  const stat = lstatSync(path)
  requireSafe(stat.isFile() && stat.uid === process.getuid() && !(stat.mode & 0o077), 'SLOT_BUSY')
  for (const fd of readdirSync('/proc/self/fd')) {
    try {
      const info = readFileSync('/proc/self/fdinfo/' + fd, 'utf8')
      if (info.includes('ino:\t' + stat.ino + '\n') && /^lock:\s+\d+: FLOCK\s+ADVISORY\s+WRITE\s+.* 0 EOF$/m.test(info)) {
        const pathFd = '/proc/self/fd/' + fd
        if (readlinkSync(pathFd) === path) return Number(fd)
      }
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  }
  throw new Error('SLOT_BUSY')
}

// An orphan native CLI may outlive its npm launcher. Check only a recorded group, never signal it here.
export function clearInactiveGroup(marker) {
  let group
  try { group = Number(readFileSync(marker, 'utf8')) } catch (e) {
    if (e.code === 'ENOENT') return
    throw e
  }
  requireSafe(Number.isSafeInteger(group) && group > 1, 'SLOT_BUSY')
  try { process.kill(-group, 0) } catch (e) {
    if (e.code === 'ESRCH') return rmSync(marker)
  }
  throw new Error('SLOT_BUSY')
}

// The process group contains only the CLI launcher and its children. Always wait for close.
export async function runChild({ bin, args, env, cwd, fd, timeout, fallback, marker, record }, protocol) {
  if (marker) clearInactiveGroup(marker)
  const child = spawn(bin, args, { cwd, env, shell: false, detached: true,
    stdio: ['pipe', 'pipe', 'pipe', fd] })
  // A grant, a spawn error or a preflight command cannot establish execution time.
  if (record && args[0] === 'exec') child.once('spawn', () => {
    const start = performance.now()
    child.once('close', () => { record.executionMs = Math.round(performance.now() - start) })
  })
  let issue, bytes = 0, diagnostic = ''
  const stop = code => {
    issue ??= code
    if (child.pid) {
      try { process.kill(-child.pid, 'SIGKILL') } catch { /* group already exited */ }
    }
  }
  const timer = setTimeout(() => stop('EXEC_TIMEOUT'), timeout)
  const closed = new Promise(resolve => {
    child.once('error', () => stop('CONFIG_HOLD'))
    child.once('close', resolve)
  })
  for (const stream of [child.stdin, child.stdout, child.stderr]) {
    stream.on('error', () => stop(fallback))
  }
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', data => {
    if (diagnostic.length + data.length > 32768) stop(fallback)
    else diagnostic += data
  })
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })[Symbol.asyncIterator]()
  let terminated = false
  child.stdout.on('data', chunk => {
    bytes += chunk.length
    if (bytes > 524288) stop(fallback)
    terminated = chunk.at(-1) === 10
  })
  try {
    if (marker && child.pid) writeFileSync(marker, String(child.pid), { flag: 'wx', mode: 0o600, flush: true })
    let output
    if (protocol) {
      try {
        output = await protocol({
          send: msg => child.stdin.write(JSON.stringify(msg) + '\n'),
          end: data => child.stdin.end(data),
          next: async () => {
            const row = await lines.next()
            if (row.done) return null
            const parsed = JSON.parse(row.value)
            requireSafe(parsed && typeof parsed === 'object' && !Array.isArray(parsed), fallback)
            return parsed
          },
        })
      } catch (e) {
        stop(failure(e, fallback))
      }
    } else {
      child.stdin.end()
      const rows = []
      for await (const row of lines) rows.push(row)
      output = rows.join('\n')
    }
    const code = await closed
    if (issue) throw new Error(issue)
    requireSafe(code === 0 && (!protocol || terminated), fallback)
    return protocol ? output : (output + '\n' + diagnostic).trim()
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null && child.signalCode === null) stop(fallback)
    await closed
    if (marker) clearInactiveGroup(marker)
  }
}
