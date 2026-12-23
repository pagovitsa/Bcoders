"""Build the offline runner from the trusted local Node 24 installation, without a registry."""
from pathlib import Path
import re, subprocess, tarfile

node = Path('/opt/bcoders/node/bin/node')
docker = ['/usr/bin/docker', '--host=unix:///var/run/docker.sock']
if __name__ == '__main__':
    version = subprocess.check_output([node, '-v'], text=True).strip()
    if not version.startswith('v24.'):
        raise SystemExit('Expected Node 24')
    libraries = subprocess.check_output(['/usr/bin/ldd', node], text=True)
    if 'not found' in libraries:
        raise SystemExit('Unresolved dependency')
    files = {Path(p) for p in re.findall(r'(/lib(?:64)?/[^\s]+)', libraries)}
    if not any(f.name.startswith('ld-linux') for f in files):
        raise SystemExit('Missing loader')
    # Only the interpreter and its shared libraries are copied. The image has no shell or app files.
    with subprocess.Popen(docker + ['import', '-'], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
        with tarfile.open(fileobj=proc.stdin, mode='w|', dereference=True) as tar:
            for src in [node, *sorted(files)]:
                info = tar.gettarinfo(str(src), arcname='node' if src == node else str(src).lstrip('/'))
                info.uid = info.gid = info.mtime = 0
                info.uname = info.gname = ''
                info.mode = 0o555
                if not info.isfile():
                    raise SystemExit('Expected regular file')
                with src.open('rb') as stream:
                    tar.addfile(info, stream)
        proc.stdin.close()
        image = proc.stdout.read().decode().strip()
        if proc.wait() or not re.fullmatch('sha256:[a-f0-9]{64}', image):
            raise SystemExit('Image creation failed')
    print(image)
