"""Exercise package selection in an isolated copy with no runtime registration."""
from pathlib import Path
import tempfile,hashlib,os,json,shutil

root=Path(__file__).parent
manifest=json.loads((root/'manifest.json').read_text())
assert len(manifest)==51
with tempfile.TemporaryDirectory() as work:
    folder=Path(work)
    selected=folder/'selected'
    def switch(name):
        tmp=folder/'next'
        tmp.symlink_to(name,target_is_directory=True)
        os.replace(tmp,selected)
    def valid(i):
        path=selected/('bc-role-'+i)/'SKILL.md'
        return path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==manifest[i][0]
    (folder/'baseline').mkdir()
    switch('baseline')
    shutil.copytree(root/'packages',folder/'pilot')
    switch('pilot')
    assert all(valid(i) for i in manifest)
    for i in manifest:
        file=selected/('bc-role-'+i)/'SKILL.md'
        saved=file.read_bytes()
        file.write_bytes(saved+b' changed')
        assert not valid(i)
        switch('baseline')
        assert not any(valid(k) for k in manifest)
        switch('pilot')
        file.write_bytes(saved)
        assert valid(i)
    switch('baseline')
    assert not any(valid(i) for i in manifest)
print('51 altered packages rejected and rolled back in isolation')
