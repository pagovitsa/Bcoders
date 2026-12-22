"""Only the private lab launches this synthetic owner browser."""
import asyncio
import json
import sys
from pathlib import Path
sys.path[:0]=['/opt/bcoders/office/gateway','/opt/bcoders/python']
import gateway
from aiohttp import web
from playwright.async_api import async_playwright,expect

async def run():
    spec=json.loads(sys.stdin.read())
    gateway.MANAGER='/tmp/manager/lab.sock'
    runner=web.AppRunner(await gateway.application(False))
    await runner.setup()
    try:
        site=web.TCPSite(runner,'127.0.0.1',0)
        await site.start()
        gateway.LOCAL='127.0.0.1:'+str(runner.addresses[0][1])
        async with async_playwright() as pw:
            browser=await pw.chromium.launch(channel='chromium',chromium_sandbox=True)
            page=await browser.new_page()
            page.set_default_timeout(12000)
            await page.goto('http://'+gateway.LOCAL+'/')
            await page.locator('#manager-tab').click()
            if 'proof' in spec:
                await expect(page.locator('#messages')).to_contain_text(spec['proof'])
            else:
                await page.locator('#new-project').click()
                await page.locator('#project-draft').fill(spec['text'])
                await page.locator('#scope').select_option('fullstack')
                request=spec['options']['fullstack']
                await page.locator('#full-action').select_option(request['mode']+':'+request['suite'])
                if request['digest']:
                    await page.locator('#full-digest').fill(request['digest'])
                async with page.expect_response('http://'+gateway.LOCAL+'/office/project') as sending:
                    await page.locator('#authorize').click()
                response=await sending.value
                payload=response.request.post_data_json
                assert response.ok and payload['text']==spec['text']
                assert payload['options']['fullstack']==request
                print(payload['id'])
            await browser.close()
    finally:
        await runner.cleanup()

asyncio.run(run())
