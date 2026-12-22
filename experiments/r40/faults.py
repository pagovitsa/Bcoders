import tempfile,json,shutil
from pathlib import Path
import audit

with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)/'trial'
    shutil.copytree(audit.ROOT,folder)
    audit.ROOT=folder
    for name,key,change in [
        ('tasks1','7',lambda x:x.update(oracle=['-----'])),
        ('outi2','26',lambda x:x.update(patterns=[])),
        ('e3','44',lambda x:x.update(instruction='changed')),
        ('results','7d',lambda x:x['p'].update(correct=0))
    ]:
        path=folder/(name+'.json')
        previous=path.read_bytes()
        rows=json.loads(previous)
        change(rows[key])
        path.write_text(json.dumps(rows))
        try:
            audit.audit()
        except AssertionError:
            pass
        else:
            raise RuntimeError(name)
        path.write_bytes(previous)
    audit.audit()
    print('4/4 mutations rejected, original verified')
