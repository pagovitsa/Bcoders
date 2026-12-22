"""Exercise the real gateway and UI against a disposable lab, with no dispatcher or Pro process."""
import asyncio
from pathlib import Path
import os
import re
import sys
import tempfile
from aiohttp import web
sys.path.insert(0, str(Path(__file__).parent / 'gateway'))
import gateway
sys.path.insert(0, '/opt/bcoders/python')
from playwright.async_api import async_playwright, expect

api = """
import {pool,lab,file,roles,one} from '../current/runtime/db.mjs'
import {initialize,http} from './manager.mjs'
import {createServer} from 'node:http'
if(!lab || !(await one(pool,"SELECT to_regclass('public.control') IS NULL AS ok")).ok)throw Error('lab')
import {initLab} from './lab-db.mjs'
await initLab()
await initialize(pool)
createServer(http).listen(process.env.LAB_SOCKET,()=>console.log('READY'))
"""

async def check_quality_view(page, state):
    # Only the read response is synthetic. No job or delivery is created.
    team = [r for r in state['office']['specialties'] if r['id'] in (1, 26, 27, 38, 36)]
    steps = [dict(id=r['id'], key='stage'+str(i), role=r['name'], label='Στάδιο '+str(i),
                  kind='local' if r['id'] == 38 else 'Pro', state='running' if i == 2 else 'pending',
                  executions=int(i < 2), attempts=int(i < 3)) for i, r in enumerate(team)]
    state['office'].update(current=dict(title='Α', stage='Υλοποίηση', team=team),
                           next=dict(title='Β', stage='Πρόταση', team=team),
                           project=dict(id='lab', title='Α', state='running', stage='Υλοποίηση',
                                        mode='A', steps=steps, pending=['Ανασκόπηση κώδικα', 'Έλεγχος ακεραιότητας ZIP'],
                                        calls=2, simulated=True, localChecks=0, matchesProfile=True, profileVersion=1))
    state['ops'].update(revision='lab', metrics=dict(workers=1, gaps=0, load=0, freeMiB=300, diskMiB=800),
                        ai=dict(allowed=True))
    archive = dict(id='88000000-0000-4000-8000-000000000001', title='Επισκευές <i>2025</i>',
                   edition='cd' * 32, digest='ef' * 32)
    state['ops']['archives'] = [archive, dict(archive, id='../delivery')]
    state['ops']['bases'] = [dict(archive, id='88000000-0000-4000-8000-000000000002', title='Νέα έκδοση')]
    state['assurance'] = dict(passed=False, killed=9, total=10, controls=2, current=3,
                              stale=1, legacy=4, version='R34.9', fingerprint='ab' * 32)
    state['insights'] = dict(days=30, projects=5, delivered=3, repairs=1, innovation=1,
        opportunities=2, modes=[
            dict(mode='A', projects=2, delivered=1, innovation=0, opportunities=0),
            dict(mode='Z', projects=3, delivered=2, innovation=1, opportunities=2)],
        roles=[dict(role='Ελεγκτής', skill='<i>έλεγχος</i>', attempts=5, accepted=3)])
    state['evolution'] = dict(studies=[dict(name='Δοκιμή <i>ανάκτησης</i>', reason='Αστοχία', status='rejected',
        first=[21,21,3,3], second=[15,15,3,3], recovery=[0,3], reference=[21,15,3,3,3])], days=30, total=18, failures=6, repairs=4, open=1, active=1, rollbacks=1,
        roles=[dict(role='Μηχανικός διεπαφών', version='v2', samples=18, firstPass=8,
                    failures=6, repairs=4, seconds=72)],
        candidates=[dict(role='Μηχανικός διεπαφών', name='Εστίαση', version='v' + str(i),
                         status=status, occurrences=3, projects=2, reason='<i>Δοκιμή πληκτρολογίου</i>')
                    for i, status in enumerate(('shadow', 'trial', 'rejected', 'reverted', 'expired'), 3)],
        graph=dict(queries=7, direct=11, related=5))
    async def sample(route):
        await route.fulfill(json=state)

    await page.route('**/office/state', sample)
    await page.set_viewport_size(dict(width=1440, height=900))
    await page.reload()
    archives = page.locator('#archives')
    await expect(archives).to_be_visible()
    await archives.get_by_text('Ιστορικά ιδιωτικά ZIP', exact=False).press('Enter')
    link = archives.get_by_role('link')
    await expect(link).to_have_count(1)
    await expect(link).to_be_visible()
    await expect(link).to_have_attribute('href', f"/office/archive/{archive['id']}/project.zip")
    await expect(link).to_have_attribute('download', '')
    await expect(link).to_contain_text(archive['title'])
    await expect(archives.locator('i')).to_have_count(0)
    await expect(archives).to_contain_text(archive['edition'])
    await expect(archives).to_contain_text(archive['digest'])
    await expect(page.locator('#base-version option')).to_have_text(['Νέο έργο', 'Νέα έκδοση · efefefef'])
    board = page.get_by_role('region', name='Στοιχεία γραφείου')
    await expect(board.get_by_text('Εκτελείται Α · Υλοποίηση')).to_be_visible()
    await expect(board.get_by_text('Επόμενο Β · Πρόταση')).to_be_visible()
    await expect(board).to_contain_text('Έλεγχος ακεραιότητας ZIP')
    await expect(board).to_contain_text('Συνθετικές συνεδρίες 2 · Τοπικές δοκιμές 0')
    await page.get_by_role('button', name='Ομάδα', exact=True).click()
    rows = board.get_by_role('listitem')
    await expect(rows).to_have_count(8)
    await expect(rows.filter(has_text='· Επιλέχθηκε')).to_have_count(5)
    await expect(rows.filter(has_text='Εκτελέσεις 1')).to_have_count(2)
    await expect(rows.filter(has_text='#27')).to_contain_text('Χωρίς επιβεβαιωμένη εκτέλεση')
    await expect(rows.filter(has_text='#17')).to_contain_text('Ανενεργή')
    await expect(rows.filter(has_text='#48')).to_contain_text('Εκτός διαδικασίας Α/Ζ')
    for width in (320, 390, 768):
        await page.set_viewport_size(dict(width=width, height=800))
        await page.get_by_role('button', name='Το γραφείο', exact=True).click()
        await expect(board).to_be_visible()
        assert await board.evaluate('el => el.scrollWidth <= el.clientWidth')
        await page.keyboard.press('Escape')
    await page.set_viewport_size(dict(width=1440, height=900))
    view = page.get_by_role('region', name='Ποιότητα παραδόσεων')
    await expect(view.get_by_role('status')).to_contain_text('Ο έλεγχος δεν πέρασε')
    await page.get_by_text('Πόροι, όρια και αντίγραφα').click()
    await expect(page.get_by_text('Σύνδεση Pro · Διαθέσιμη')).to_be_visible()
    await expect(page.locator('#metrics')).not_to_contain_text('Στόχος αποθέματος')
    await expect(page.locator('#health-pro')).to_have_text('Διαθέσιμο')
    await expect(view).to_contain_text('9 / 10')
    await expect(view.locator('dd')).to_have_text(['5', '3', '1', '1 / 2'])
    first = view.get_by_text('Πιστοποιήσεις και έκδοση ελέγχου')
    await first.focus()
    evolution = page.get_by_role('region', name='Εξέλιξη ρόλων και μνήμη έργων')
    for label in ('Πιστοποιήσεις και έκδοση ελέγχου', 'Αποτελέσματα ανά δομή', 'Ρόλοι, skills και χρήση Pro',
                  'Αποτελέσματα ανά ρόλο και έκδοση', 'Υποψήφιες αλλαγές και αιτιολογία'):
        summary = page.get_by_text(label, exact=True)
        await expect(summary).to_be_focused()
        await summary.press('Enter')
        await expect(summary).to_be_focused()
        await page.keyboard.press('Tab')
    await expect(view.get_by_text('ab' * 32)).to_be_visible()
    await expect(view.get_by_text('Δεν μετράται')).to_be_visible()
    await expect(view.get_by_text('<i>έλεγχος</i>')).to_be_visible()
    await expect(view.get_by_text('3 / 5')).to_be_visible()
    await expect(view.locator('#quality-roles li > div')).to_have_count(2)
    await expect(evolution.locator('dd')).to_have_text(['18', '6', '4', '1', '1', '1'])
    await expect(evolution.get_by_text('Μηχανικός διεπαφών · Έκδοση v2')).to_be_visible()
    await expect(evolution.get_by_text('8 / 18')).to_be_visible()
    await expect(evolution.get_by_text('6 / 4')).to_be_visible()
    await expect(evolution.get_by_text('72 δευτ.')).to_be_visible()
    changes = evolution.get_by_role('listitem').filter(has_text='Εστίαση')
    await expect(changes).to_have_count(5)
    for i, status in enumerate(('Μόνο αξιολόγηση', 'Περιορισμένη χρήση', 'Απορρίφθηκε',
                                'Επαναφορά προηγούμενης έκδοσης', 'Έληξε')):
        await expect(changes.nth(i).get_by_text(status, exact=True)).to_be_visible()
    await expect(changes.first).to_contain_text('Έκδοση v3 · <i>Δοκιμή πληκτρολογίου</i>')
    await expect(evolution.locator('i')).to_have_count(0)
    await expect(evolution.locator('#evolution-studies li')).to_have_count(2)
    await expect(evolution.get_by_text('0/3 · 6/6')).to_be_visible()
    await expect(evolution.get_by_text('Αναζητήσεις 7 · Άμεσα τεκμήρια 11 · Μέσω συνδέσεων 5')).to_be_visible()
    for width in (320, 768, 1024, 1440):
        await page.set_viewport_size(dict(width=width, height=800))
        for section in (view, evolution, archives):
            await expect(section).to_be_visible()
            assert await section.evaluate('el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth')
    # The next poll must remove the private evidence when access is lost.
    await page.route('**/office/state', lambda route: route.fulfill(status=403), times=1)
    await expect(view.get_by_role('status')).to_contain_text('δεν είναι διαθέσιμος', timeout=9000)
    await expect(board).to_be_empty()
    await expect(archives).to_be_hidden()
    await expect(archives.locator('a')).to_have_count(0)
    await expect(archives).not_to_contain_text(archive['digest'])
    await expect(view).not_to_contain_text('Ελεγκτής')
    await expect(view).not_to_contain_text('ab' * 32)
    private = page.locator('#evolution')
    await expect(private).to_be_hidden()
    await expect(private.locator('dd, li')).to_have_count(0)
    await expect(private).not_to_contain_text('Άμεσα τεκμήρια 11')
    # A lookup without matches is evidence even when no delivery has been recorded.
    state['insights']['projects'] = 0
    state['ops']['archives'] = []
    state['evolution'] = dict(days=30, total=0, failures=0, repairs=0, open=0, active=0, rollbacks=0,
                              roles=[], candidates=[], graph=dict(queries=1, direct=0, related=0))
    await expect(evolution.get_by_text('Αναζητήσεις 1 · Άμεσα τεκμήρια 0 · Μέσω συνδέσεων 0')).to_be_visible(timeout=9000)
    await expect(archives).to_be_hidden()
    await expect(view.get_by_text('Δεν υπάρχουν έργα προς μέτρηση.')).to_be_visible()
    await expect(evolution.locator('summary:visible, dd, li')).to_have_count(0)
    await expect(evolution).not_to_contain_text('Δεν υπάρχουν ακόμη καταγραφές.')

