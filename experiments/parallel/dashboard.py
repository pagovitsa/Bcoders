"""Build the portable, offline research explorer in the current directory."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
paths = {"gm": "r07/results", "skills": "r08/results", "notes": "r08/treatments",
         "roles": "r09/roles", "cost": "r11/scenarios", "local": "r11/measured",
         "keyboard": "../next-rounds/r10/results", "queue": "../next-rounds/r12/results",
         "idle": "../next-rounds/r13/results"}
data = {k: json.loads((root / (v + ".json")).read_text(encoding="utf-8")) for k, v in paths.items()}
payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
template = (root / "dashboard.html").read_text(encoding="utf-8")
assert template.count("__DATA__") == 1
Path("Bcoders-Lab.html").write_text(template.replace("__DATA__", payload), encoding="utf-8")
