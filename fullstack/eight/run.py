"""Run one synthetic garden project from a trusted source-only CI archive."""
import base64
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import zipfile

HERE = Path(__file__).resolve().parent
STACK = HERE.parent
sys.path.insert(0, str(STACK))
from projects import digest, dump, snapshot


def save(output, log, revision):
    lines = log.splitlines()
    packages = [base64.b64decode(line.split()[1], validate=True) for line in lines if line.startswith('GARDEN_ZIP ')]
    claims = [line.split()[-1] for line in lines if line.startswith('GM CLAIM eight ')]
    bindings = [json.loads(line.split(' ', 1)[1]) for line in lines if line.startswith('GARDEN_BINDING ')]
    published = [line.split()[-1] for line in lines if line.startswith('PASS GM synthetic QA eight ')]
    sources = [line.split()[-1] for line in lines if line.startswith('LAB RELEASE ')]
    if not (len(packages) == len(set(claims)) == len(claims) == len(published) == len(sources) == 2
            and lines[-1] == 'PASS' and 'PASS garden rejected lost update' in lines):
        raise ValueError('Incomplete exercise')
    versions = []
    files = snapshot(STACK / 'template')
    plan = json.loads((HERE / 'plan.json').read_text())
    if len(plan['releases']) != 2 or len({release['authorSession'] for release in plan['releases']}) != 2:
        raise ValueError('Missing author handoff')
    if len({(b['orgVersion'], b['profileVersion'], b['profileHash']) for b in bindings}) != 1:
        raise ValueError('Missing or changed profile')
    for i, phase in enumerate(('first', 'second')):
        release = plan['releases'][i]
        matches = [item for item in bindings if item['projectId'] == claims[i]]
        [[folder, author, reviewer]] = release['steps']
        expected = dict(author=author, reviewer=reviewer, qa=38, authorSession=release['authorSession'],
                        criteria=digest(json.dumps(release, ensure_ascii=False, separators=(',', ':'))))
        if (len(matches) < 2 or len({author, reviewer, 38}) != 3 or
                any(item != matches[0] or not expected.items() <= item.items() for item in matches)):
            raise ValueError('Unbound profile or criteria')
        files.update(snapshot(STACK / folder))
        archive = packages[i]
        if (hashlib.sha256(archive).hexdigest() != published[i] or digest(dump(files)) != sources[i]
                or f'GARDEN {phase} PASS' not in lines or f'PASS garden SQL {phase}' not in lines):
            raise ValueError('Evidence mismatch')
        with zipfile.ZipFile(io.BytesIO(archive)) as package:
            if sorted(package.namelist()) != sorted(files) or any(
                    package.read(key) != value.encode() for key, value in files.items()):
                raise ValueError('Archive mismatch')
        versions.append(dict(binding=matches[0], release=release, source=sources[i], archive=published[i],
                             base=sources[0] if i else None, files=len(files)))
    for phase, archive in zip(('first', 'second'), packages):
        (output / (phase + '.zip')).write_bytes(archive)
    proof = dict(kind='synthetic stored responses', project=claims[0], revision=revision, versions=versions)
    (output / 'proof.json').write_text(json.dumps(proof, ensure_ascii=False, indent=2) + '\n')


def run():
    cache = Path(sys.argv[1]).resolve(strict=True)
    output = Path(sys.argv[2]).resolve()
    if output.is_relative_to(STACK.parent) or not __debug__:
        raise ValueError('Use a new private directory outside the source archive, with assertions enabled')
    output.mkdir(mode=0o700)
    revision = (STACK.parent / 'runtime/revision').read_text().strip()
    result = subprocess.run(['bash', 'lab.sh', str(cache), 'eight'], cwd=STACK,
                            text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    log = '\n'.join(line for line in result.stdout.splitlines() if not line.startswith('GARDEN_ZIP '))
    (output / 'lab.log').write_text(log + '\n')
    print(log)
    result.check_returncode()
    save(output, result.stdout, revision)
    print('PASS garden verified packages')


if __name__ == '__main__':
    run()
