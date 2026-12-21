"""Run from the guest with a temporary loopback route to the host's private HTTPS."""
import hashlib
import sys
import time
from playwright.sync_api import sync_playwright, expect

host = sys.argv[1]
password = sys.stdin.readline().rstrip("\r\n")
assert password and host.endswith(".ts.net")
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True, args=[
        "--host-resolver-rules=MAP " + host + ":8443 127.0.0.1:38443",
    ])
    page = browser.new_page(viewport={"width": 1280, "height": 760})
    page.on("pageerror", lambda e: print("script error", e.name, e.message[:100]))
    page.on("response", lambda r: print("HTTP", r.status, r.url.split("/")[-1]) if r.status >= 400 else None)
    page.on("console", lambda m: print("browser", m.text[:110]) if m.type == "error" else None)
    assert page.goto("https://" + host + ":8443/#system").status == 200
    button = page.get_by_role("button", name="Προβολή οθόνης")
    field = page.get_by_label("Κωδικός noVNC")
    expect(button).to_be_enabled()
    field.fill("bad-test")
    button.click()
    expect(page.get_by_role("status")).to_have_text("Η είσοδος απορρίφθηκε.", timeout=10000)
    print("wrong password rejected")
    field.fill(password)
    button.click()
    expect(page.locator("form")).to_be_hidden(timeout=10000)
    canvas = page.locator("#screen canvas")
    expect(canvas).to_have_attribute("width", "1280")
    expect(canvas).to_have_attribute("height", "760")
    expect(canvas).to_be_visible()
    def frame():
        return hashlib.sha256(canvas.screenshot()).digest()
    first = frame()
    deadline = time.monotonic() + 8
    while frame() == first:
        assert time.monotonic() < deadline, "frozen"
    page.screenshot(path="Bcoders-Ubuntu.png")
    print("authenticated, live desktop 1280x760")
    page.get_by_role("button", name="Υπολογιστής").click()
    expect(canvas).to_have_attribute("width", "1670")
    expect(canvas).to_have_attribute("height", "884")
    # An actual change in application pixels, not just the demonstration label.
    def app():
        return hashlib.sha256(page.screenshot(clip={"x":150,"y":110,"width":940,"height":620})).digest()
    first = app()
    deadline = time.monotonic() + 16
    while app() == first:
        assert time.monotonic() < deadline, "application did not change"
        time.sleep(.4)
    page.screenshot(path="Bcoders-Desktop.png")
    page.get_by_role("button", name="Κινητό").click()
    page.set_viewport_size({"width":390, "height":844})
    expect(page.get_by_role("button", name="Κινητό")).to_have_attribute("aria-pressed","true")
    page.screenshot(path="Bcoders-Mobile.png")
    page.get_by_role("button", name="Σύστημα").click()
    expect(canvas).to_have_attribute("width", "1280")
    expect(canvas).to_be_in_viewport(ratio=.99)
    page.get_by_role("button", name="Έξοδος").click()
    expect(field).to_be_visible()
    expect(field).to_have_value("")
    expect(canvas).to_have_count(0)
    print("application, phone, return and exit")
    browser.close()