async def check(base):
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        page = await browser.new_page(viewport={"width":1440,"height":900})
        page.set_default_timeout(6000)
        posts, errors = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: posts.append(r.url) if r.method == 'POST' else None)
        await page.goto(base)
        await expect(page.locator('#design')).to_be_visible()
        await expect(page.locator('#office-content .specialties li')).to_have_count(8)
        await expect(page.locator('#office-content details details')).to_have_count(51)
        await expect(page.locator('#levels li')).to_have_count(4)
        await expect(page.locator('#levels')).to_contain_text('GM · κριτήρια, συντονισμός και απόφαση')
        await expect(page.locator('#platforms p')).to_have_count(4)
        await expect(page.get_by_text('Δεν υπάρχουν έργα προς μέτρηση.')).to_be_visible()
        empty = page.get_by_role('region', name='Εξέλιξη ρόλων και μνήμη έργων')
        await expect(empty.get_by_role('status')).to_have_text('Τελευταίες 30 ημέρες · Δεν υπάρχουν ακόμη καταγραφές.')
        await expect(empty.locator('summary:visible, dd')).to_have_count(0)
        await page.locator('button[data-page=catalog]').click()
        await page.locator('#role-search').fill('καινοτομια')
        await expect(page.locator('#office-content details details')).to_have_count(3)
        await page.locator('#role-search').fill('λειτουργια')
        await expect(page.locator('#office-content details details')).to_have_count(5)
        await page.locator('#role-search').fill('')
        await page.locator('#note').fill('Μόνο τοπικά <b>σχεδιασμός</b>')
        await page.locator('#save-note').click()
        await expect(page.locator('#notes article')).to_have_count(1)
        assert await page.locator('#notes b').count() == 0
        await page.reload()
        await expect(page.locator('#notes article')).to_have_count(1)
        assert posts == [base+'office/design']
        response = await page.request.get(base+'office/state')
        state = await response.json()
        assert not state['messages'] and not state['office']['queue'] and not state['busy']
        for route in ['design','project','message','control']:
            invalid = await page.request.post(base+'office/'+route,headers={'Origin':base[:-1]},
                data={'id':state['notes'][0]['id'],'text':'wrong'})
            assert invalid.status == 403
        await page.locator('#manager-tab').click()
        await expect(page.locator('#messages')).to_be_empty()
        await page.locator('#draft').fill('Να το συζητήσουμε')
        await page.locator('#new-project').click()
        await expect(page.locator('#project-draft')).to_have_value('')
        await page.locator('#project-draft').fill('Εντολή έργου στο εργαστήριο')
        await page.locator('#back').press('Enter')
        await expect(page.locator('#new-project')).to_be_focused()
        assert len(posts)==1
        await page.locator('#send').click()
        await expect(page.locator('#messages .owner')).to_have_count(1)
        await page.locator('#new-project').press('Enter')
        await expect(page.locator('#project-draft')).to_be_focused()
        await page.locator('#authorize').press('Enter')
        await expect(page.locator('#messages .owner')).to_have_count(2)
        await expect(page.locator('#new-project')).to_be_focused()
        assert posts==[base+'office/'+x for x in ('design','message','project')]
        await page.locator('#design-tab').click()
        page.on('dialog',lambda d: asyncio.create_task(d.accept()))
        await page.locator('[data-action=pause]').click()
        await expect(page.locator('[data-action=resume]')).to_be_visible()
        state=await (await page.request.get(base+'office/state')).json()
        stale=await page.request.post(base+'office/control',headers={'Origin':base[:-1],'X-Bcoders-CSRF':state['csrf']},
            data={'id':state['ops']['projects'][0]['id'],'version':1,'action':'cancel'})
        assert stale.status==409
        await page.locator('[data-action=resume]').click()
        await page.locator('[data-action=urgent]').click()
        await expect(page.locator('[data-action=normal]')).to_be_visible()
        await page.locator('[data-action=cancel]').click()
        await expect(page.locator('.ticket')).to_have_count(0)
        for w,h in [(1440,900),(1120,768),(390,844),(320,568)]:
            await page.set_viewport_size({"width":w,"height":h})
            await expect(page.locator('#design')).to_be_visible()
            assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.querySelector('#design').scrollWidth<=innerWidth")
            await page.locator('#manager-tab').click()
            await page.locator('#new-project').click()
            await expect(page.locator('#project-draft')).to_be_visible()
            await page.keyboard.press('Escape')
            await expect(page.locator('#new-project')).to_be_focused()
            await page.locator('#design-tab').click()
        await page.locator('#manager-tab').click()
        await page.locator('#new-project').click()
        await page.locator('#project-draft').fill('Έλεγχος αποθήκης χωρίς Pro')
        await page.locator('#scope').select_option('fullstack')
        await page.locator('#full-action').select_option('import:maintenance')
        await expect(page.locator('#authorize')).to_be_disabled()
        await page.locator('#full-digest').fill('a'*64)
        await expect(page.locator('#authorize')).to_be_enabled()
        await page.locator('#authorize').click()
        await page.locator('#design-tab').click()
        await expect(page.locator('.ticket')).to_have_count(1)
        await page.locator('[data-action=cancel]').click()
        await expect(page.locator('.ticket')).to_have_count(0)
        await page.locator('#manager-tab').click()
        await page.locator('#new-project').click()
        await page.locator('#project-draft').fill('Νέο έργο μετά την εισαγωγή')
        await page.locator('#scope').select_option('fullstack')
        await expect(page.locator('#full-version')).to_be_hidden()
        await expect(page.locator('#authorize')).to_be_enabled()
        await page.locator('#full-action').select_option('create:stock')
        async with page.expect_response(base+'office/project') as pending:
            await page.locator('#authorize').click()
        response=await pending.value
        assert response.ok, response.status
        assert response.request.post_data_json['options']['fullstack']==dict(mode='create',suite='stock',digest=None)
        await page.locator('#design-tab').click()
        await expect(page.locator('.ticket')).to_have_count(1)
        await page.locator('[data-action=cancel]').click()
        await expect(page.locator('.ticket')).to_have_count(0)
        print('PASS fullstack intake UI')
        prior_posts = posts.copy()
        await check_quality_view(page, state)
        assert posts == prior_posts
        assert not errors, errors[:1]
        await browser.close()
        print('PASS design persisted, no GM, CSRF, explicit handoff, chat and cancellation, quality and evolution views, access recovery, four viewports')

async def main():
    db=sys.argv[1]
    assert re.fullmatch('lab_hq[0-9]{10}',db)
    with tempfile.TemporaryDirectory() as temp:
        gateway.MANAGER=temp+'/local.sock'
        proc=await asyncio.create_subprocess_exec('/opt/bcoders/node/bin/node','--input-type=module','-e',api,'--','--lab='+db,
            stdout=asyncio.subprocess.PIPE,env={**os.environ,'LAB_SOCKET':gateway.MANAGER})
        try:
            assert await asyncio.wait_for(proc.stdout.readline(),8)==b'READY\n'
            runner=web.AppRunner(await gateway.application(False))
            await runner.setup()
            try:
                site=web.TCPSite(runner,'127.0.0.1',0)
                await site.start()
                gateway.LOCAL='127.0.0.1:'+str(runner.addresses[0][1])
                await check('http://'+gateway.LOCAL+'/')
            finally:
                await runner.cleanup()
        finally:
            if proc.returncode is None: proc.terminate()
            await proc.wait()

asyncio.run(main())
