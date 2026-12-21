import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import net from 'node:net'
import {bridge, serve} from './egress.mjs'

const request = (target,host=target) => 'CONNECT '+target+' HTTP/1.1\r\nHost: '+host+'\r\n\r\n'
const publicIP = '8.8.8.8'
const loopback = '127.0.0.1'

async function local(t, accept) {
  const server = net.createServer(accept).listen(0,loopback)
  await once(server,'listening')
  t.after(() => server.close())
  return server.address().port
}

async function exchange(port, message, done) {
  const socket = net.createConnection(port,loopback)
  socket.setTimeout(3000, () => socket.destroy(Error('timeout')))
  socket.write(message)
  let response = ''
  try {
    for await (const chunk of socket) {
      response += chunk
      if (response.includes(done)) break
    }
    return response
  } finally { socket.destroy() }
}

test('reject before DNS and TCP', async t => {
  let calls = 0
  const forbidden = () => { calls++; throw Error('unexpected network') }
  const port = await local(t, socket => serve(socket,forbidden,forbidden))
  const valid = 'chatgpt.com:443'
  for (const message of [
    'GET / HTTP/1.1\r\nHost: chatgpt.com\r\n\r\n',
    request('example.com:443'),request('chatgpt.com.invalid:443'),request('chatgpt.com.:443'),
    request('api.openai.com:443'),request('auth.openai.com:80'),request('chatgpt.com:0443'),
    request('127.0.0.1:443'),request('[::1]:443'),request('chatgpt.com@localhost:443'),
    request(valid,'auth.openai.com:443'),request(valid,valid+'\r\nHost: '+valid),
    request(valid,valid+'\r\nContent-Length: 42'),
  ]) {
    assert.match(await exchange(port,message,'\r\n\r\n'),/^HTTP\/1\.1 403 /)
    assert.equal(calls,0)
  }
})

test('reject private, mixed, non-IPv4 and failed resolution before TCP', async t => {
  let dials = 0
  let addresses
  const port = await local(t, socket => serve(socket,async () => {
    if (!addresses) throw Error('dns failed')
    return addresses.map(address=>({address}))
  }, () => { dials++; throw Error('unexpected dial') }))
  for (addresses of [null,[],['127.0.0.1'],['10.1.1.2'],['192.168.3.4'],['172.31.0.1'],
    ['100.64.1.1'],['169.254.169.254'],['::ffff:127.0.0.1'],['224.0.0.1'],[publicIP,'0.0.0.0']]) {
    assert.match(await exchange(port,request('chatgpt.com:443'),'\r\n\r\n'),/^HTTP\/1\.1 403 /)
    assert.equal(dials,0)
  }
})

test('allow two exact targets, pin address and tunnel only payload through bridge', async t => {
  const echo = await local(t, socket => socket.pipe(socket))
  const visited = [], dials = []
  const localDial = net.createConnection
  const edge = await local(t, socket => serve(socket, async (host,opts) => {
    visited.push([host,opts])
    return [{address:publicIP}]
  }, opts => {
    dials.push(opts)
    return localDial(echo,loopback)
  }))
  t.mock.method(net,'createConnection', (...args) => {
    if(args[0]==='/run/bc-egress.sock') return localDial(edge,loopback)
    assert.equal(args[1],loopback)
    return localDial(...args)
  })
  const client = await bridge()
  assert.match(client.url,/^http:\/\/127\.0\.0\.1:\d+$/)
  try {
    for(const host of ['chatgpt.com','auth.openai.com']){
      const response = await exchange(Number(new URL(client.url).port),request(host+':443')+'payload','payload')
      assert.equal(response,'HTTP/1.1 200 Connection Established\r\n\r\npayload')
      assert.deepEqual(visited.shift(),[host,{family:4,all:true}])
      assert.deepEqual(dials.shift(),{host:publicIP,family:4,port:443})
    }
  } finally { await client.close() }
})

test('systemd-style fd 0 refuses forbidden request without output or logs', async t => {
  let exit
  let logs = ''
  const port = await local(t, socket => {
    const child = spawn(process.execPath,[fileURLToPath(new URL('./egress.mjs',import.meta.url))],
      {stdio:[socket,socket,'pipe']})
    child.stderr.on('data', data => { logs+=data })
    exit = once(child,'exit')
    socket.destroy()
  })
  assert.match(await exchange(port,request('outside.invalid:443'),'\r\n\r\n'),/^HTTP\/1\.1 403 /)
  assert.deepEqual(await exit,[0,null])
  assert.equal(logs,'')
})
