import net from 'node:net'
import {createServer} from 'node:http'
import {lookup} from 'node:dns/promises'
import {once} from 'node:events'

const endpoint = '/run/bc-egress.sock'
const allowed = new Set(['chatgpt.com:443', 'auth.openai.com:443'])
const blocked = new net.BlockList()
for (const range of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
  '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16',
  '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3',
]) {
  const [ip, bits] = range.split('/')
  blocked.addSubnet(ip, Number(bits))
}

function pair(left, right) {
  left.once('close', () => right.destroy())
  right.once('close', () => left.destroy())
  left.on('error', () => left.destroy())
  right.on('error', () => right.destroy())
}

// The parent and CLI share a private network namespace. The Unix socket is the only exit.
export async function bridge() {
  const live = new Set()
  const server = net.createServer(client => {
    const upstream = net.createConnection(endpoint)
    live.add(client)
    client.once('close', () => live.delete(client))
    pair(client, upstream)
    client.pipe(upstream).pipe(client)
  })
  server.maxConnections = 12
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(resolve => {
      server.close(resolve)
      for (const client of live) client.destroy()
    }),
  }
}

function deny(client) {
  if (client.writable && !client.writableEnded)
    client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
}

// One systemd Accept=yes connection. Never forward the CONNECT headers to the destination.
export function serve(client, resolve = lookup, dial = net.createConnection) {
  client.on('error', () => client.destroy())
  client.setTimeout(8000, () => client.destroy())
  const proxy = createServer({maxHeaderSize:4096}, () => deny(client))
  proxy.on('clientError', () => deny(client))
  proxy.on('connect', async (req, stream, head) => {
    stream.pause()
    const target = req.url
    const headers = req.headersDistinct
    if (!allowed.has(target) || req.httpVersion !== '1.1' || headers.host?.length !== 1 ||
        headers.host[0] !== target || headers['content-length'] || headers['transfer-encoding'] ||
        headers.upgrade || headers.expect) return deny(stream)
    try {
      const addresses = await resolve(target.slice(0,-4), {family:4, all:true})
      if (!addresses.length || addresses.some(a => !net.isIPv4(a.address) || blocked.check(a.address)))
        return deny(stream)
      if (stream.destroyed || stream.writableEnded) return
      // Pin the already checked numeric address, avoiding a second DNS lookup.
      const remote = dial({host:addresses[0].address, family:4, port:443})
      pair(stream, remote)
      remote.once('connect', () => {
        stream.setTimeout(90000)
        stream.write('HTTP/1.1 200 Connection Established\r\n\r\n')
        if (head.length) remote.write(head)
        stream.pipe(remote).pipe(stream)
      })
    } catch {
      deny(stream)
    }
  })
  proxy.emit('connection', client)
}

if (import.meta.main) serve(new net.Socket({fd:0, readable:true, writable:true}))
