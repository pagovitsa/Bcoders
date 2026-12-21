"""One disposable job on a systemd socket. The job cannot choose its role or executable."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import socket
import sqlite3
import time
import re
import resource
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
TOOLS = Path('/opt/bcoders')
WEB = Path('app')
ENV = {key: os.environ[key] for key in ('PATH','HOME','NEXT_TELEMETRY_DISABLED','PYTHONPATH',
                                         'TOOL_NODE_MODULES','PLAYWRIGHT_BROWSERS_PATH')}


def run(argv, folder=WEB, timeout=60):
    return subprocess.run(argv, cwd=folder, env=ENV, stdin=subprocess.DEVNULL,
                          capture_output=True, timeout=timeout, check=True).stdout


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source(data):
    if data['fixture'] not in ('hotel', 'hotel-full'):
        raise ValueError('unsupported')
    folder = 'hotel' if data['fixture'] == 'hotel' else 'booking'
    code = (ROOT / folder / 'Studio.tsx').read_text()
    if data['defect']:
        code = code.replace('rate: 90,', 'rate: 91,', 1)
    return dict(source=code, origin='SIMULATED_AI')


def build(data):
    code = data['source']
    assert 20 < len(code.encode()) <= 131072 and '\0' not in code
    shutil.copytree(ROOT / 'template', WEB)
    studio = WEB / 'app/studio'
    studio.mkdir()
    (studio / 'Studio.tsx').write_text(code)
    (studio / 'style.css').write_text('*{box-sizing:border-box}body{margin:0}')
    layout = WEB / 'app/layout.tsx'
    layout.write_text(layout.read_text().replace('PROJECT_TITLE', 'Bcoders · Ιδιωτική δοκιμή'))
    (WEB / 'node_modules').symlink_to(TOOLS / 'base/node_modules')
    run(['node', 'node_modules/typescript/bin/tsc','--noEmit','--noUncheckedIndexedAccess',
         '--exactOptionalPropertyTypes'])
    run(['node', 'node_modules/next/dist/bin/next','build','--webpack'], timeout=85)
    if data['fixture'] == 'hotel-full':
        shutil.copyfile(ROOT / 'booking/server.mjs', WEB / 'server.mjs')
    else:
        scripts = Path('scripts')
        scripts.mkdir()
        (scripts / 'node_modules').symlink_to(TOOLS / 'tools/node_modules')
        shutil.copyfile(ROOT / 'portable.mjs', scripts / 'portable.mjs')
        run(['node','../scripts/portable.mjs','Bcoders · Ιδιωτική δοκιμή'])
    (WEB/'START.txt').write_text('Εσωτερική συνθετική εφαρμογή. Μόνο τοπική χρήση.\n' +
        ('Node 24. Εκτέλεσε node server.mjs και άνοιξε http://127.0.0.1:39127/.\n'
         if data['fixture']=='hotel-full' else 'Άνοιξε το index.html εκτός σύνδεσης.\n') +
        'Next.js 16.5.3, React 19.3.1. Πηγές στο app και στατική εξαγωγή στο out.\n')
    buf = io.BytesIO()
    with ZipFile(buf,'w',compression=ZIP_DEFLATED) as z:
        files = [WEB / x for x in ('START.txt','package.json','package-lock.json','next.config.mjs','tsconfig.json')]
        files.append(WEB / ('server.mjs' if data['fixture']=='hotel-full' else 'index.html'))
        for folder in ('out','app'):
            files.extend(sorted((WEB/folder).rglob('*')))
        for path in files:
            assert not path.is_symlink() and WEB.resolve() in path.resolve().parents
            if path.is_file():
                z.write(path, str(path.relative_to(WEB)))
    raw = buf.getvalue()
    assert len(raw) < 8_000_000
    return dict(artifact=base64.b64encode(raw).decode(), hash=digest(raw))


def inspect(data, qa):
    raw = base64.b64decode(data['artifact'], validate=True)
    assert digest(raw) == data['hash']
    with ZipFile(io.BytesIO(raw)) as z:
        assert len(z.infolist()) < 2048 and sum(p.file_size for p in z.infolist()) < 40_000_000
        for path in z.namelist():
            assert not Path(path).is_absolute() and '..' not in Path(path).parts and '\\' not in path
        assert z.testzip() is None and 'out/index.html' in z.namelist()
        code = z.read('app/studio/Studio.tsx')
        assert digest(code) == data['sourceHash']
        if not qa:
            assert z.read('package-lock.json') == (ROOT/'template/package-lock.json').read_bytes()
            # This is an independent integrity check, not a second human vote.
            return dict(passed=True, checks=4, hash=digest(raw))
        z.extractall(WEB)
    if data['fixture'] == 'hotel-full':
        args = [str(ROOT/'qa/booking.py'),str(WEB.resolve())]
    elif data['fixture']=='hotel':
        args = [str(ROOT/'qa/hotel.py'),str((WEB/'out').resolve()),'--portable',str((WEB/'index.html').resolve())]
    else:
        raise ValueError('no acceptance contract')
    proc = subprocess.run(['/usr/bin/python3','-B',*args], env=ENV, stdin=subprocess.DEVNULL,
                          capture_output=True, timeout=100)
    report = json.loads(proc.stdout)
    assert type(report['checks']) is int
    ok = proc.returncode == 0 and report['pass'] is True and report['checks'] > 0
    if data['fixture'] == 'hotel':
        ok = ok and report['checks'] >= 42 and all(
            isinstance(report['details'][k].get('axe'),dict) for k in ('next','portable'))
    return dict(passed=ok, checks=report['checks'], hash=digest(raw), details=report['details'])


def local_probe(data):
    if 'marker' not in data:
        return {}
    marker, port = data['marker'], data['port']
    if not re.fullmatch('[a-f0-9]{32}', marker) or type(port) is not int or not 1024 <= port <= 65535:
        raise ValueError()
    start = time.monotonic_ns()
    paths = [Path('/tmp/' + area + '-42') for area in ('job', 'cache', 'log')]
    for path in paths:
        with path.open('x') as out:
            out.write(marker)
    with sqlite3.connect('/tmp/db-42.sqlite') as db:
        db.execute('CREATE TABLE local(id integer primary key, marker text)')
        db.execute('INSERT INTO local VALUES(42,?)', (marker,))
        db.commit()
        with socket.socket() as target:
            target.settimeout(.5)
            blocked = target.connect_ex(('127.0.0.1', port)) != 0
        time.sleep(.2)
        isolated = (all(p.read_text() == marker for p in paths)
                    and db.execute('SELECT marker FROM local WHERE id=42').fetchone() == (marker,))
    return dict(digest=digest(marker.encode()), isolated=isolated, egressBlocked=blocked,
                startedMs=start/1e6, endMs=time.monotonic_ns()/1e6, cpuMs=time.process_time()*1000,
                rssKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)


def propose(role, data):
    # Independent deterministic proposals. Same input, process limits and cost units.
    brief = data['brief']
    if digest(brief.encode()) != data['id'] or len(brief) > 16000:
        raise ValueError()
    item = json.loads(brief)
    if item['fixture'] not in ('hotel', 'hotel-full'):
        raise ValueError()
    common = ['localisation', 'selection', 'price']
    if role == 'product':
        return dict(id=data['id'], uid=os.geteuid(), candidate='A', coverage=common,
                    specialists=[27, 38, 49], alternative='Σύγκριση σε μία οθόνη με άμεσο σύνολο',
                    gap='Χωρίς επαναφορά κράτησης')
    return dict(id=data['id'], uid=os.geteuid(), candidate='Z',
                coverage=common + ['persistence', 'cancellation', 'competition'],
                specialists=[27, 29, 31, 38, 49],
                alternative='Κράτηση, ανάκτηση και επαναφορά διαθεσιμότητας',
                gap='Υψηλότερη πολυπλοκότητα σε απλή επιλογή')


def dispatch(role, data):
    if data.get('probe') is True:
        return dict(role=role, uid=os.geteuid(), interfaces=[name for _, name in socket.if_nameindex()],
                    home=os.access('/home/ubuntu',os.R_OK), control=Path('/run/bc-db').exists(),
                    privileged=any(k.endswith(('_KEY','TOKEN')) for k in os.environ), **local_probe(data))
    with tempfile.TemporaryDirectory() as work:
        os.chdir(work)
        if role in ('product', 'resilience'):
            return propose(role, data)
        if role == 'author':
            return source(data)
        if role == 'build':
            return build(data)
        if role in ('review','qa'):
            return inspect(data,role == 'qa')
        raise ValueError()


if __name__ == '__main__':
    try:
        job = json.loads(sys.stdin.buffer.readline(12_000_000))
        result = dispatch(sys.argv[1],job)
        print(json.dumps(dict(ok=True, **result)))
    except Exception as exc:
        # Never pass compiler output, submitted content or private paths to the journal.
        print(json.dumps(dict(ok=False, error=type(exc).__name__)))
