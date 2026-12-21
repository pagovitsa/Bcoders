"""Offline recommendations only. Inputs require external provenance verification."""
import json
from pathlib import Path


def decide(version, rows, baseline=None):
    if not isinstance(rows, list) or not isinstance(version, str) or not version.strip():
        return 'hold'
    projects, authors, reviewers = set(), set(), set()
    for r in rows:
        if not isinstance(r, dict) or any(
            not isinstance(r.get(k), str) or not r[k].strip() or r[k].strip() != r[k]
            for k in ('project', 'version', 'worker', 'reviewer')
        ):
            return 'hold'
        if r['version'] != version or r['project'].casefold() in projects:
            return 'hold'
        if r.get('unseen') is not True or any(type(r.get(k)) is not bool for k in ('gain','regression')):
            return 'hold'
        projects.add(r['project'].casefold())
        authors.add(r['worker'].casefold())
        reviewers.add(r['reviewer'].casefold())
    if authors & reviewers:
        return 'hold'
    if any(r['regression'] for r in rows):
        return 'rollback' if baseline == 'stable-v1' and version != baseline else 'hold'
    return 'eligible' if len(projects) >= 2 and all(r['gain'] for r in rows) else 'hold'


if __name__ == '__main__':
    data = json.loads(Path(__file__).with_name('results.json').read_text())
    # One synthetic pair per role, no independent unseen projects.
    assert all(r['base'] == r['with'] for r in data['roles'])
    print(json.dumps({r['id']: decide('R38.5', []) for r in data['roles']}, indent=2))
