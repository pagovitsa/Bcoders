"""Build the runtime role cards from the two reviewed sources, never from chat."""
from pathlib import Path
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
def read(path):
    return (root / path).read_text(encoding="utf-8")

def catalog():
    rows = [line.strip('|').split('|') for line in read('docs/06-roles.md').splitlines()
            if line.startswith('| ') and not line.startswith('| Ρόλος ')]
    roles = json.loads(read('experiments/parallel/r09/roles.json'))
    if len(roles) != 51 or len(rows) != len(roles) or len({r['office'] for r in roles}) != 11:
        raise ValueError("unexpected registry size")
    for n, (row, role) in enumerate(zip(rows, roles), 1):
        name, _, method, candidate, proof = (x.strip() for x in row)
        if role['id'] != n or role['role'] != name or role['reviewer'] == n:
            raise ValueError(f"role mismatch {n}")
        for key in ('lead','reviewer','fallback'):
            if not (key == 'fallback' and role[key] is None) and role[key] not in range(1,52):
                raise ValueError(key)
        if roles[role['lead']-1]['office'] != role['office']:
            raise ValueError("office mismatch")
        role.update(method=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',method),
                    candidate=candidate.replace(chr(96),''), proof=proof)
    return json.dumps(roles,ensure_ascii=False,indent=2)+'\n'

if __name__ == '__main__':
    dst = Path(__file__).with_name('registry.json')
    if sys.argv[1:] == ['--check']:
        if dst.read_text(encoding='utf-8') != catalog():
            raise SystemExit('Stale office registry')
    elif len(sys.argv)==1:
        dst.write_text(catalog(),encoding='utf-8')
    else:
        raise SystemExit('usage: registry.py [--check]')
