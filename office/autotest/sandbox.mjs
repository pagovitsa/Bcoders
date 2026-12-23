import {spawnSync} from 'node:child_process'
import {isDeepStrictEqual as same} from 'node:util'

// This program runs inside the disposable container. Only source and a single input cross the boundary.
const worker = [
  "import {readFileSync} from 'node:fs'",
  "const {source,input}=JSON.parse(readFileSync(0,'utf8'))",
  "const target=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))",
  "const answer=await target.solve(input)",
  "const text=JSON.stringify(answer,(_,v)=>{",
  "  if(!['object','boolean','number','string'].includes(typeof v) ||",
  "     (typeof v==='number'&&!Number.isSafeInteger(v))) throw Error('unsupported result')",
  "  return v",
  "})",
  "if(Buffer.byteLength(text)>16384) throw Error('large result')",
  "process.stdout.write(text)"
].join('\n')

function docker(args,input,timeout=10000) {
  const r=spawnSync('/usr/bin/docker',['--host=unix:///var/run/docker.sock',...args],{
    encoding:'utf8',input,timeout,maxBuffer:32768,killSignal:'SIGKILL',
    env:{PATH:'/usr/bin:/bin',HOME:'/nonexistent',DOCKER_CONFIG:'/nonexistent'}
  })
  if(r.error?.code==='ETIMEDOUT') throw Error('timeout')
  if(r.error?.code==='ENOBUFS') throw Error('output-limit')
  if(r.error || r.status!==0) throw Error(args[0]==='start'?'program-error':'isolation-error')
  return r.stdout.trim()
}

export function isolated(image,source,input) {
  if(!/^sha256:[0-9a-f]{64}$/.test(image)||typeof source!=='string'||!source.trim()||
     Buffer.byteLength(source)>65536) throw Error('invalid-target')
  const payload=JSON.stringify({source,input})
  if(Buffer.byteLength(payload)>147456)throw Error('input-limit')
  const id=docker(['create','--pull=never','-i','--network=none','--read-only',
    '--cap-drop=ALL','--security-opt=no-new-privileges','--user=65534:65534',
    '--pids-limit=32','--memory=192m','--memory-swap=192m','--cpus=0.8','--ipc=none',
    '--ulimit=nofile=64:64','--ulimit=cpu=2:3','--ulimit=core=0','--log-driver=none',
    '--env=TZ=UTC','--entrypoint=/node',image,'--permission','--no-addons','--max-old-space-size=64',
    '--disable-proto=throw','--input-type=module','-e',worker])
  if(!/^[a-f0-9]{64}$/.test(id))throw Error('isolation-error')
  try {
    const raw=docker(['start','-ai',id],payload,5000)
    if(docker(['inspect','--format','{{.State.ExitCode}}',id])!=='0')throw Error('program-error')
    if(Buffer.byteLength(raw)>16384)throw Error('output-limit')
    try {return JSON.parse(raw)}catch{throw Error('invalid-output')}
  } finally {
    docker(['rm','-f',id])
  }
}

export function repeat(image,source,input) {
  const first=isolated(image,source,input)
  const second=isolated(image,source,input)
  if(!same(first,second))throw Error('unstable')
  return first
}
