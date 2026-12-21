import {createServer,request} from 'node:http'
import {readFileSync} from 'node:fs'
import {createHash,timingSafeEqual,randomBytes} from 'node:crypto'
const host='127.0.0.1:39270'
const page=readFileSync('dashboard/index.html','utf8')
const sha=value=>createHash('sha256').update(value).digest()
const script=sha(page.match(/<script>([\s\S]+?)<\/script>/)[1]).toString('base64')
const secret=readFileSync('/var/lib/bc-web/key','utf8').trim()
if(!/^[a-f0-9]{64}$/.test(secret))throw Error('owner key')
let cookie,until=0,failures=[]
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'sha256-"+script+"'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
 'Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY'}
const server=createServer({requestTimeout:10000,headersTimeout:8000},async(req,res)=>{
 const reject=code=>res.writeHead(code,headers).end('{}')
 try{
  const {headers:h,method,url}=req
  if(h.host!==host||h.origin&&h.origin!=='http://'+host||h['sec-fetch-site']==='cross-site')return reject(403)
  if(method==='GET'&&url==='/')return res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8'}).end(page)
  let data=''
  if(method==='POST'){
   if(!['/api/login','/api/command'].includes(url)||h.origin!=='http://'+host||h['x-bcoders']!=='owner'||h['content-type']!=='application/json')return reject(403)
   req.setEncoding('utf8')
   for await (const chunk of req){data+=chunk;if(data.length>20000)return reject(413)}
   if(url==='/api/login'){
    failures=failures.filter(at=>Date.now()-at<60000)
    if(failures.length>=6)return reject(429)
    failures.push(Date.now())
    const {key}=JSON.parse(data)
    if(typeof key!=='string'||!timingSafeEqual(sha(key),sha(secret)))return reject(401)
    failures=[]
    cookie='bc='+randomBytes(32).toString('hex')
    until=Date.now()+3600000
    return res.writeHead(200,{...headers,'Set-Cookie':cookie+'; HttpOnly; SameSite=Strict; Path=/api; Max-Age=3600'}).end('{}')
   }
  }else if(method!=='GET'||!(url==='/api/state'||/^\/api\/delivery\/p-[0-9a-f-]{36}$/.test(url)))return reject(404)
  if(Date.now()>=until||!h.cookie?.split(/;\s*/).includes(cookie))return reject(401)
  const upstream=request({socketPath:'/run/bc-owner.sock',path:url,method,agent:false,timeout:14000},r=>{
    const meta={...headers,'Content-Type':r.headers['content-type']||'application/json'}
    if(r.headers['content-disposition'])meta['Content-Disposition']=r.headers['content-disposition']
    res.writeHead(r.statusCode,meta)
    r.on('error',()=>res.destroy()).pipe(res)
  })
  upstream.on('timeout',()=>upstream.destroy()).on('error',()=>res.headersSent?res.destroy():reject(503))
  upstream.end(data)
 }catch{reject(400)}
})
server.maxConnections=32
server.listen(39270,'127.0.0.1')
