"""Verify the synthetic GM pilot against its live lab snapshot. Never issue a grant."""
import json
import re
import subprocess
import sys
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
VIEWS = {'390x844', '768x1024', '1280x840'}
ROUTE = [('manager', 1), ('lead0', 26), ('synthesis', 1),
         ('author', 27), ('critique', 36), ('quality', 38)]
DIRECT = [('manager', 1), ('author', 27), ('critique', 36), ('quality', 38)]
COMMON = {'next', 'portable', 'keyboard', 'touch', 'reload', 'axe',
          'variant', 'mutation-rejected', 'recheck'}
CASES = {'repairs': ('qa', {'clear', 'empty', 'second-reload', 'second-reload-mutation-rejected',
                            'technician-swap-mutation-rejected'}, 'status'),
         'library': ('library-qa', {'queue', 'borrower'}, 'cancel')}


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def check_package(path, row):
    require(path.stat().st_size <= 8_000_000 and digest(path) == row['digest'], 'package digest')
    with ZipFile(path) as archive:
        names = archive.namelist()
        require(len(names) == len(set(names)) and 'index.html' in names, 'package layout')
        info = archive.getinfo('app/studio/Studio.tsx')
        require(0 < info.file_size <= 131072, 'source size')
        source = archive.read(info)
        require(sha256(source).hexdigest() == row['sourceHash'], 'source digest')


def verify(folder, project, rows, ledger, inputs):
    directory, required, maintenance = CASES[project]
    qa = folder / directory
    result = json.loads((qa / 'summary.json').read_bytes())
    require(result['schema'] == 1 and result['project'] == project and result['passed'] is True
            and result['browser'].strip(), 'independent QA')
    require(all(result[key] == value for key, value in inputs.items()), 'stale QA inputs')
    require(result['screenshots'] == {v+'.png': digest(qa / (v+'.png')) for v in VIEWS},
            'missing or stale screenshot')
    first, second = rows
    require(first['base'] is None and first['baseDigest'] is None and
            (second['base'], second['baseDigest']) == (first['id'], first['digest'])
            and result['rollback'] == first['digest'] and second['baseRecovered'] is True
            and second['wrongDigestRejected'] is True, 'revision and rollback')
    for key in ('id', 'digest', 'sourceHash', 'criteriaHash', 'briefHash'):
        require(first[key] != second[key], 'unchanged '+key)
    identities = set()
    for v, (row, proof) in enumerate(zip(rows, result['versions'], strict=True), 1):
        require(row['project'] == project and row['version'] == proof['version'] == v
                and row['intent'] == ('create' if v == 1 else 'revise')
                and row['origin'] == 'SIMULATED_AI', 'wrong project or scope')
        require(ledger.get(row['id']), 'missing receipt')
        for key, value in ledger[row['id']].items():
            require(row[key] == value, 'lab mismatch '+key)
        require(row['briefHash'] == sha256(row['command'].encode()).hexdigest(), 'command')
        plan = ledger[row['id']]['plan']
        require(plan['mode'] == 'A' and plan['coordination'] == 'gm', 'GM pilot')
        expected = DIRECT if plan['teams'] == [] else ROUTE
        require([(a['stage'], a['role']) for a in row['attempts']] == expected, 'separate duties')
        for a in row['attempts']:
            local = a['stage'] == 'quality'
            require(local == (a['thread'] is None), 'wrong session type')
            for identity in ([a['attempt']] if local else [a['attempt'], a['thread']]):
                require(identity and identity not in identities, 'reused attempt or session')
                identities.add(identity)
        require(row['checks'] and row['qa'] == 3*(4+len(row['checks'])) and row['review'] == 4
                and row['approvals'] == [{'service':'bc-office-qa', 'checks':row['qa']},
                                         {'service':'bc-review', 'checks':4}], 'service approvals')
        check_package(folder / f'{project}-v{v}.zip', row)
        require(row['digest'] == proof['digest'] and row['sourceHash'] == proof['sourceHash']
                and re.fullmatch('[a-f0-9]{64}', proof['variantSourceHash'])
                and row['sourceHash'] != proof['variantSourceHash']
                and set(proof['views']) == VIEWS and (COMMON | required) <= set(proof['checks'])
                and (v == 1 or maintenance in proof['checks']), 'QA coverage or binding')
    return [first['digest'], second['digest']]


def qa_inputs(project):
    qa = ROOT / 'experiments/plan8/qa'
    return dict(suiteHash=digest(qa / 'run.py'), workerHash=digest(ROOT / 'office/qa/worker.py'),
                caseHash=digest(qa / (project+'.py')), fixtureHash=digest(qa / (project+'.json')))


if __name__ == '__main__':
    _, directory, lab = sys.argv
    require(re.fullmatch(r'--lab=lab_[a-z0-9]{6,20}', lab) and Path('/run/p1-lab').is_file(),
            'isolated lab required')
    folder = Path(directory)
    pairs = {p: [json.loads((folder / f'{p}-v{v}.json').read_bytes()) for v in (1, 2)] for p in CASES}
    ids = [row['id'] for rows in pairs.values() for row in rows]
    ledger = json.loads(subprocess.check_output(
        ['node', Path(__file__).with_name('ledger8.mjs'), lab], input=json.dumps(ids).encode()))
    packages = {p: verify(folder, p, rows, ledger, qa_inputs(p)) for p, rows in pairs.items()}
    print('PASS 8 synthetic technical acceptance')
    print(json.dumps(dict(packages=packages, scope='synthetic', livePro=False, grants=[],
                          certifications=[], userValue='unmeasured', releaseAuthorized=False)))
