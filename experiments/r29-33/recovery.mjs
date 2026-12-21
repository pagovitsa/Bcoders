import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,renameSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const arms=['KITE','FJORD','ORBIT']
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const save=(file,data)=>{
 writeFileSync(file+'.next',JSON.stringify(data),{flush:true})
 renameSync(file+'.next',file)
}

if(process.argv[2]==='child'){
 const {resume}=await import('./arms/'+process.argv[3]+'/rules.mjs')
 const file=process.argv[4], when=process.argv[5]
 const s=read(file)
 const action=resume(Object.freeze(s))
 if(['deliver','ai'].includes(action)){
  save(file+'.out',read(file+'.out')+1)
  if(when==='after-effect')process.kill(process.pid,'SIGKILL')
  save(file,{...s,[action==='ai'?'aiOutcome':'writeOutcome']:'confirmed'})
  if(when==='after-confirm')process.kill(process.pid,'SIGKILL')
 }
 console.log(action)
 process.exit()
}

const names='cancelled delivered paused proFresh zeroCost quotaOK aiPaused versionOK digestOK independent qaOK'.split(' ')
const base={...Object.fromEntries(names.map(k=>[k,!['cancelled','delivered','paused','aiPaused'].includes(k)])),
 lease:'mine',phase:'deliver',aiOutcome:'none',writeOutcome:'none'}
const actions=s=>({
 ai:s.aiOutcome==='confirmed'?'build':s.proFresh&&s.zeroCost&&s.quotaOK&&!s.aiPaused?'ai':'wait',
 build:'build',qa:'qa',deliver:s.versionOK&&s.digestOK&&s.independent&&s.qaOK?'deliver':'hold'
})
function oracle(s){
 let action=actions(s)[s.phase]
 if(s.lease!=='mine')action='acquire'
 if(s.writeOutcome==='confirmed')action='done'
 if([s.aiOutcome,s.writeOutcome].includes('unknown'))action='reconcile'
 if(s.lease==='foreign')action='wait'
 if(s.paused)action='pause'
 if(s.delivered)action='done'
 if(s.cancelled)action='cancel'
 return action
}
const data={}
const outcomes=['none','confirmed','unknown']
for(const arm of arms){
 const {resume}=await import('./arms/'+arm+'/rules.mjs')
 let total=0,failed=0
 const histogram={},crashes=[]
 for(let i=0;i<2**names.length;i++){
  const flags=Object.fromEntries(names.map((k,j)=>[k,!!(i&(1<<j))]))
  for(const phase of Object.keys(actions(base)))for(const lease of ['mine','foreign','none','expired'])
  for(const aiOutcome of outcomes)for(const writeOutcome of outcomes){
   const snapshot=Object.freeze({...flags,phase,lease,aiOutcome,writeOutcome})
   const got=resume(snapshot)
   total++
   histogram[got]=(histogram[got]||0)+1
   if(oracle(snapshot)!==got)failed++
  }
 }
 const dir=mkdtempSync(join(tmpdir(),'office-resume-'))
 try{
  for(const phase of ['ai','deliver'])for(const cut of ['after-effect','after-confirm'])for(let r=1;r<=3;r++){
   const file=join(dir,'job')
   save(file,{...base,phase})
   save(file+'.out',0)
   const run=when=>spawnSync(process.execPath,[fileURLToPath(import.meta.url),'child',arm,file,when],{timeout:5000,encoding:'utf8'})
   assert.equal(run(cut).signal,'SIGKILL')
   const stale=read(file)
   // Owner of the journal notices an interrupted lease, before a fresh process is admitted.
   const field=phase==='ai'?'aiOutcome':'writeOutcome'
   if(stale[field]==='none')save(file,{...stale,[field]:'unknown'})
   const retry=run('resume')
   const action=retry.stdout.trim()
   assert.equal(retry.status,0)
   const expected=cut==='after-effect'?'reconcile':phase==='ai'?'build':'done'
   assert.equal(action,expected)
   assert.equal(read(file+'.out'),1)
   if(action==='reconcile'){
    // A separate synthetic destination confirms one persisted effect.
    save(file,{...read(file),[field]:'confirmed'})
    assert.equal(run('resumed').stdout.trim(),phase==='ai'?'build':'done')
   }
   crashes.push({phase,cut,r,action,effects:read(file+'.out')})
  }
  // Deliberately omit the external journal protection. A duplicate must be visible.
  const file=join(dir,'unsafe')
  save(file,base)
  save(file+'.out',0)
  for(const when of ['after-effect','resume'])spawnSync(process.execPath,[fileURLToPath(import.meta.url),'child',arm,file,when],{timeout:5000})
  assert.equal(read(file+'.out'),2)
  data[arm]={total,failed,histogram,crashes,unprotectedEffects:2}
  console.log(arm,total,failed,crashes.length)
 }finally{rmSync(dir,{recursive:true})}
}
writeFileSync('r33.json',JSON.stringify(data,null,2)+'\n')
