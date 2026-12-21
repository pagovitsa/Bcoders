import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:39185'
results = json.loads(Path(__file__).with_name('results.json').read_text())
holds = json.loads(Path(__file__).with_name('holds.json').read_text())
assert len(results['roles']) == len(holds) == 51
assert {str(r['id']) for r in results['roles']} == set(holds)
assert all(r['base'] is True and r['with'] is True and holds[str(r['id'])] == 'hold'
           for r in results['roles'])
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', chromium_sandbox=True)
    for width in (390, 1280):
        page = browser.new_page(viewport=dict(width=width, height=820))
        page.set_default_timeout(6000)
        if len(sys.argv) == 2:
            page.route('**/office/office.js', lambda r: r.fulfill(
                path=sys.argv[1], content_type='application/javascript'))
        catalog = page.request.get(base + '/office/state').json()['office']['catalog']
        page.goto(base)
        if page.is_visible('#open-office'):
            page.click('#open-office')
        page.click('button[data-page=catalog]')
        page.get_by_text('R38 · 51/51').first.wait_for()
        cards = page.locator('#office-content > details > details')
        assert cards.count() == 51, cards.count()
        for row in results['roles']:
            name = next(r['name'] for r in catalog if r['id'] == row['id'])
            card = cards.filter(has=page.get_by_text(name, exact=True))
            label = 'προσχέδιο skill' if row['kind']=='file' else 'σύντομη οδηγία'
            assert 'R38 · '+label+' · ισοπαλία · σε αναμονή' in card.text_content(), name
        page.fill('#role-search', 'xyzNoSuchRole')
        assert cards.count() == 0
        page.fill('#role-search', '')
        assert cards.count() == 51
        print(width, '51 role labels and search passed')
        page.close()
    browser.close()
