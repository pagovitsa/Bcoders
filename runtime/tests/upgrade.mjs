import assert from 'node:assert/strict'
import {pool,one,lab,tx,migrateSchema,file} from '../db.mjs'
import {hash} from '../rpc.mjs'

assert.equal(lab,'lab_hq9000000001')
assert.equal(pool.options.host,'/run/bc-db')
const row=sql=>one(pool,sql)
const read=()=>row("SELECT to_jsonb(c)-'ai'-'enabled_revision' AS protected, ai-'reserve' AS ai, ai->'reserve' AS reserve, (SELECT jsonb_agg(m ORDER BY id) FROM migrations m) AS history FROM control c")
const upgrade=()=>tx(migrateSchema)
try{
 assert.equal((await row(`SELECT current_database()='lab_hq9000000001' AND current_user='bc-core'
  AND inet_server_addr() IS NULL
  AND NOT EXISTS(SELECT FROM pg_class WHERE relnamespace='public'::regnamespace) AS empty_lab`)).empty_lab,true)
 const blocker=await pool.connect()
 await blocker.query('BEGIN; SELECT pg_advisory_xact_lock(27001)')
 const both=Promise.all([upgrade(),upgrade()])
 try{
  const until=Date.now()+10000
  while((await row("SELECT count(*)::int AS waiting FROM pg_locks WHERE locktype='advisory' AND objid=27001 AND NOT granted AND database=(SELECT oid FROM pg_database WHERE datname=current_database())")).waiting!==2)
   assert(Date.now()<until,'expected both migrators waiting')
 }finally{await blocker.query('ROLLBACK');blocker.release()}
 await both
 assert.equal((await read()).reserve,null)
 assert.equal((await read()).history.length,4)
 for(const reserve of [10,0]){
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public; CREATE TABLE migrations(id text PRIMARY KEY,hash text NOT NULL, applied timestamptz DEFAULT now())')
  const original=file('db/001.sql').replace('"reserve":10','"reserve":'+reserve)
  await pool.query(original)
  await pool.query("INSERT INTO migrations VALUES ('001.sql',$1)",[hash(original)])
  await pool.query(`UPDATE control SET active_ai=gen_random_uuid(), paused=true,ai_paused=true,
   measured_at=now(),ai=ai||'{"remaining":17,"extra":{"keep":true}}'`)
  const before=await read()
  const wrong=async(sql)=>{
   await assert.rejects(tx(async c=>{await c.query(sql);await migrateSchema(c)}),/schema incompatible/)
   assert.deepEqual(await read(),before)
  }
  await wrong("UPDATE migrations SET hash=repeat('a',64)")
  await wrong("ALTER TABLE control ALTER COLUMN ai SET DEFAULT '{}'::jsonb")
  await wrong("ALTER TABLE tasks DROP CONSTRAINT tasks_role_id_role_version_fkey")
  // Fail after the real 003 DDL and data write, before recording it.
  await assert.rejects(tx(c=>migrateSchema({
   query(sql,args){
    if(sql.startsWith('INSERT INTO migrations')&&args[0]==='003.sql')return c.query('SELECT 1/0')
    return c.query(sql,args)
   }
  })),{code:'22012'})
  assert.deepEqual(await read(),before)
  assert.equal((await row("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name='control' AND column_name='enabled_revision'")).n,0)
  await upgrade()
  const after=await read()
  assert.deepEqual({...after,ai:before.ai,reserve,history:after.history.slice(0,1)},before)
  assert.equal(after.reserve,null)
  assert.deepEqual(after.ai,{allowed:false,reasons:['AUTH_REQUIRED'],reason:'Απαιτείται σύνδεση ChatGPT Pro',extra:{keep:true}})
  assert.equal(after.history.length,4)
  await upgrade()
  assert.deepEqual(await read(),after)
 }
 console.log('P1-01 clean, two simultaneous migrators, both histories, unknown hash, DDL drift, rollback, retry and repeat OK')
}finally{await pool.end()}
