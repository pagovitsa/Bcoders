import {createConnection} from 'node:net'
import {createHash} from 'node:crypto'
export const hash = data => createHash('sha256').update(data).digest('hex')

export function call(role, input, timeout=165_000) {
  if (!['author','build','qa','review','pro'].includes(role)) throw Error('role')
  return new Promise((resolve,reject) => {
    const socket = createConnection('/run/bc-'+role+'.sock')
    let buffer=''
    socket.setEncoding('utf8')
    socket.setTimeout(timeout,()=>socket.destroy(Error('timeout')))
    socket.on('error',reject)
    socket.on('connect',()=>{
      const msg=JSON.stringify(input)+'\n'
      if(role==='pro')socket.end(msg)
      else socket.write(msg)
    })
    socket.on('data',data=>{
      buffer+=data
      if(buffer.length>12_000_000) socket.destroy(Error('oversize'))
      else if(buffer.includes('\n')){
        socket.destroy()
        try {resolve(JSON.parse(buffer))} catch {reject(Error('response'))}
      }
    })
    socket.on('end',()=>reject(Error('incomplete')))
  })
}
