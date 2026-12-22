"""Separate diagnostic. Exercise the visible link itself without changing pilot scores."""
import json
import os
import sys

sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright


def probe(browser, base, touch):
    page = browser.new_page(viewport={"width": 320, "height": 640}, is_mobile=touch,
                            has_touch=touch, service_workers="block")
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base + "/") else r.abort())
    assert page.goto(base).ok
    expect(page.locator("main[data-ready=true]")).to_be_visible()
    shortcut = page.get_by_role("link", name="Μετάβαση στην αναζήτηση", exact=True)
    expect(shortcut).to_be_in_viewport(ratio=1)
    box = shortcut.bounding_box()
    assert box["height"] >= 44 and box["width"] >= 44
    assert page.evaluate("window.scrollY === 0")
    if touch:
        shortcut.tap()
    else:
        page.keyboard.press("Tab")
        expect(shortcut).to_be_focused()
        assert shortcut.evaluate("""el => {
            const s = getComputedStyle(el)
            return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2
        }""")
        page.keyboard.press("Enter")
    field = page.get_by_role("searchbox")
    expect(field).to_be_focused()
    expect(field).to_be_in_viewport(ratio=1)
    page.keyboard.insert_text("Δείγμα")
    expect(field).to_have_value("Δείγμα")
    shortcut.scroll_into_view_if_needed()
    page.add_script_tag(path="/axe.min.js")
    contrast = shortcut.evaluate("""async el => {
        const r = await axe.run(el, {runOnly: ['color-contrast']})
        return r.violations.length === 0 && !r.incomplete.length && r.passes.length === 1
    }""")
    print(json.dumps(dict(touch=touch, height=box["height"], contrast=contrast)), flush=True)
    page.close()
    assert contrast


with sync_playwright() as pw:
    chromium = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    for is_touch in (True, False):
        probe(chromium, os.environ["BASE"], is_touch)
    chromium.close()
