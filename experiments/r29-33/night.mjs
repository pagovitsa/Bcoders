// Trusted package, no scheduling, helper dispatch, AI or global state.
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'hq-test-'))
const pkg=join(process.env.HOME,'.100x/pkg')
const cli=join(pkg,'bin/100x.mjs')
const call=(...args)=>execFileSync(process.execPath,[cli,'night',...args],{cwd:dir,env:{PATH:process.env.PATH,HOME:dir,X100_HOME:join(dir,'hm')},encoding:'utf8'})
const opts=JSON.parse(readFileSync(join(pkg,'lib/config.defaults.json')))
function load(file,hash){
 const path=join(pkg,'lib',file+'.mjs')
 assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash)
 return import(path)
}
try{
 process.env.X100_HOME=join(dir,'hm')
 const n=await load('night','3a40890a753028ce377cba18a9c9966c2c55d8e19b2cc57369985d7f40f8cced')
 const {watchdogEnd}=await load('watchdog','ed428b2f87aec468722361448a52a63791d4453420012786b9785ae368ce081e')
 assert.equal(watchdogEnd(dir,opts).ok,false)
 call('start','--until','+3h','--parallel','1','--brief','Red sample','--brief','Blue sample')
 const one=JSON.parse(call('next','--json'))
 const two=JSON.parse(call('next','--json'))
 assert(one.slug&&two.none)
 assert.equal(watchdogEnd(dir,opts).ok,true)
 const later=minutes=>new Date(Date.now()+minutes*60000)
 const before=n.nextProject(opts,{now:later(9)})
 const after=n.nextProject(opts,{now:later(11)})
 assert(before.none&&after.slug===one.slug)
 assert(n.nextProject(opts,{now:later(155)}).none)
 call('end')
 assert(n.nextProject(opts,{}).none)
 const stop=watchdogEnd(dir,opts)
 const report={first:one.slug,immediate:two.none,after9:before.none,after11:after.slug,
   simulation:'virtual minutes, handout only, no recordStart',watchdogWithoutDeadline:false,watchdogDuring:true,
   watchdogAfterEnd:stop.ok,dispatchAfterEnd:false,lateDispatch:false}
 writeFileSync('night.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
}finally{rmSync(dir,{recursive:true})}
