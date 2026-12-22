import {readFileSync,readdirSync} from 'node:fs'
import {hash} from './rpc.mjs'

const variant='c7e397b17e689dd78cca4808469afef1ca2fa66a53bf11bc51c3ed9493c0245a'
const pins=[
 '68bf60bee5344447cb47806a9af4933a0dbadbb7a74a357c26a1fb2bf37a3684',
 '72418195c9af6931ea05ed9bd33e294b804bc2579005aaee4c2caa6d0e5096a7',
 '4eebbb0417280e90dbb65f05d58fe6667525b317b91bce3a936f148fac120812',
 '42db712474ee7bf485a6359aaa27bd50bc5e5b6af4af4b01c6db4e649605eaa9'
]
// pg_get_* deparsing is version dependent. Reproduce on the pinned PostgreSQL 16.
const canonical=['82cdc4134246fb44837e6d6d325465b0987d9685d4840d455c6eec229d843c31','23f58abe1ef3197e38a6cc798c42fc9f02878b6956615d18f6df2641c7e67de3','5cf8d36ec89c15cd77be94adaaeba6226092eecd43bce2518efb93b0ab951335','d1ea0826ee8dcd6617e493f3c005410c01e497e4bfd6cc24b3399d33d8462ba1']
const alternate=['8edc669916f12f85823f230dfc188f20113c722c3db5fcfaf94649bd70731334',canonical[2],canonical[2],canonical[3]]
function requireMatch(ok){if(!ok)throw Error('schema incompatible')}
export function scripts(){
 const dir=new URL('./db/',import.meta.url)
 const ids=readdirSync(dir).filter(id=>id.endsWith('.sql')).sort()
 requireMatch(ids.length===pins.length)
 return ids.map((id,i)=>{
  const sql=readFileSync(new URL(id,dir),'utf8')
  requireMatch(id===String(i+1).padStart(3,'0')+'.sql'&&hash(sql)===pins[i])
  return {id,sql,hash:pins[i]}
 })
}
export function verify(files,rows,fingerprint){
 const legacy=rows[0]?.hash===variant
 requireMatch(rows.length>0&&rows.length<=files.length)
 rows.forEach(({id,hash},i)=>requireMatch(id===files[i].id&&hash===(legacy&&i===0?variant:files[i].hash)))
 requireMatch(fingerprint===(legacy?alternate:canonical)[rows.length-1])
}
