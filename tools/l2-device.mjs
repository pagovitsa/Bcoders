// Provision only the guest CLI while the installer still blocks all model work.
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { networkInterfaces, userInfo } from 'node:os'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { bridge } from '/opt/bcoders/current/runtime/pro/egress.mjs'
import { env, verifyEnvironment, cliVersion } from '/opt/bcoders/current/runtime/pro/protocol.mjs'
import { lockDescriptor } from '/opt/bcoders/current/runtime/pro/runner.mjs'

const root = '/opt/bcoders/current/runtime'
const check = process.argv[2] === '--check'
const browser = process.argv[2] === '--browser'
const marker = '/etc/bcoders/installer'
function need(ok) {
  if (!ok) throw Error('HOLD')
}

async function provision() {
  process.umask(0o077)
  verifyEnvironment(process.env)
  need(process.execArgv.length === 0 && process.argv.length === (check || browser ? 3 : 2))
  need([process.stdin, process.stdout, process.stderr].every(s => s.isTTY))
  need(userInfo().username === 'bc-pro' && Object.keys(networkInterfaces()).join() === 'lo')
  need(existsSync(marker) && !existsSync(env.HOME + '/active-group'))
  const pin = '/opt/bcoders/tools/l2-revision'
  const stat = lstatSync(pin)
  need(stat.isFile() && stat.uid === 0 && !(stat.mode & 0o022))
  const revision = readFileSync(pin,'utf8').trim()
  need(/^[0-9a-f]{40}$/.test(revision) && readFileSync(root + '/revision','utf8').trim() === revision)
  const fd = lockDescriptor(env.HOME + '/cli.lock')
  for (const dir of [env.HOME, env.CODEX_HOME]) {
    const s = lstatSync(dir)
    need(s.isDirectory() && s.uid === process.getuid() && !(s.mode & 0o077) && realpathSync(dir) === dir)
  }
  const { CODEX_BIN: bin, ...clean } = env
  const config = env.CODEX_HOME + '/config.toml'
  need(realpathSync(bin).startsWith(realpathSync(root + '/node_modules/@openai/codex') + '/'))
  for (const path of [realpathSync(bin), config, process.execPath]) {
    const s = lstatSync(path)
    need(s.isFile() && s.uid === 0 && !(s.mode & 0o022))
  }
  need(readFileSync(config).equals(readFileSync(root + '/pro/config.toml')))
  for (const file of ['config.toml','managed_config.toml','requirements.toml']) need(!existsSync('/etc/codex/' + file))
  for (const file of ['hooks.json','AGENTS.md','AGENTS.override.md','rules']) need(!existsSync(env.CODEX_HOME + '/' + file))
  for (const dir of [env.HOME, '/var/lib', '/var', '']) {
    for (const name of ['.codex','.agents','.git','AGENTS.md','AGENTS.override.md']) need(!existsSync(dir + '/' + name))
  }
  const options = {cwd: env.HOME, env:clean, timeout:8000, encoding:'utf8'}
  const version = spawnSync(bin, ['--version'], options)
  need(version.status === 0 && version.stdout.trim() === 'codex-cli ' + cliVersion)
  function loggedIn() {
    const s = spawnSync(bin, ['login','status'], options)
    const result = (s.stdout + '\n' + s.stderr).trim()
    if (s.status === 0 && result === 'Logged in using ChatGPT') return true
    need(s.status === 1 && result === 'Not logged in')
    return false
  }
  if (loggedIn()) return console.log('CHATGPT_SESSION_PRESENT')
  if (check) return console.log('READY_FOR_OWNER_LOGIN')
  const proxy = await bridge()
  try {
    need(existsSync(marker))
    const childEnv = {...clean, HTTPS_PROXY:proxy.url, HTTP_PROXY:proxy.url}
    if (browser) {
      // One boot, one login. Only an administrator can provision this optional public CA file.
      const ca = '/run/bcoders-owner-login.pem'
      if (existsSync(ca)) {
        const s = lstatSync(ca)
        need(s.isFile() && s.uid === 0 && !(s.mode & 0o022) && s.nlink === 1 && realpathSync(ca) === ca)
        childEnv.CODEX_CA_CERTIFICATE = ca
      }
      const {browserLogin} = await import('./l2-browser.mjs')
      await browserLogin(bin,childEnv,fd)
    } else {
      const child = spawn(bin, ['login', '--device-auth'], {cwd:env.HOME, stdio:[0,1,2,fd], env:childEnv})
      const [exit] = await once(child, 'close')
      need(exit === 0)
    }
    need(loggedIn())
    console.log('CHATGPT_SESSION_PRESENT')
  } finally { await proxy.close() }
}

provision().catch(() => {
  console.error('Η σύνδεση δεν επιβεβαιώθηκε. Η εκτέλεση AI παραμένει κλειδωμένη.')
  process.exitCode = 1
})
