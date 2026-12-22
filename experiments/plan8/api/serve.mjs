import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {migrate,handle} from './domain.mjs'
const html=readFileSync(new URL('./index.html',import.meta.url))
const db=new DatabaseSync(process.argv[2]||new URL('./lab.sqlite',import.meta.url))
db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON')
migrate(db)
const server=createServer(async(req,res)=>{
  const host='127.0.0.1:'+server.address().port
  const send=(code,obj)=>{
    res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(JSON.stringify(obj))
  }
  try{
    if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return send(403,{error:'origin'})
    if(req.method==='GET'&&req.url==='/'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
      return res.end(html)
    }
    let body
    if(req.method==='POST'){
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(415,{error:'json'})
      const parts=[]
      let size=0
      for await(const part of req){
        size+=part.length
        if(size>16384)return send(413,{error:'size'})
        parts.push(part)
      }
      try{body=JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{return send(400,{error:'json'})}
    }
    const [code,value]=handle(db,req.method,req.url,body)
    send(code,value)
  }catch{send(500,{error:'internal'})}
})
server.listen(Number(process.argv[3]??0),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port))
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>db.close()))
