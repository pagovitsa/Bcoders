"""Inventory files, without importing skills or executing their instructions."""
import hashlib
import json
from pathlib import Path

rows = []
for root, kind in [('skills','repository'),('/opt/bcoders','package'),
                   ('/var/lib/bc-pro/codex/skills','codex'),('/home/ubuntu/.codex/skills','operator')]:
    for path in sorted(Path(root).rglob('SKILL.md')):
        if path.is_file() and not path.is_symlink():
            rows.append(dict(path=str(path), name=path.parent.name, origin=kind,
                             sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
print(json.dumps(rows,indent=2))
