// Codex owns OAuth, including the callback, state, PKCE and credential storage.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { chmodSync, lstatSync } from 'node:fs'
import { createServer, createConnection } from 'node:net'
import { cliVersion, verifyConfig } from '/opt/bcoders/current/runtime/pro/protocol.mjs'

const socket = '/run/bcoders-l2/login.sock'
function need(ok) {
  if (!ok) throw Error('LOGIN_HOLD')
}

export function validURL(value) {
  const u = new URL(value)
  const r = u.searchParams.getAll('redirect_uri')
  return ['https://auth.openai.com','https://chatgpt.com'].includes(u.origin)
    && !u.username && !u.password && !u.hash && u.searchParams.has('state')
    && u.searchParams.get('code_challenge_method') === 'S256'
    && u.searchParams.has('code_challenge') && r.length === 1
    && ['http://127.0.0.1:1455/auth/callback','http://localhost:1455/auth/callback'].includes(r[0])
}

// Only an opaque local stream. The forwarding process never parses an HTTP response or request.
export async function forward() {
  const parent = lstatSync('/run/bcoders-l2')
  need(parent.isDirectory() && parent.uid === process.getuid() && (parent.mode & 0o7777) === 0o2710)
  const sockets = new Set()
  const server = createServer(client => {
    const target = createConnection(1455, '127.0.0.1')
    for (const stream of [client, target]) {
      sockets.add(stream)
      stream.on('error', () => stream.destroy())
      stream.on('close', () => { sockets.delete(stream); target.destroy(); client.destroy() })
    }
    client.pipe(target).pipe(client)
  })
  server.maxConnections = 8
  server.listen(socket)
  await once(server, 'listening')
  chmodSync(socket, 0o660)
  return () => {
    server.close()
    for (const stream of sockets) stream.destroy()
  }
}

export async function browserLogin(bin, env, fd) {
  const stop = await forward()
  const child = spawn(bin, ['app-server','--strict-config','--stdio'], {
    cwd:env.HOME, env, stdio:['pipe','pipe','ignore',fd],
  })
  const closed = once(child, 'close')
  const messages = createInterface({input:child.stdout})[Symbol.asyncIterator]()
  const timer = setTimeout(() => child.kill('SIGTERM'), 30000)
  child.stdin.on('error', () => child.kill('SIGTERM'))
  const send = msg => child.stdin.write(JSON.stringify(msg) + '\n')
  async function next() {
    const {value,done} = await messages.next()
    need(!done && value.length < 524288)
    return JSON.parse(value)
  }
  async function rpc(id, method, params) {
    send({id,method,params})
    for (let i=0; i<32; i++) {
      const m = await next()
      if (m.id == null && ['configWarning','remoteControl/status/changed'].includes(m.method)) continue
      need(m.id === id && !m.method && !m.error && m.result)
      return m.result
    }
    throw Error('UNEXPECTED_REPLY')
  }
  try {
    console.log('SERVER_READY')
    const s = await rpc(1,'initialize',{clientInfo:{name:'bcoders',version:'0.1.0'}})
    need(s.codexHome === env.CODEX_HOME && s.platformOs === 'linux'
      && s.userAgent?.startsWith('bcoders/' + cliVersion + ' '))
    send({method:'initialized'})
    console.log('CONFIG_CHECK')
    verifyConfig(await rpc(2,'config/read',{cwd:env.HOME,includeLayers:true}))
    console.log('LOGIN_START')
    const login = await rpc(3,'account/login/start',{type:'chatgpt'})
    console.log('LINK_CHECK')
    need(login.type === 'chatgpt' && login.loginId && validURL(login.authUrl))
    // The local Windows client consumes this line privately via pinned SSH.
    process.stdout.write(JSON.stringify({open:login.authUrl}) + '\n')
    clearTimeout(timer)
    for (let i=0; i<100; i++) {
      const m = await next()
      if (m.method !== 'account/login/completed') continue
      need(m.params?.loginId === login.loginId && m.params.success === true)
      return
    }
    throw Error('LOGIN_HOLD')
  } finally {
    clearTimeout(timer)
    child.stdin.end()
    const kill = setTimeout(() => child.kill('SIGTERM'), 3000)
    try { await closed } finally { clearTimeout(kill); stop() }
  }
}
