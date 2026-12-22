"""Build a separate V3 demo in the offline VM. Never modify the submitted packages."""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from contextlib import closing
from playwright.sync_api import sync_playwright, expect
from accept49 import unpack, verify_candidate
from lab import Lab
from replay import HERE, BUILT, SOURCE, require


def patch(path):
    code = path.read_text()
    for old, new in [
        ("if(!signal?.aborted)setError(e=>e+' Αποτυχία ανανέωσης.')",
         """if(!signal?.aborted){
    setData(undefined)
    setError(e=>e+' Αποτυχία ανανέωσης. Πατήστε Ανανέωση για να δείτε τα τρέχοντα στοιχεία.')
   }"""),
        ('if(busy)return', 'if(busy||!data)return'),
        ('{data?.available}', "{data?.available??'—'}"),
        ('data-testid="add" disabled={busy}', 'data-testid="add" disabled={busy||!data}'),
    ]:
        require(code.count(old) == 1, 'unexpected V3 source')
        code = code.replace(old, new)
    path.write_text(code)


def stale(lab, page, corrected):
    lab.reset(3)
    require(lab.post('/api/jobs', {'device': 'Tablet'})[0] == 201, 'fixture')
    page.goto(lab.urls[0])
    field = page.get_by_test_id
    expect(field('available')).to_have_text('5')
    require(lab.post('/api/finish', {'id': 1, 'rev': 0, 'key': 'peer'}, 1)[0] == 200, 'peer')
    page.route('**/api/state', lambda route: route.fulfill(status=503, content_type='application/json', body='{}'))
    with page.expect_response('**/api/finish') as conflict, page.expect_response('**/api/state') as refresh:
        field('finish-1').click()
    require((conflict.value.status, refresh.value.status) == (409, 503), 'fault not exercised')
    expect(page.get_by_role('alert')).to_contain_text('Αποτυχία ανανέωσης')
    require(lab.get(1)['available'] == 4, 'committed stock')
    if corrected:
        expect(field('available')).to_have_text('—')
        expect(field('add')).to_be_disabled()
        expect(field('row-1')).to_have_count(0)
    else:
        expect(field('available')).to_have_text('5')
    require(page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'overflow')
    page.unroute('**/api/state')
    field('refresh').click()
    expect(field('available')).to_have_text('4')
    expect(field('add')).to_be_enabled()
    expect(field('undo-1')).to_be_enabled()
    expect(page.get_by_role('alert')).to_have_count(0)
    page.close()


def run(folder, out):
    require(__debug__, 'assertions required')
    hashes = {r['name']: r['sha256'] for r in json.loads((HERE/'fixed.json').read_bytes())['results']}
    with tempfile.TemporaryDirectory() as tmp, closing(Lab(tmp)) as lab, sync_playwright() as pw:
        root = Path(tmp)
        for v in (1, 2, 3):
            unpack(folder/f'fixed-v{v}.zip', hashes[f'fixed-v{v}'], root/f'v{v}')
        browser = pw.chromium.launch(channel='chromium', chromium_sandbox=True)
        stale(lab, browser.new_page(viewport={'width': 390, 'height': 844}), False)
        lab.stop()
        current = root/'v3'
        backend = (current/'domain.mjs').read_bytes()
        patch(current/'app/page.tsx')
        shutil.copy(HERE/'build.mjs', root)
        subprocess.run([sys.executable, '-B', str(HERE/'qa48.py'), '3'], cwd=root, check=True, timeout=120)
        qa = json.loads((root/'result/qa.json').read_bytes())
        require(qa['ok'] and qa['mutationRejected'] and qa['restoreV1'] and qa['recheck'], str(qa))
        require((current/'domain.mjs').read_bytes() == backend, 'backend drift')
        checks = verify_candidate(root, 3)
        require(len(checks) == 6 and all(c['passed'] for c in checks), 'write integrity')
        widths = [320, 390, 768, 1280]
        for width in widths:
            stale(lab, browser.new_page(viewport={'width': width, 'height': 844}), True)
        browser.close()
        out.mkdir()
        for name in (*BUILT, *SOURCE, 'qa.json'):
            dest = out/name
            dest.parent.mkdir(exist_ok=True)
            shutil.copy((root/'result' if name == 'qa.json' else current)/name, dest)
        (out/'checks.json').write_text(json.dumps(dict(widths=widths, cases=checks), indent=2))


if __name__ == '__main__':
    source, output = sys.argv[1:]
    run(Path(source).resolve(), Path(output).resolve())
