import pg from 'pg'
import {PgBoss} from 'pg-boss'
import {readFileSync,readdirSync} from 'node:fs'
import {hash} from './rpc.mjs'
const name = process.argv.find(s=>s.startsWith('--lab='))?.slice(6)
if(name!==undefined && !/^lab_[a-z0-9]{6,20}$/.test(name)) throw Error('lab')
export const lab=name
const config={host:'/run/bc-db',port:55427,user:'bc-core',database:name||'studio',max:6,connectionTimeoutMillis:4000}
export const pool=new pg.Pool(config)
export const boss=new PgBoss({...config, application_name:'bc-runtime',schedule:false})
boss.on('error',()=>console.error('queue error'))
pool.on('error',()=>console.error('database disconnected'))
export const db=c=>({executeSql:(text,args)=>c.query(text,args)})
export const one=async(c,sql,args=[])=>(await c.query(sql,args)).rows[0]
export const file=p=>readFileSync(new URL(p,import.meta.url),'utf8')
export const revision=file('revision').trim()
export const roles=JSON.parse(file('roles.json'))
export const queues=['produce','build','quality','verify','release','maintenance','research']
export async function tx(fn) {
 const c=await pool.connect()
 try{
   await c.query('BEGIN')
   const result=await fn(c)
   await c.query('COMMIT')
   return result
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
 finally{c.release()}
}
export async function migrate(){
 await tx(async c=>{
  await c.query('SELECT pg_advisory_xact_lock(27001)')
  await c.query('CREATE TABLE IF NOT EXISTS migrations(id text PRIMARY KEY, hash text NOT NULL, applied timestamptz DEFAULT now())')
  const files=readdirSync(new URL('./db/',import.meta.url)).filter(s=>s.endsWith('.sql')).sort()
  for(const old of (await c.query('SELECT * FROM migrations')).rows)
   if(!files.includes(old.id)||hash(file('db/'+old.id))!==old.hash)throw Error('schema incompatible')
  for(const f of files){
   if(await one(c,'SELECT 1 FROM migrations WHERE id=$1',[f]))continue
   const sql=file('db/'+f)
   await c.query(sql)
   await c.query('INSERT INTO migrations(id,hash) VALUES ($1,$2)',[f,hash(sql)])
  }
  if(new Set(roles.map(r=>r.id)).size!==51||roles.some(r=>r.id===r.reviewer))throw Error('roles')
  for(const r of roles)await c.query('INSERT INTO roles VALUES ($1,1,$2,$3) ON CONFLICT DO NOTHING',
    [r.id,{...r,limitSec:180,skills: r.id===38?['playwright-best-practices']:r.id===27?['nextjs-best-practices']:[],certified:false},
     [1,2,5,10,14,26,27,29,31,36,38,44,45,48,49,51].includes(r.id)])
 })
 await startQueue()
}
export async function startQueue(){
 await boss.start()
 for(const q of queues)await boss.createQueue(q,{expireInSeconds:600,retryLimit:0,retentionSeconds:86400})
}
export async function close(){await boss.stop({graceful:false});await pool.end()}
export async function event(c,project,actor,message,details={}){
 await c.query('INSERT INTO events(project,actor,message,details) VALUES($1,$2,$3,$4)',[project,actor,message,details])
}
