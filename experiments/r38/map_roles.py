"""Only persist allowlisted public profile fields. Never enable a skill by name."""
import json
import sys
from pathlib import Path

def mapping(registry, inventory, live):
    profiles = {r['id']: r for r in live}
    if len(profiles) != len(live) or set(profiles) != set(range(1,52)):
        raise ValueError('incomplete or duplicate live registry')
    output = []
    for r in registry:
        current = profiles[r['id']]
        if any(current[k] != r[v] for k,v in [('name','role'), ('candidate','candidate'),
                                             ('reviewer','reviewer'), ('office','office')]):
            raise ValueError(f"catalog drift at {r['id']}")
        names = [s.strip() for s in r['candidate'].lstrip('★+ ').split(',')]
        declared = current['skills']
        matches = {n: sorted(f['sha256'] for f in inventory if f['name']==n) for n in names}
        origin = {'★':'draft','+':'proposed'}.get(r['candidate'][0],'historical')
        output.append(dict(id=r['id'], role=r['role'], office=r['office'], scope=current['scope'],
                           candidates=names, declared=declared, matches=matches,
                           reviewer=r['reviewer'], origin=origin, certified=current['certified'],
                           mismatch=bool(declared) and set(names)!=set(declared)))
    if [row['id'] for row in output] != list(range(1,52)):
        raise ValueError('invalid static registry')
    return output

if __name__ == '__main__':
    registry = json.loads(Path('office/registry.json').read_text())
    inventory = json.loads(Path('experiments/r38/inventory.json').read_text())
    live = json.load(sys.stdin)['office']['catalog']
    print(json.dumps(mapping(registry,inventory,live),ensure_ascii=False,indent=2))
