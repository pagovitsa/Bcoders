"""Reconstruct an independently reviewed synthetic release after interrupted export."""
import os
from pathlib import Path
import tempfile
import zipfile
from projects import digest,dump,validate

def export(db,project,version,expected,folder):
    state=db.read(project)
    if not state or state['version']!=version or state['status']!='delivered':
        raise ValueError('release')
    files=state['files']
    validate(files)
    check=state['checks'][-1]
    if (digest(dump(files))!=expected or state['hash']!=expected or check['artifact']!=expected
        or check['passed'] is not True or check['scope']!='isolated lab QA'):
        raise ValueError('evidence')
    folder=Path(folder)
    destination=folder/(expected+'.zip')
    with tempfile.NamedTemporaryFile(dir=folder,delete=False) as tmp:
        pending=Path(tmp.name)
    try:
        with zipfile.ZipFile(pending,'w') as archive:
            for name in sorted(files):
                info=zipfile.ZipInfo(name)
                archive.writestr(info,files[name],compress_type=zipfile.ZIP_DEFLATED)
        with pending.open('rb') as stream:
            os.fsync(stream.fileno())
        try:
            os.link(pending,destination)
        except FileExistsError:
            if destination.is_symlink() or destination.read_bytes()!=pending.read_bytes():
                raise ValueError('existing artifact')
        fd=os.open(folder,os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
        return destination
    finally:
        pending.unlink(missing_ok=True)
