"""Regression: the build must not overwrite its own reference."""
import sys
import json
import subprocess
from pathlib import Path
from unittest.mock import patch
from tempfile import TemporaryDirectory
import replay
import fix48

def synthetic_build(args,**kwargs):
    root=Path(kwargs['cwd'])
    if args[-1].endswith('stress.py'):
        raise AssertionError('drift went undetected before stress')
    result=root/'result'
    result.mkdir()
    current=root/('v'+args[-1])
    for name in ('domain.mjs','index.html'):
        # Match the real adapter's write to the source directory, then to result.
        content=(current/name).read_bytes()+(b' ' if name==changed else b'')
        (current/name).write_bytes(content)
        (result/name).write_bytes(content)
    (result/'qa.json').write_text(json.dumps(dict(ok=True,restoreV1=True,mutationRejected=True,recheck=True,cases=[])))

if __name__=='__main__':
    folder=Path(sys.argv[1])
    for changed,operation,reason in [('domain.mjs','replay','build drift'),('index.html','replay','build drift'),('index.html','fix','ui drift')]:
        with TemporaryDirectory() as tmp,patch.object(subprocess,'run',synthetic_build):
            try:
                if operation=='replay':replay.main(folder)
                else:fix48.run(folder,Path(tmp)/'fixed')
            except ValueError as exc:
                if not str(exc).endswith(reason):raise
                print('rejected',operation,changed)
            else:raise AssertionError('drift went undetected')
