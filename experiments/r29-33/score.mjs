// Run after blind reviews. Use the pinned 100x two-order rule via a disposable copy.
import {readFileSync as bytes,appendFileSync,writeFileSync,mkdtempSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const digest=path=>createHash('sha256').update(bytes(path)).digest('hex')
const read=path=>JSON.parse(bytes(path))
const pkg=join(process.env.HOME,'.100x/pkg')
const tmp=mkdtempSync(join(tmpdir(),'pairs-'))
let decide
try{
 cpSync(pkg,tmp,{recursive:true})
 const file=join(tmp,'lib/eval/tally.mjs')
 assert.equal(digest(file),'c2a05c8f8399e37badd9912887dc742720ee186ac677ba42f63979ccf162e6e4')
 appendFileSync(file,'\nexport {decide}\n')
 ;({decide}=await import(file))
}finally{rmSync(tmp,{recursive:true})}
const key=read('blind-map.json'),seal=read('seal.json')
assert.equal(digest('blind-map.json'),seal.key)
const reviewers=['north','south','west']
const arms=['east','lake','reed'], products=['harbor','mint']
const stages={first:read('first.json'),last:read('last.json')}
const result={panels:{},scores:{},comparisons:{},gains:{}}
const pairs={},grades={}
const total=a=>a.reduce((s,n)=>s+n,0)
const average=a=>Math.round(100*total(a)/a.length)/100
for(const who of reviewers){
 const input=read('judges/'+who+'.json'),map=key[who]
 const panel=seal.panels[who]
 assert.equal(input.picks.length,8)
 const orders=pairs[who]=[]
 const scores=grades[who]={}
 const twins=Object.values(map).find((v,i,a)=>a.indexOf(v)!==i)
 for(const [letter,name] of Object.entries(map)){
  const s=input.scores[letter]
  assert(s.length===3&&s.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=[40,30,30][i]))
  if(!scores[name])scores[name]=s
 }
 let duplicate=false,broken=false
 for(const [i,[a,b]] of panel.pairs.entries()){
  const choice=input.picks[i]
  assert([a,b,'='].includes(choice))
  if(map[a]===map[b])duplicate=choice==='='
  else if([map[a],map[b]].includes('control'))broken=choice!=='='&&map[choice]!=='control'
  else orders.push({a:map[a],b:map[b],winner:map[choice]||'tie'})
 }
 const twinScores=Object.keys(map).filter(k=>map[k]===twins).map(k=>total(input.scores[k]))
 result.panels[who]={duplicate,broken,twinScores}
}
const valid=Object.values(result.panels).every(p=>p.duplicate&&p.broken)
for(const name of Object.keys(grades.north)){
 if(name==='control')continue
 const [stage,slug]=name.split('/'),x=stages[stage][slug]
 const [team,task]=slug.split('-')
 assert.equal(digest('design/'+team.toUpperCase()+'/'+stage+'/'+task+'.tsx'),x.sha256)
 const scores=reviewers.map(w=>grades[w][name])
 result.scores[name]={eligible:x.eligible,bonus:x.benefit,bytes:x.size,totals:scores.map(total),mean:average(scores.map(total)),axes:[0,1,2].map(i=>average(scores.map(s=>s[i])))}
}
const choose=(arr,field)=>{
 if(arr.length===1)return arr[0]
 if(!arr.length)return 'none'
 return arr.find(name=>arr.every(other=>name===other||field(name,other)===name))||'tie'
}
for(const app of products){
 const all=arms.map(k=>'last/'+k+'-'+app)
 const ok=all.filter(n=>result.scores[n].eligible)
 const matrix=[]
 for(const x of pairs.north.filter(m=>all.includes(m.a))){
  const reverse=pairs.south.find(y=>y.a===x.b&&y.b===x.a)
  assert(reverse)
  const ref=pairs.west.find(y=>[x.a,x.b].includes(y.a)&&[x.a,x.b].includes(y.b))
  const encode=y=>({winner:y.winner==='tie'?'tie':y.winner===y.a?'A':'B'})
  const out=decide({first:x.a,second:x.b},encode(x),encode(reverse))
  const deltas=['north','south'].map(w=>total(grades[w][x.a])-total(grades[w][x.b]))
  matrix.push({l:x.a,r:x.b,orders:[x.winner,reverse.winner],b:out.winner||'tie',outcome:out.outcome,
    c:deltas.every(d=>d>=3)?x.a:deltas.every(d=>d<=-3)?x.b:'tie',deltas,ref:ref.winner})
 }
 assert.equal(matrix.length,3)
 const by=key=>choose(ok,(n,m)=>matrix.find(p=>[p.l,p.r].includes(n)&&[p.l,p.r].includes(m))[key])
 const A=ok.toSorted((l,r)=>Number(result.scores[r].bonus)-Number(result.scores[l].bonus)||result.scores[l].bytes-result.scores[r].bytes||stages.last[l.slice(5)].sha256.localeCompare(stages.last[r.slice(5)].sha256))[0]||'none'
 result.comparisons[app]={valid,eligible:ok,A,B:by('b'),C:by('c'),independent:by('ref'),matrix}
 for(const name of all){
  const first=result.scores[name.replace('last/','first/')], last=result.scores[name]
  result.gains[name]={passed:[first.eligible,last.eligible],additionalBytes:last.bytes-first.bytes,meanChange:average(first.totals.map((v,i)=>last.totals[i]-v)),changes:first.totals.map((v,i)=>last.totals[i]-v)}
 }
}
writeFileSync('scores.json',JSON.stringify(result,null,2)+'\n')
console.log(result.panels)
for(const [p,{matrix,...rest}] of Object.entries(result.comparisons))console.log(p,rest)
for(const [id,x] of Object.entries(result.scores))console.log(id,x.eligible,x.mean,x.axes.join('/'))
