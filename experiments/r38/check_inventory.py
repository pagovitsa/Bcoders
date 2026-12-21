import hashlib
import json
import os
import subprocess
from pathlib import Path

roots = ["/opt/bcoders", "skills", "/var/lib/bc-pro/codex/skills"]
home_skills = "/home/ubuntu/.codex/skills"
if os.path.exists(home_skills):
    roots.append(home_skills)

found = subprocess.check_output(
    ["find", *roots, "-type", "f", "-name", "SKILL.md", "-print0"]
)
actual = {}
for name in found.split(b"\0"):
    if name:
        path = os.fsdecode(name)
        actual[path] = hashlib.sha256(Path(path).read_bytes()).hexdigest()

rows = json.loads(Path(__file__).with_name("inventory.json").read_text(encoding="utf-8"))
expected = {row["path"]: row["sha256"] for row in rows}
if len(expected) != len(rows):
    raise SystemExit("Duplicate path in inventory.json")
if actual != expected:
    for path in sorted(actual.keys() | expected.keys()):
        if path not in actual or path not in expected or actual[path] != expected[path]:
            print("Mismatch:", repr(path))
    raise SystemExit(1)
print(f"Verified {len(actual)} SKILL.md files")
