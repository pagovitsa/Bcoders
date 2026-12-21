"""Generate historical dashboard rows. No runtime policy changes."""
import json
from pathlib import Path

here = Path(__file__).parent
rows = json.loads((here / 'results.json').read_text())
assert set(rows)==set(map(str,range(1,52)))
for i in range(1,52):
    item = rows[str(i)]
    marks = [sum(case[j][:3].count('1') for case in item['cases']) for j in (0,1)]
    print(f"  {i}: [{marks[0]}, {marks[1]}],")
