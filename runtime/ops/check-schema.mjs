import {readFileSync} from 'node:fs'
import {scripts,verify} from '../schema.mjs'

const [history,catalog]=process.argv.slice(2)
const lines=readFileSync(history,'utf8').trimEnd().split('\n')
const rows=lines.map(line=>{
 const [,hash,id]=/^([a-f0-9]{64})  db\/(\d{3}\.sql)$/.exec(line)||[]
 return {id,hash}
})
verify(scripts(),rows,readFileSync(catalog,'utf8').trim())
