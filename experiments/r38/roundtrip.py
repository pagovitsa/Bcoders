"""Synthetic dry run with fresh reader processes and tamper controls."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from loader import pair, consume

task = 'Έλεγχος αντιστοίχισης έκδοσης σε συνθετικό δείγμα.'
if len(sys.argv) > 1:
    root = Path(sys.argv[1])
    role = int(root.name)
    for enabled in (False, True):
        packet = consume(root, role, task, enabled)
        assert bool(packet['skill']) == enabled
    sys.exit(0)

def reject(fn):
    try:
        fn()
    except (ValueError, FileExistsError, FileNotFoundError):
        return
    raise AssertionError('unverified trial accepted')

report = []
with tempfile.TemporaryDirectory() as tmp:
    for role in range(1,52):
        root = Path(tmp) / str(role)
        if role not in (1,4,5,11,13,50):
            reject(lambda: pair(role, task, root))
            assert not root.exists()
            continue
        pair(role, task, root)
        reject(lambda: pair(role, task, root))
        subprocess.run([sys.executable,'-B',__file__,str(root)],check=True,timeout=10)
        manifest = root / 'receipts.json'
        records = json.loads(manifest.read_bytes())
        report.extend(records)
        reject(lambda: consume(root,role,task+'!',True))
        control = root / '0.json'
        original = control.read_bytes()
        control.write_bytes((root/'1.json').read_bytes())
        reject(lambda: consume(root,role,task,False))
        reject(lambda: consume(root,role,task,True))
        control.write_bytes(original)
        manifest.write_text(json.dumps(records[::-1]))
        reject(lambda: consume(root,role,task,True))
        manifest.unlink()
        reject(lambda: consume(root,role,task,False))
assert len(report)==12
print(json.dumps(report,indent=2))
