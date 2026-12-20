"""Unscored checks added after independent code inspection. Run on a local export."""
import json
from pathlib import Path
import sys
from measure import serve, start, details, textcheck, download, expect, sync_playwright


def reach(page, name):
    for _ in range(50):
        page.keyboard.press("Tab")
        if page.evaluate("document.activeElement?.dataset.testid") == name:
            page.keyboard.press("Enter")
            return
    raise AssertionError(f"Tab could not reach {name}")


def inspect(browser, url):
    context = browser.new_context(viewport={"width":320,"height":568})
    page = context.new_page()
    page.set_default_timeout(12000)
    start(page, url)
    details(page, "title", "Δοκιμή")
    reach(page,"undo")
    textcheck(page, "Ηχώ")
    reach(page,"redo")
    textcheck(page, "Δοκιμή")
    page.wait_for_function("() => localStorage.length === 1")
    key = page.evaluate("localStorage.key(0)")
    saved = page.evaluate("k => JSON.parse(localStorage.getItem(k))", key)
    assert saved["title"] == "Δοκιμή" and saved["palette"] == 0
    page.evaluate("([key,value])=>localStorage.setItem(key,JSON.stringify(value))",
                  [key, {**saved, "palette": -2}])
    page.reload(wait_until="networkidle")
    expect(page.get_by_test_id("title")).to_have_value("Ηχώ")
    details(page,"venue","Φάρος")
    assert "Φάρος" in download(page)
    context.close()
    return dict(tab_undo_redo=True, own_invalid_palette_recovery=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for folder in sys.argv[1:]:
            with serve(Path(folder)) as url:
                print(folder, json.dumps(inspect(browser,url)), flush=True)
        browser.close()
