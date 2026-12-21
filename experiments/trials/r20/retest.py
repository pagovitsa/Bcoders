"""Run all frozen application cases again on both artifacts and compare with the saved evidence."""
from pathlib import Path
import tempfile
import runpy
import sys
import json
from playwright.sync_api import sync_playwright

here=Path(__file__).parent
exam=runpy.run_path(str(here/'exam/verify.py'))
apps=Path(sys.argv[1])
rows=json.loads((here/'registry.json').read_text())
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for row in rows:
        key=row['id']
        with tempfile.TemporaryDirectory() as work:
            fresh=exam['verify'](browser,apps/key,Path(work),row['kind'])
            prior=json.loads((here/f'evidence/{key}/report.json').read_text())
            assert json.loads(json.dumps(fresh))==prior,key
        print(key, 'both variants match')
    browser.close()
