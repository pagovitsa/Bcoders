"""Run in the offline test image on verified D048 packages only. See README."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
SOURCE = ('lib/domain.ts', 'app/page.tsx', 'app/layout.tsx', 'app/style.css')
BUILT = ('index.html', 'serve.mjs', 'domain.mjs')

def require(ok, message):
    if not ok:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def extract(folder, arm, n, records, dest):
    key = f'repair-{arm}-v{n}'
    blob = folder / (key + '.zip')
    require(sha(blob.read_bytes()) == records[key]['digest'], 'unverified ' + key)
    out = dest / f'v{n}'
    out.mkdir()
    with zipfile.ZipFile(blob) as z:
        require(sorted(z.namelist()) == sorted((*BUILT,*SOURCE,'README.txt')), 'package contents')
        require(z.read('serve.mjs') == (HERE / 'serve.mjs').read_bytes(), 'adapter drift')
        for name in (*SOURCE, *BUILT):
            z.extract(name, out)
    return out

def main(folder):
    records = json.loads((HERE / 'ledger.json').read_text())['records']
    expected = {f'repair-{arm}-v{v}' for arm in ['team','direct'] for v in range(1,4)}
    require(len(records)==6 and {r['name'] for r in records if r['accepted']}==expected, 'incomplete sample')
    by_name = {r['name']:r for r in records}
    locked = json.loads((HERE / 'manifest.json').read_text())
    for name in ('serve.mjs','build.mjs','lab.py','hidden48.py','qa48.py','contract.txt','protocol.md','plan.mjs'):
        require(sha((HERE/name).read_bytes()) == locked[name], 'test drift '+name)
    for arm in ('team','direct'):
        for v in (1,2,3):
            with tempfile.TemporaryDirectory() as work:
                tmp = Path(work)
                for n in range(1,v+1):
                    current = extract(folder,arm,n,by_name,tmp)
                original = {name:(current/name).read_bytes() for name in ('domain.mjs','index.html')}
                shutil.copy(HERE/'build.mjs', tmp)
                subprocess.run([sys.executable,'-B',str(HERE/'qa48.py'),str(v)],cwd=work,check=True,timeout=140)
                report=json.loads((tmp/'result'/'qa.json').read_bytes())
                require(report['ok'] and report['restoreV1'] and report['mutationRejected'] and report['recheck'], f'{arm} V{v} checks')
                for name,content in original.items():
                    require(content==(tmp/'result'/name).read_bytes(), f'{arm} V{v} {name} build drift')
                print(arm,v,len(report['cases']),'OK',flush=True)
                if v==3:
                    subprocess.run([sys.executable,'-B',str(HERE/'stress.py')],cwd=work,check=True,timeout=70)

if __name__=='__main__':
    if not __debug__ or len(sys.argv)!=2:
        raise SystemExit('Run python3 -B replay.py PACKAGE_DIRECTORY in the offline test image.')
    main(Path(sys.argv[1]))
