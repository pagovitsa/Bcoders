import {createServer} from 'node:http'
import {state} from './state.mjs'
import {command,delivery} from './queue.mjs'
import {startQueue} from './db.mjs'
await startQueue()
// Only bc-web can reach the systemd socket. No raw SQL or Pro actions.
createServer(async(req,res)=>{
 res.setHeader('content-type','application/json')
 try {
  if(req.method==='GET'&&req.url==='/api/state')return res.end(JSON.stringify(await state()))
  if(req.method==='GET'&&/^\/api\/delivery\/p-[0-9a-f-]{36}$/.test(req.url)){
    const id=req.url.split('/').pop()
    const {data}=await delivery(id)
    res.setHeader('content-disposition','attachment; filename="'+id+'.zip"')
    res.setHeader('content-type','application/zip')
    return res.end(data)
  }
  if(req.method==='POST'&&req.url==='/api/command'){
   let input=''
   req.setEncoding('utf8')
   for await (const chunk of req){input+=chunk;if(input.length>20000)throw Error('limit')}
   const body=JSON.parse(input)
   if(Object.keys(body).some(k=>!['action','project','requestId','priority','version','goal','fixture'].includes(k))||
       (body.goal!=null&&(typeof body.goal!=='string'||/\b(?:password|bearer|api[_-]?key)\b|sk-[A-Za-z0-9_-]{10}/i.test(body.goal))))throw Error('invalid')
   return res.end(JSON.stringify({project:await command(body)}))
  }
  res.writeHead(404).end('{}')
 }catch(e){res.writeHead(e.message==='stale'||e.code==='23505'?409:400).end('{}')}
}).listen({fd:3})
