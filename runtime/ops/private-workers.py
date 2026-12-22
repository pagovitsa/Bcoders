"""Disposable socket adapter only for private-lab.sh. Each accepted job has a fresh namespace."""
import os
from pathlib import Path
import selectors
import socket
import subprocess

assert os.geteuid()==0 and Path('/run/p1-lab').is_file()
selector=selectors.DefaultSelector()
active={}
for role in ('product','resilience','build','author','qa','review','office-qa'):
    server=socket.socket(socket.AF_UNIX)
    path='/run/bc-'+role+'.sock'
    server.bind(path)
    os.chmod(path,0o600)
    import pwd
    os.chown(path,pwd.getpwnam('bc-core').pw_uid,-1)
    server.listen(4)
    selector.register(server,selectors.EVENT_READ,role)
    active[role]=[]
Path('/run/started').touch()
while True:
    for key,_ in selector.select(.02):
        role=key.data
        with key.fileobj.accept()[0] as stream:
            if len(active[role])>=3:
                continue
            uid=61000+list(active).index(role)*10
            uid=next(n for n in range(uid,uid+3) if all(i!=n for i,p in active[role]))
            exe='/opt/bcoders/office/qa/worker.py' if role=='office-qa' else '/opt/bcoders/current/runtime/worker.py'
            proc=subprocess.Popen(['unshare','--mount','--net','--pid','--fork','--mount-proc','--kill-child','bash','-ec',
                """ip link set lo up
                mount -t tmpfs tmpfs /study
                mount -t tmpfs tmpfs /run
                mount -t tmpfs tmpfs /var/lib
                mount -t tmpfs -o mode=1777,size=1G tmpfs /tmp
                cd /tmp
                exec setpriv --no-new-privs --reuid "$1" --regid "$1" --clear-groups timeout 165 python3 -B "$2" "$3" """,
                'worker',str(uid),exe,role],stdin=stream,stdout=stream)
            active[role].append((uid,proc))
    for role,children in active.items():
        active[role]=[(uid,p) for uid,p in children if p.poll() is None]
        path=Path('/run/'+role+'.active')
        value=str(len(active[role]))
        if not path.exists() or path.read_text()!=value:
            tmp=path.with_suffix('.next')
            tmp.write_text(value)
            tmp.replace(path)
