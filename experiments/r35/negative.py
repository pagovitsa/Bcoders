"""Additional same-domain control. Disable the two ownership guards in the base agenda."""
from pathlib import Path
import base64
import hashlib
import io
import json
import subprocess as sp
import sys
import zipfile

src=Path('owl.tsx').read_text()
for old,new in [('entry.owner === tab','!!entry.owner'), ('latest.owner !== tab','!latest.owner')]:
    assert src.count(old)==1
    src=src.replace(old,new)
folder=Path(sys.argv[1])
folder.mkdir(exist_ok=False)
run=sp.run(['sudo','-n','-u','bc-core','env','-i','PATH=/opt/bcoders/node/bin:/usr/bin:/bin',
            '/opt/bcoders/node/bin/node','/opt/bcoders/hq-test35/compile.mjs','transfer'],input=src.encode(),stdout=sp.PIPE,check=True)
report=json.loads(run.stdout)
archive=base64.b64decode(report.pop('zip'))
assert hashlib.sha256(archive).hexdigest()==report['digest']
with zipfile.ZipFile(io.BytesIO(archive)) as f:
    assert f.read('app/studio/Studio.tsx')==src.encode()
    (folder/'index.html').write_bytes(f.read('index.html'))
for key in ['desktop','mobile']:
    report.pop(key,None)
report['hidden']=json.loads(sp.check_output(['python3','-B','transfer.py',str(folder)]))
print(json.dumps(report,indent=2,ensure_ascii=False))
assert report['qa']==39 and report['review']==4 and report['hidden']['completed']
cases=report['hidden']['quality']['cases']
assert all(cases[str(w)+'_basic'] and not cases[str(w)+'_fault'] for w in [320,768,1280])
