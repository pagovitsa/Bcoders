"""Drive the real owner UI through a guest-loopback gateway in private-lab."""
import asyncio
import json
from pathlib import Path
import sys
import uuid

from aiohttp import web
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "gateway"))
import gateway
sys.path.insert(0, "/opt/bcoders/python")
from playwright.async_api import async_playwright, expect


async def submit(page, text, base, digest, exercise_chat):
    origin = "http://" + gateway.LOCAL
    await page.goto(origin)
    await expect(page.locator("#new-project")).to_be_enabled()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))

    async def post(channel, button):
        async with page.expect_response(origin + "/office/" + channel) as pending:
            await page.locator(button).click()
        response = await pending.value
        assert response.ok, (channel, response.status)
        return response.request.post_data_json

    async def state():
        response = await page.request.get(origin + "/office/state")
        assert response.ok
        return await response.json()

    previous = await state()
    chat = None
    if exercise_chat:
        assert previous["ops"]["projects"] == []
        await page.locator("#note").fill("PRIVATE-NOTE αποθηκεύεται μόνο στον σχεδιασμό")
        await post("design", "#save-note")
        await expect(page.locator("#notes article")).to_have_count(1)
        after_note = await state()
        assert not after_note["messages"] and not after_note["office"]["queue"]
        assert after_note["ops"]["projects"] == []

    await page.locator("#manager-tab").click()
    if exercise_chat:
        await page.locator("#draft").fill("PRIVATE-CHAT Ποια είναι η διαφορά έργου και συζήτησης;")
        chat = (await post("message", "#send"))["id"]
        assert (await state())["ops"]["projects"] == []

    await page.locator("#new-project").click()
    await page.locator("#project-draft").fill(text)
    options = dict(platform="web", scope="prototype", base=base, digest=digest)
    if base:
        await page.locator("#base-version").select_option(base)
        wrong = ("0" if digest[0] != "0" else "1") + digest[1:]
        rejected = await page.request.post(origin + "/office/project",
            headers={"Origin": origin, "X-Bcoders-CSRF": previous["csrf"]},
            data=dict(id=str(uuid.uuid4()), text=text, options=dict(options, digest=wrong)))
        assert rejected.status == 409, rejected.status
        after = await state()
        assert after["ops"]["projects"] == previous["ops"]["projects"]
        assert after["messages"] == previous["messages"]
    await expect(page.locator("#authorize")).to_have_text("Ανάθεση στον Manager")
    submitted = await post("project", "#authorize")
    assert submitted["options"] == options and submitted["text"] == text
    current = (await state())["ops"]["projects"]
    assert len(current) == len(previous["ops"]["projects"]) + 1
    assert current[0]["id"] == submitted["id"] and current[0]["state"] == "queued"
    assert not errors, errors[:1]
    return dict(id=submitted["id"], chat=chat, wrongDigestRejected=bool(base))


async def main():
    gateway.MANAGER = "/tmp/eight-demo/manager.sock"
    runner = web.AppRunner(await gateway.application(False))
    await runner.setup()
    try:
        site = web.TCPSite(runner, "127.0.0.1", 0)
        await site.start()
        gateway.LOCAL = "127.0.0.1:" + str(runner.addresses[0][1])
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(channel="chromium", chromium_sandbox=True)
            page = await browser.new_page()
            page.set_default_timeout(10000)
            result = await submit(page, **json.loads(sys.argv[1]))
            await browser.close()
            print(json.dumps(result))
    finally:
        await runner.cleanup()


if __name__ == "__main__":
    assert __debug__ and Path("/run/p1-lab").is_file()
    asyncio.run(main())
