"""Check both historical snapshots via the R38 browser harness."""
from pathlib import Path
import json
import runpy

here = Path(__file__).resolve().parent
harness = here.parent/'r38/dashboard.py'
# Reuse original assertions first.
runpy.run_path(str(harness))
from playwright.sync_api import sync_playwright
import sys

rows = json.loads((here/'results.json').read_text())
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', chromium_sandbox=True)
    for width in (390,1280):
        page = browser.new_page(viewport=dict(width=width,height=820))
        page.set_default_timeout(5000)
        if len(sys.argv)==2:
            page.route('**/office/office.js',lambda r:r.fulfill(path=sys.argv[1],content_type='application/javascript'))
        host = 'http://127.0.0.1:39185'
        roles = page.request.get(host+'/office/state').json()['office']['catalog']
        page.goto(host)
        if page.is_visible('#open-office'):
            page.click('#open-office')
        page.click('button[data-page=catalog]')
        page.get_by_text('R39 ·').first.wait_for(state='attached')
        for role in roles:
            row = rows[str(role['id'])]
            a,b = [sum(pair[j][:3].count('1') for pair in row['cases']) for j in (0,1)]
            card = page.locator('#office-content > details > details').filter(
                has=page.get_by_text(role['name'],exact=True))
            assert f'R39 · χωρίς οδηγίες {a}/6 · με οδηγίες {b}/6' in card.text_content()
        print(width,len(roles),'verified R39 scores')
        page.close()
    browser.close()
