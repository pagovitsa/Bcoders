"""Preserve original overlength submissions and cut at the 45th word."""
import re
import json
from trial import here, save

for path in sorted(here.glob('[ab][0-3].json')):
    rows = json.loads(path.read_text())
    clipped = {}
    for k,v in rows.items():
        words = list(re.finditer(r'\S+', v))
        if len(words)>45:
            clipped[k] = v
            rows[k] = v[:words[44].end()]
    if clipped:
        save('original-'+path.stem,clipped)
        print(path.name,list(clipped))
        path.write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
