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
await pool.query(file('db/001.sql'))
await initialize(pool)
for(const role of roles)await pool.query('INSERT INTO roles VALUES ($1,1,$2,false)',[role.id,role])
createServer(http).listen(process.env.LAB_SOCKET,()=>console.log('READY'))
"""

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
        await expect(page.locator('#office-content details details')).to_have_count(51)
        await expect(page.locator('#levels li')).to_have_count(5)
        await expect(page.locator('#platforms p')).to_have_count(4)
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
        await page.locator('#back').click()
        assert len(posts)==1
        await page.locator('#send').click()
        await expect(page.locator('#messages .owner')).to_have_count(1)
        await page.locator('#new-project').click()
        await page.locator('#authorize').click()
        await expect(page.locator('#messages .owner')).to_have_count(2)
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
            await page.locator('#design-tab').click()
        assert not errors, errors[:1]
        await browser.close()
        print('PASS design persisted, no GM, CSRF, explicit handoff, chat and cancellation, four viewports')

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
