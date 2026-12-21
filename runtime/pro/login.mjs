import { bridge } from './egress.mjs'
import { once } from 'node:events'
import { spawn, spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { deployment } from './gate.mjs'
import { clearInactiveGroup } from './runner.mjs'
import { cliVersion, env } from './protocol.mjs'
import { requireSafe } from './policy.mjs'

// Interactive owner procedure only. Never return the device code over a pipe or dashboard.
try {
  requireSafe(process.argv.length === 2 && process.stdin.isTTY && process.stdout.isTTY && process.stderr.isTTY, 'ENV_HOLD')
  process.umask(0o077)
  const fd = deployment()
  clearInactiveGroup(join(env.HOME, 'active-group'))
  const { CODEX_BIN: bin, ...childEnv } = env
  const options = { cwd: env.HOME, env: childEnv }
  const version = spawnSync(bin, ['--version'], { ...options, timeout: 3500, encoding: 'utf8' })
  requireSafe(version.status === 0 && version.stdout.trim() === 'codex-cli ' + cliVersion, 'CONFIG_HOLD')
  const proxy=await bridge()
  try {
    childEnv.HTTPS_PROXY=childEnv.HTTP_PROXY=proxy.url
    const child=spawn(bin, ['login','--device-auth'], {...options,stdio:[0,1,2,fd]})
    const [code]=await once(child,'close')
    process.exitCode=code??1
  }finally{await proxy.close()}
} catch {
  console.error('Απαιτείται τοπικό τερματικό, αποκλειστική θέση και ελεγμένη εγκατάσταση του Bcoders.')
  process.exitCode = 1
}
