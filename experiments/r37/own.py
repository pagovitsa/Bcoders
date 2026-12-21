"""Descriptive follow-up. Same UI test using the worker's own logic, separate from gold."""
from pathlib import Path
import json, zipfile
from browser import run_width, read, sync_playwright, expect
from prepare import save

results=[]
with sync_playwright() as pw:
    expect.set_options(timeout=1200)
    browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
    for project in sorted(read('apps.json')):
        case=read('cases/'+project+'.json')
        with zipfile.ZipFile('builds/'+project+'.zip') as site:
            for row in read('responses.json'):
                if row['project']!=project:continue
                own=[case['outputs'].index(value) for value in row['output']]
                record=dict(id=row['id'],project=project,ui=0,extra=0,errors=[])
                for width in (320,1280):
                    run_width(browser,site,case,own,row,record,width)
                results.append(record)
    browser.close()
assert len(results)==50
save('own',results)
print('UI',sum(x['ui'] for x in results),'own',sum(x['extra'] for x in results))
