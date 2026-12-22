"""Additional D049 acceptance for the repairs contract in the isolated lab only."""
from contextlib import closing
from io import BytesIO
import json
from pathlib import Path
import sys
import tempfile
import zipfile

from lab import Lab
from replay import HERE, BUILT, SOURCE, require, sha


def snapshot(lab, version):
    """Use a fresh SQL connection, then compare the API on the other server."""
    fields = ['id', 'device', 'state', 'qty', 'rev'][:version + 2]
    jobs = lab.sql('SELECT ' + ','.join(fields) + ' FROM jobs ORDER BY id')
    stock = lab.sql('SELECT id,available FROM stock ORDER BY id')
    keys = lab.sql('SELECT * FROM finish_keys ORDER BY key') if version >= 2 else []
    public = dict(available=stock[0][1], jobs=[dict(zip(fields, row)) for row in jobs])
    require(lab.get(1) == public, 'API/database disagreement')
    return stock, jobs, keys


def exercise(lab, v, table, mode):
    lab.reset(v)
    endpoint, body, success = '/api/jobs', {'device': 'Tablet'}, 201
    if table == 'finish_keys':
        require(lab.post(endpoint, body) == (201, {'id': 1}), 'setup')
        endpoint, body, success = '/api/finish', {'id': 1, 'key': 'probe'}, 200
        if v == 3:
            body['rev'] = 0
    before = snapshot(lab, v)
    if mode:
        timing = 'BEFORE' if mode == 'IGNORE' else 'AFTER'
        fault = 'RAISE(IGNORE)' if mode == 'IGNORE' else f"RAISE({mode},'forced')"
        lab.sql(f'CREATE TRIGGER blocked {timing} INSERT ON {table} BEGIN SELECT {fault}; END')
    code, response = lab.post(endpoint, body)
    observed = snapshot(lab, v)
    lab.up(v)
    persisted = snapshot(lab, v)
    ok = observed == persisted
    if mode:
        ok &= code == 500 and bool(response.get('error')) and persisted == before
        lab.sql('DROP TRIGGER blocked')
        code2, response = lab.post(endpoint, body, 1)
    else:
        code2 = code
    final = snapshot(lab, v)
    lab.up(v)
    ok &= final == snapshot(lab, v) and code2 == success and response == {'id': 1}
    done = table == 'finish_keys'
    job = (1, 'Tablet', 'done' if done else 'open', 1, int(done))[:v+2]
    keys = [('probe', 1, 'finish')[:v]] if done else []
    ok &= final == ([(1, 5-int(done))], [job], keys)
    if done:
        ok &= lab.post(endpoint, body) == (success, {'id': 1}) and snapshot(lab, v) == final
    return dict(case=table + '-' + (mode or 'success'), status=code,
                persisted=len(persisted[1]), final=len(final[1]), passed=ok)


def verify_candidate(root, v):
    require(__debug__ and v in (1, 2, 3), 'version or assertions')
    cases = [('jobs', mode) for mode in (None, 'ABORT', 'FAIL', 'IGNORE')]
    if v >= 2:
        cases += [('finish_keys', mode) for mode in ('FAIL', 'IGNORE')]
    with closing(Lab(root)) as lab:
        return [exercise(lab, v, table, mode) for table, mode in cases]


def unpack(archive, digest, dest):
    data = archive.read_bytes()
    require(sha(data) == digest, 'unverified ' + archive.name)
    with zipfile.ZipFile(BytesIO(data)) as package:
        require(sorted(package.namelist()) == sorted((*BUILT, *SOURCE, 'README.txt')), 'package contents')
        require(package.read('serve.mjs') == (HERE / 'serve.mjs').read_bytes(), 'adapter drift')
        for name in (*BUILT, *SOURCE):
            package.extract(name, dest)


def inspect_package(archive, digest, v):
    with tempfile.TemporaryDirectory() as work:
        unpack(archive, digest, Path(work) / f'v{v}')
        cases = verify_candidate(work, v)
    return dict(name=archive.stem, digest=digest, cases=cases, accepted=all(c['passed'] for c in cases))


def regression(folder):
    records = json.loads((HERE / 'ledger.json').read_bytes())['records']
    fixes = json.loads((HERE / 'fixed.json').read_bytes())['results']
    locked = {r['name']: r['digest'] for r in records if r['accepted']}
    locked.update({r['name']: r['sha256'] for r in fixes})
    require(len(records) == 6 and len(fixes) == 3 and len(locked) == 9, 'incomplete sample')
    rows = []
    for group in ('repair-team', 'repair-direct', 'fixed'):
        for v in (1, 2, 3):
            name = f'{group}-v{v}'
            row = inspect_package(folder / (name + '.zip'), locked[name], v)
            failures = [(c['case'], c['status'], c['persisted'], c['final'])
                        for c in row['cases'] if not c['passed']]
            expected = [('jobs-FAIL', 500, 1, 2), ('jobs-IGNORE', 201, 0, 1)] if group == 'repair-team' else []
            require(failures == expected and row['accepted'] == (not expected), f'{name} {failures}')
            rows.append(row)
    return rows


if __name__ == '__main__':
    folder, = sys.argv[1:]
    print(json.dumps(regression(Path(folder)), indent=2))
