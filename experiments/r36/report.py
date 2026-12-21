"""Generate a self-contained, read-only report from verified results."""
import json
from pathlib import Path

def read(n):
    return json.loads(Path(n+'.json').read_text())

data={n:read(n) for n in ('results','timing','stress','ranking-seed','extra','transfer','responses','desk','press','board')}
payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
template=Path('report.html').read_text()
assert template.count('/*DATA*/')==1
Path('Bcoders-R36.html').write_text(template.replace('/*DATA*/',payload))
