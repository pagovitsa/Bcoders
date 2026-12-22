import {lab,one,tx,migrateSchema} from '../current/runtime/db.mjs'

export async function initLab(){
 if(!/^lab_hq[0-9]{10}$/.test(lab))throw Error('lab name')
 await tx(async c=>{
  const {ok}=await one(c,`SELECT current_database()=$1 AND current_user='bc-core'
   AND inet_server_addr() IS NULL
   AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='public'::regnamespace) AS ok`,[lab])
  if(!ok || c.host!=='/run/bc-db' || c.port!==55427)throw Error('lab identity or state')
  await migrateSchema(c)
 })
}
