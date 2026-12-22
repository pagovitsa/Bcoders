import {openSync,closeSync,constants,fstatSync,lstatSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
// No HTTP route. Keep the same exclusive file description as the CLI launcher
// through commit. Never signal an orphan or remove a marker during inspection.
export const stop='Verify the Pro CLI lock and active-group have no live owner. Keep the slot blocked.'
export function lockIdleCLI(home){
 const fd=openSync(home+'cli.lock',constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
 try{
  const st=fstatSync(fd)
  if(!st.isFile()||st.uid!==lstatSync(home).uid||(st.mode&0o077)||
     spawnSync('/usr/bin/flock',['-xn','3'],{stdio:['ignore','ignore','ignore',fd]}).status!==0)throw Error(stop)
  let group
  try{
   const marker=openSync(home+'active-group',constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
   try{
    const meta=fstatSync(marker)
    if(!meta.isFile()||meta.uid!==st.uid||meta.size>20)throw Error(stop)
    group=Number(readFileSync(marker,'utf8'))
   }finally{closeSync(marker)}
  }catch(e){if(e.code!=='ENOENT')throw e}
  if(group!==undefined){
   if(!Number.isSafeInteger(group)||group<=1)throw Error(stop)
   try{process.kill(-group,0);throw Error(stop)}catch(e){if(e.code!=='ESRCH')throw Error(stop)}
  }
  return fd
 }catch(e){closeSync(fd);throw e}
}
