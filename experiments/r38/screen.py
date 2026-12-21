"""Classify every R38.2 proposal. This script issues no authorization."""
from gate import load_draft
from pathlib import Path
import json

root = Path(__file__).parent
records = json.loads((root / 'mapping.json').read_text())
results = []
for r in records:
    allowed = []
    for name in r['candidates']:
        try:
            load_draft(r['id'], name)
        except ValueError:
            continue
        allowed.append(name)
    if allowed == r['candidates'] and allowed and not r['mismatch']:
        status = 'text-trial-only'
    elif r['mismatch']:
        status = 'declaration-conflict'
    elif all(r['matches'].values()):
        status = 'outside-reviewed-set'
    else:
        status = 'missing-file'
    results.append(dict(id=r['id'], status=status))
print(json.dumps(results, indent=1))
