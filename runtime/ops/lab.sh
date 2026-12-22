#!/bin/bash
# T01, T02, T12 (without guest reboot), T16. No access to studio or the Pro socket.
set -euo pipefail
isolated(){
cd /opt/bcoders/current/runtime || return 1
sudo -n unshare --mount --pid --fork --mount-proc --kill-child --net --propagation private /bin/bash -s <<'ROOT'
set -euo pipefail
mount -t tmpfs -o size=32M,mode=1777 tmpfs /tmp
for worker in product resilience author build qa review; do
  test -S "/run/bc-$worker.sock"
  touch "/tmp/bc-$worker.sock"
  mount --bind "/run/bc-$worker.sock" "/tmp/bc-$worker.sock"
done
mount -t tmpfs -o size=4M,mode=0755 tmpfs /run
ln -s /tmp/bc-*.sock /run/
install -d -m 0755 -o bc-pg /run/bc-db
for user in bc-pg bc-core bc-pro; do
  mount -t tmpfs -o mode=0700,uid="$(id -u "$user")",size=4G tmpfs "/var/lib/$user"
done
test ! -e /run/bc-db/.s.PGSQL.55427
test ! -e /run/bc-pro.sock
test ! -d /var/lib/bc-pg/db
exec /usr/bin/python3 -I -B - <<'PY'
import base64, hashlib, io, json, os, signal, subprocess, sys, time, zipfile
from pathlib import Path

db = 'lab_hq9000000002'
data = '/var/lib/bc-pg/fixture'
node = '/opt/bcoders/node/bin/node'
flag = '--lab=' + db
pg = '/opt/bcoders/pg/usr/lib/postgresql/16/bin/'
report = {key:{'pass':False,'observed':'Δεν εκτελέστηκε'} for key in ('T01','T02','T12','T16')}
test = 'T01'
stage = 'initdb'
service = None

def result(key, ok, description):
    report[key] = {'pass':ok,'observed':description}

def identity(user):
    return dict(user=user, group=user, extra_groups=[], stdin=subprocess.DEVNULL,
                env={'PATH':'/usr/bin:/bin', 'HOME':'/var/lib/'+user, 'LANG':'C.UTF-8',
                     'LD_LIBRARY_PATH':'/opt/bcoders/pg/usr/lib/x86_64-linux-gnu'})

def run(user, args, expected=0, timeout=20):
    proc = subprocess.run(args, **identity(user), text=True, capture_output=True, timeout=timeout)
    if proc.returncode != expected:
        raise RuntimeError(f'{Path(args[0]).name} exit={proc.returncode}')
    return proc.stdout.strip()

def sql(query, name=db):
    return run('bc-pg',[pg+'psql','-XqAtw','-v','ON_ERROR_STOP=1','-h','/run/bc-db',
                        '-p','55427','-d',name,'-c',query])

def pgctl(action, *args):
    run('bc-pg',[pg+'pg_ctl','-D',data,'-w','-l','/var/lib/bc-pg/lab.log',action,*args])

def startup():
    pgctl('start','-o','-k /run/bc-db -p 55427 -c listen_addresses= -c jit=off -c shared_buffers=32MB')
    assert sql('SHOW data_directory','postgres') == data

def js(body, *args):
    return run('bc-core',[node,'--input-type=module','-e',"""
        import {pool,one,migrate,startQueue,close,lab} from './db.mjs'
        import {command,delivery} from './queue.mjs'
        import {call} from './rpc.mjs'
        if(!lab || !(await one(pool,"SELECT current_database()=$1 AS ok",[lab])).ok)throw Error('lab')
        try { """ + body + """ } finally { await close() }
        """,'--',flag,*args], timeout=120)

def command(action, fixture='hotel'):
    return js("""
        await startQueue()
        const {version}=await one(pool,'SELECT version FROM control')
        console.log(await command({requestId:crypto.randomUUID(), project:'all', version,
                    action:process.argv[2], fixture:process.argv[3]}))
        """, action, fixture)

def wait(query, seconds):
    end = time.monotonic()+seconds
    while time.monotonic()<end:
        assert service.poll() is None, 'coordinator exited'
        if sql(query)=='t': return
        time.sleep(.25)
    raise TimeoutError()

def launch():
    global service
    old = sql("SELECT coalesce(extract(epoch FROM started),0) FROM control")
    service = subprocess.Popen([node,'service.mjs',flag], **identity('bc-core'), start_new_session=True,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wait(f'SELECT extract(epoch FROM started)>{old} AND heartbeat>=started FROM control', 12)

def check_zip(project, fixture):
    payload = sql(f"""SELECT encode(o.data,'base64') FROM deliveries d JOIN outputs o ON o.task=d.artifact
                      WHERE d.project='{project}' AND d.manifest->>'hash'=o.digest
                      AND d.manifest->>'receipt'=d.receipt::text""")
    raw = base64.b64decode(payload)
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        assert z.testzip() is None and z.read('START.txt') and z.read('out/index.html')
        assert z.read('index.html' if fixture=='hotel' else 'server.mjs')
    return js("""
        const row=await delivery(process.argv[2])
        if(row.digest!==process.argv[4])throw Error('hash')
        const qa=await call('qa',{fixture:process.argv[3],sourceHash:row.manifest.source,
                         hash:row.digest,artifact:row.data.toString('base64')})
        if(!qa.ok||!qa.passed||qa.hash!==row.digest||!(qa.checks>0))throw Error('qa')
        console.log(qa.checks)
        """,project, fixture, hashlib.sha256(raw).hexdigest())

def abort(*args):
    raise TimeoutError()

signal.signal(signal.SIGALRM, abort)
signal.alarm(280)
try:
    run('bc-pg',[pg+'initdb','-D',data,'--locale=C.UTF-8','--auth-local=peer','--auth-host=reject','--data-checksums'])
    startup()
    sql('CREATE ROLE "bc-core" LOGIN','postgres')
    sql(f'CREATE DATABASE {db} OWNER "bc-core"','postgres')
    sql(f'REVOKE ALL ON DATABASE {db} FROM PUBLIC')
    stage='migrations'
    js('await migrate()')
    command('pause')
    state = """SELECT (SELECT jsonb_agg(m ORDER BY id) FROM migrations m),
                      (SELECT jsonb_agg(r ORDER BY id) FROM roles r),
                      (SELECT array_agg(name ORDER BY name) FROM pgboss.queue),
                      (SELECT jsonb_agg(c) FROM commands c)"""
    first=sql(state)
    js('await migrate()')
    assert first==sql(state)
    assert sql("""SELECT paused AND profile='local-test' AND (SELECT count(*) FROM roles)=51
                  AND (SELECT count(*) FROM migrations)>0 AND (SELECT count(*) FROM pgboss.queue)=7
                  AND (SELECT count(*) FROM commands WHERE action='pause')=1 FROM control""")=='t'
    stage='leader'
    launch()
    run('bc-core',[node,'service.mjs',flag],expected=73)
    assert sql("SELECT paused AND active_ai IS NULL FROM control")=='t'
    command('resume')
    assert sql('SELECT NOT paused FROM control')=='t'
    result(test,True,'Καθαρή PostgreSQL, δύο εφαρμογές σχήματος χωρίς μεταβολή δεδομένων, 51 ρόλοι, 7 ουρές, παύση και συνέχιση, δεύτερη υπηρεσία exit 73.')
    test,stage='T02','submit'
    hotel=command('submit')
    wait("SELECT EXISTS(SELECT FROM tasks WHERE state='running' AND step='build' AND generation=1)",25)
    test,stage='T12','restart'
    start=time.monotonic()
    service.kill()
    assert service.wait(5)==-signal.SIGKILL
    pgctl('stop','-m','immediate')
    run('bc-pg',[pg+'pg_isready','-h','/run/bc-db','-p','55427','-d',db,'-q'],expected=2)
    startup()
    assert sql("SELECT count(*) FROM briefs")=='1'
    assert sql("SELECT count(*) FROM tasks WHERE step='build' AND state='running'")=='1'
    gap=round((time.monotonic()-start)*1000)
    full=command('submit','hotel-full')
    launch()
    stage='lease recovery'
    wait(f"""SELECT EXISTS(SELECT FROM tasks WHERE project='{hotel}' AND generation=1
                           AND step='build' AND attempts=2)""",95)
    elapsed=round(time.monotonic()-start,1)
    result(test,False,f'SIGKILL συντονιστή και άμεση διακοπή PostgreSQL. Βάση ξανά διαθέσιμη σε {gap} ms, νέα ανάθεση σε {elapsed} s χωρίς επανυποβολή. Εκκρεμεί επανεκκίνηση guest.')
    test,stage='T02','processing'
    wait("SELECT count(*)=2 FROM runs WHERE status IN ('done','failed')",150)
    assert sql("SELECT count(*) FROM runs WHERE status='done'")=='2', 'failed run'
    assert sql("SELECT count(*) FROM commands WHERE action='submit'")=='2'
    assert sql("SELECT count(*) FROM deliveries WHERE manifest->>'origin'='SIMULATED_AI'")=='2'
    result(test,True,'Δύο υποβολές από διεργασίες που έκλεισαν. Δύο ιδιωτικές παραδόσεις από χωριστή υπηρεσία χωρίς dashboard, με προσομοίωση AI.')
    test,stage='T16','QA evidence'
    assert sql(f"""SELECT count(*) FROM reviews r JOIN tasks t ON t.id=r.task WHERE project='{hotel}'
                   AND generation=1 AND reviewer='qa' AND NOT passed AND t.state='failed'""")=='1'
    assert sql(f"""SELECT count(*) FROM deliveries d WHERE ((d.project='{hotel}' AND d.generation=2)
                  OR (d.project='{full}' AND d.generation=1)) AND 2=(SELECT count(DISTINCT r.reviewer)
                  FROM reviews r WHERE r.artifact=d.artifact AND passed AND reviewer IN ('qa','review')
                  AND r.digest=d.manifest->>'hash')""")=='2'
    service.terminate()
    assert service.wait(12)==0
    assert sql("SELECT count(*) FROM runs WHERE plan->'decision'->>'winner' IN ('A','Z') AND jsonb_array_length(plan->'decision'->'offers')=2")=='2'
    assert sql("SELECT count(DISTINCT plan->'decision'->>'winner') FROM runs")=='2'
    stage='hotel ZIP'
    small_checks=check_zip(hotel,'hotel')
    stage='hotel-full ZIP'
    full_checks=check_zip(full,'hotel-full')
    result(test,True,f'Απόρριψη QA hotel v1, παράδοση hotel v2 και hotel-full v1. Νέα QA στα δύο ZIP με {small_checks} και {full_checks} ελέγχους.')
    pgctl('stop','-m','fast')
    assert Path('/opt/bcoders/current/runtime').resolve()==Path.cwd(), 'release changed'
except Exception as error:
    detail=str(error) if isinstance(error,(RuntimeError,AssertionError)) else type(error).__name__
    result(test,False,f'{stage} · {detail or "αστοχία ελέγχου"}')
    sys.exit(1)
finally:
    signal.alarm(0)
    print(json.dumps(report,ensure_ascii=False))
PY
ROOT
}
code=0
output=$(isolated) || code=$?
if [[ -z $output ]]; then
  python3 -I -c 'import json; print(json.dumps({t:{"pass":False,"observed":"Αδυναμία εκκίνησης απομονωμένου ελέγχου"} for t in ("T01","T02","T12","T16")},ensure_ascii=False))'
  exit 1
fi
printf '%s\n' "$output"
exit "$code"
