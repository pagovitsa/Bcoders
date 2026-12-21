"""Recount the recorded blind verdicts without importing the trial or its scorer."""
import json
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROLES = set(range(1, 52))
PILOT = {1, 4, 5, 11, 13, 50}


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError('duplicate JSON key')
    return obj


def read(name):
    return json.loads((HERE / f'{name}.json').read_text(encoding='utf-8'), object_pairs_hook=unique)


def keys(ids):
    return {f'{i}{case}' for i in ids for case in 'AB'}


def normalize(text):
    return ' '.join(text.casefold().split())


def submissions(briefs):
    registry = read('../../office/registry')
    names = {r['id']: r['role'] for r in registry}
    assert len(registry) == 51 and names.keys() == ROLES
    hashes = read('manifest')
    assert hashes.keys() == {str(i) for i in ROLES}
    hidden = {normalize(c) for t in briefs.values() for c in t['checks']}
    others = sorted(ROLES - PILOT)
    groups = [sorted(PILOT)] + [others[n:n+15] for n in (0, 15, 30)]
    pairs = {}
    for g, ids in enumerate(groups):
        plain, skilled = read(f'p{g}'), read(f's{g}')
        a, b = read(f'a{g}'), read(f'b{g}')
        assert a.keys() == b.keys() == keys(ids), g
        assert len(plain) == len(skilled) == len(ids), g
        for i, p, s in zip(ids, plain, skilled):
            tasks = {k: briefs[k]['task'] for k in keys([i])}
            assert p == dict(role=names[i], tasks=tasks), i
            assert s == dict(p, skill=s['skill']) and s['skill'].strip(), i
            assert sha256(s['skill'].encode()).hexdigest() == hashes[str(i)], i
            # Detect verbatim leaks in the packets. This cannot prove access isolation.
            for value in (names[i], *tasks.values(), s['skill']):
                text = normalize(value)
                assert not any(c in text for c in hidden), i
        for k in a:
            pairs[k] = [a[k], b[k]]
            assert all(isinstance(v, str) and 1 <= len(v.split()) <= 45 for v in pairs[k]), k
    return pairs


def scores():
    briefs = {}
    for n in (1, 2, 3):
        rows = read(f'c{n}')
        batch = {str(t['id']) + t['case']: t for t in rows}
        assert len(rows) == 34 and batch.keys() == keys(range(17*n - 16, 17*n + 1)), n
        for k, t in batch.items():
            checks = t['checks']
            assert isinstance(checks, list) and len(checks) == len(set(map(normalize, checks))) == 3, k
            assert all(c.strip() for c in checks) and t['task'].strip(), k
        briefs.update(batch)
    assert len({normalize(t['task']) for t in briefs.values()}) == 102
    pairs = submissions(briefs)
    order = read('order')
    assert order.keys() == pairs.keys()
    marks = {}
    for n in (1, 2, 3):
        blind, verdict = read(f'blind{n}'), read(f'v{n}')
        assert blind.keys() == verdict.keys() == keys(range(17*n - 16, 17*n + 1)), n
        for k, row in verdict.items():
            assert type(order[k]) is int and order[k] in (0, 1), k
            left, right = pairs[k] if order[k] == 0 else pairs[k][::-1]
            assert blind[k] == dict(task=briefs[k]['task'], checks=briefs[k]['checks'], L=left, R=right), k
            assert isinstance(row, list) and len(row) == 2, k
            for s in row:
                assert isinstance(s, str) and len(s) == 4 and set(s) <= {'0', '1'}, k
                assert s[3] == '0' or s == '1111', (k, 'innovation without all checks', s)
            marks[k] = row if order[k] == 0 else row[::-1]
    return marks


def improved(a, b):
    # A strict superset preserves every previous check and adds at least one.
    before, after = [{j for j in range(3) if s[j] == '1'} for s in (a, b)]
    return before < after and int(b[3]) >= int(a[3])


def audit():
    assert improved('1000', '1100') and not improved('1000', '0110')
    assert not improved('1110', '1111') and not improved('1111', '1110')
    marks = scores()
    computed = {}
    for i in ROLES:
        cases = [marks[f'{i}{case}'] for case in 'AB']
        passed = all(improved(*pair) for pair in cases)
        computed[str(i)] = dict(cases=cases, decision='replicate' if passed else 'hold')
    assert computed == read('results'), 'results differ from the blind verdicts'
    summary = {}
    for name, ids in [('pilot', PILOT), ('other', ROLES - PILOT), ('total', ROLES)]:
        candidates = sorted(i for i in ids if computed[str(i)]['decision'] == 'replicate')
        counts = dict(hold=len(ids) - len(candidates), replicate=candidates)
        for j, arm in enumerate(('plain', 'skilled')):
            rows = [marks[k][j] for k in keys(ids)]
            counts[arm] = dict(checks=sum(int(s[:3], 2).bit_count() for s in rows),
                               innovation=sum(int(s[3]) for s in rows))
        summary[name] = counts
    return summary


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run without -O to enable audit checks')
    print(json.dumps(audit(), indent=2))
