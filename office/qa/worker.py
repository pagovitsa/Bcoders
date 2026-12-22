"""Check one portable export in an offline, disposable Chromium session."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import socket
import stat
import struct
import sys
from zipfile import ZipFile

# Isolated Python (-I) ignores PYTHONPATH. Only the installed, read-only modules are added.
sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright

URL = "https://office.invalid/"
POLICY = ("default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
          "img-src data: blob:; font-src data:; media-src data: blob:; "
          "base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
SIZES = {"desktop": (1280, 840), "mobile": (390, 844), "tablet": (768, 1024)}
LIMIT = 10_000_000


def require(value):
    if not value:
        raise ValueError()


def unique(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs))
    return obj


def sha(data):
    return hashlib.sha256(data).hexdigest()


def validate(line):
    require(line.endswith(b"\n") and len(line) <= 12_000_000)
    job = json.loads(line.decode("utf8"), object_pairs_hook=unique)
    require(type(job) is dict and set(job) == {"hash", "sourceHash", "artifact", "checks"})
    for key in ("hash", "sourceHash"):
        require(re.fullmatch("[0-9a-f]{64}", job[key]))
    require(type(job["checks"]) is list and len(job["checks"]) <= 12)
    acted = False
    result = None
    read_back = False
    for step in job["checks"]:
        require(type(step) is dict and set(step) in ({"id", "action", "value"}, {"id", "action"}))
        require(re.fullmatch("[a-z][a-z0-9]*(?:-[a-z0-9]+)*", step["id"]) and len(step["id"]) <= 80)
        action = step["action"]
        require(action in ("visible", "click", "fill", "text", "keyboard", "reload", "second-tab", "benefit"))
        value = step.get("value", "")
        require(isinstance(value, str) and len(value.encode()) <= 1024 and "\0" not in value)
        if action in ("text","benefit"):
            require(value.strip())
        if action == "fill":
            require("value" in step)
        # Pin the first result of the last write, even if other text checks follow.
        if read_back and action != "visible":
            require(step == result)
            read_back = False
        if action in ("click", "keyboard", "fill"):
            acted = True
            result = None
        elif action == "text" and acted and result is None:
            result = step
        elif action in ("reload", "second-tab"):
            require(result is not None)
            read_back = True
    require(not read_back)
    raw = base64.b64decode(job["artifact"], validate=True)
    require(len(raw) <= 8_000_000 and sha(raw) == job["hash"])
    # No extraction, package scripts, untrusted file paths or build-time code in the QA process.
    with ZipFile(io.BytesIO(raw)) as archive:
        files = archive.infolist()
        require(len(files) <= 2048 and sum(f.file_size for f in files) <= 40_000_000)
        require(len({f.filename for f in files}) == len(files))
        for f in files:
            name = f.filename
            require(name == f.orig_filename and not re.search(r"[:\\\x00-\x1f]", name))
            require(not set(name.removesuffix("/").split("/")).intersection({"", ".", ".."}))
            require(not stat.S_ISLNK(f.external_attr >> 16) and not f.flag_bits & 1)
            require(f.compress_type in (0, 8))
        require(archive.getinfo("index.html").file_size <= 8_000_000)
        require(archive.getinfo("app/studio/Studio.tsx").file_size <= 131072)
        source = archive.read("app/studio/Studio.tsx")
        require(source and sha(source) == job["sourceHash"] and archive.testzip() is None)
        html = archive.read("index.html").decode("utf8")
        require(html.strip())
    return job["hash"], job["checks"], html


def audit(session, axe, width):
    # A separate JavaScript world keeps the bundled app from replacing the tester's axe object.
    frame = session.send("Page.getFrameTree")["frameTree"]["frame"]["id"]
    world = session.send("Page.createIsolatedWorld", {"frameId": frame})["executionContextId"]
    expression = axe + """
    ;(async () => {
        const root = document.documentElement;
        const body = document.body;
        const content = body && (body.innerText.trim() || body.querySelector('img,svg,canvas,video'));
        const results = await axe.run(document, {resultTypes:['violations']});
        return {
            width: innerWidth, fits: root.scrollWidth <= innerWidth + 1,
            visible: !!content && body.getBoundingClientRect().height > 0,
            accessible: results.passes.length > 0 &&
                !results.violations.some(v => ['serious','critical'].includes(v.impact))
        };
    })()
    """
    result = session.send("Runtime.evaluate", {
        "expression": expression, "contextId": world, "returnByValue": True, "awaitPromise": True,
    })["result"]["value"]
    require(result["width"] == width and result["fits"] and result["visible"] and result["accessible"])


def normalized(text):
    return " ".join(re.sub(r"[\u200b\u00ad]", "", text).split())


def interact(page, step, mobile):
    target = page.get_by_test_id(step["id"])
    expect(target).to_be_visible()
    action = step["action"]
    if action == "keyboard":
        target.focus()
        expect(target).to_be_focused()
        page.keyboard.press("Enter")
    elif action == "click":
        target.tap() if mobile else target.click()
    elif action == "fill":
        target.fill(step["value"])
        expect(target).to_have_value(step["value"])
    elif action == "text":
        expect(target).to_have_text(step["value"], use_inner_text=True)


def inspect(browser, mode, html, steps, axe, result):
    width, height = SIZES[mode]
    mobile = mode == "mobile"
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1,
                                  is_mobile=mobile, has_touch=mobile, offline=True,
                                  service_workers="block", accept_downloads=False, locale="el-GR")
    blocked = set()
    served = False
    requested = None

    def route(request):
        nonlocal served
        req = request.request
        if not served and req.frame == requested and req.url == URL and req.method == "GET" and req.is_navigation_request():
            served = True
            return request.fulfill(status=200, body=html, content_type="text/html; charset=utf-8",
                                   headers={"Content-Security-Policy": POLICY, "Cache-Control": "no-store"})
        blocked.add("network")
        request.abort()

    def deny_socket(ws):
        blocked.add("network")
        ws.close()

    reason = "Η αρχική οθόνη δεν φορτώθηκε."
    try:
        context.route("**/*", route)
        context.route_web_socket("**/*", deny_socket)
        page = context.new_page()
        requested = page.main_frame
        page.set_default_timeout(2500)
        page.on("pageerror", lambda _: blocked.add("script"))
        page.on("console", lambda m: blocked.add("script") if m.type == "error" else None)
        page.on("download", lambda _: blocked.add("download"))
        def guard_popup(p):
            if p is not page:
                blocked.add("popup")
        context.on("page", guard_popup)
        page.goto(URL, wait_until="load", timeout=8000)
        expect(page.locator("body > :not(script,style,link,meta)").first).to_be_visible()
        png = page.screenshot(type="png", animations="disabled", scale="css", timeout=5000)
        require(png.startswith(b"\x89PNG\r\n\x1a\n") and struct.unpack(">II", png[16:24]) == (width, height))
        if mode != "tablet":
            result[mode] = base64.b64encode(png).decode("ascii")
        result["checks"] += 1
        reason = "Αστοχία διάταξης ή προσβασιμότητας στην αρχική οθόνη."
        session = context.new_cdp_session(page)
        audit(session, axe, width)
        result["checks"] += 1
        pending = None
        for n, step in enumerate(steps, 1):
            reason = f"Αστοχία στο βήμα {n}."
            action = step["action"]
            # The first text assertion following a command is its observable result.
            # Fill may prepare a command. Reload and second-tab are persistence reads.
            if action in ("click", "keyboard", "fill"):
                following = next((s for s in steps[n:] if s["action"] != "visible"), None)
                if following and following["action"] == "text":
                    target = page.get_by_test_id(following["id"])
                    before = target.inner_text() if target.is_visible() else None
                    pending = (following["id"], before)
                else:
                    require(action == "fill" and following and following["action"] in ("fill", "click", "keyboard"))
            if action in ("reload", "second-tab"):
                served = False
                if action == "second-tab":
                    context.remove_listener("page", guard_popup)
                    page = context.new_page()
                    context.on("page", guard_popup)
                    page.set_default_timeout(2500)
                    page.on("pageerror", lambda _: blocked.add("script"))
                    page.on("console", lambda m: blocked.add("script") if m.type == "error" else None)
                    page.on("download", lambda _: blocked.add("download"))
                    requested = page.main_frame
                    session = context.new_cdp_session(page)
                    page.goto(URL, wait_until="load", timeout=8000)
                else:
                    page.reload(wait_until="load", timeout=8000)
                require(served)
                expect(page.get_by_test_id(step["id"])).to_be_visible()
            elif action == "benefit":
                target = page.get_by_test_id(step["id"])
                try:
                    expect(target).to_be_visible(timeout=1400)
                    expect(target).to_have_text(step["value"], use_inner_text=True, timeout=1400)
                except AssertionError:
                    pass  # Optional benefit only. A missing bonus cannot disqualify an eligible build.
                else:
                    result["benefit"] += 1
            else:
                interact(page, step, mobile)
                if action == "text" and pending:
                    key, before = pending
                    reason = f"Αμετάβλητο αποτέλεσμα στο βήμα {n}."
                    after = normalized(page.get_by_test_id(key).inner_text())
                    require(key == step["id"] and after and after == normalized(step["value"])
                            and (before is None or normalized(before) != after))
                    pending = None
            result["checks"] += 1
        if steps:
            reason = "Αστοχία διάταξης ή προσβασιμότητας μετά τις ενέργειες."
            audit(session, axe, width)
            result["checks"] += 1
        reason = "Μη εγκεκριμένη πλοήγηση ή σφάλμα εφαρμογής."
        require(served and page.url.split("#")[0] == URL and len(page.frames) == 1)
        require(not blocked)
        result["checks"] += 1
        reason = ""
    except Exception:
        pass
    finally:
        context.close()
    return "Αποκλεισμένο αίτημα ή σφάλμα εφαρμογής." if blocked else reason


def run(line):
    result = dict(ok=False, passed=False, hash="", checks=0, benefit=0, desktop="", mobile="",
                  reason="Μη έγκυρο πακέτο, αποτύπωμα ή σύνολο ελέγχων.")
    try:
        result["hash"], steps, html = validate(line)
        result["reason"] = "Ο ελεγκτής δεν είναι διαθέσιμος σε απομονωμένο περιβάλλον."
        require(os.geteuid() != 0 and all(name == "lo" for _, name in socket.if_nameindex()))
        axe = (Path(os.environ["TOOL_NODE_MODULES"]) / "axe-core/axe.min.js").read_text("utf8")
        expect.set_options(timeout=2500)
        failures = []
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True, timeout=10000,
                                         args=["--host-resolver-rules=MAP * ~NOTFOUND"])
            for view in SIZES:
                reason = inspect(browser, view, html, steps, axe, result)
                if reason:
                    failures.append({"mobile":"Κινητό","desktop":"Υπολογιστής","tablet":"Tablet"}[view] + " · " + reason)
            browser.close()
        result.update(ok=True, passed=not failures, reason=" ".join(failures))
    except Exception:
        pass
    encoded = json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode() + b"\n"
    if len(encoded) > LIMIT:
        result.update(ok=False, passed=False, desktop="", mobile="", reason="Υπέρβαση μεγέθους αποτελέσματος.")
        encoded = json.dumps(result).encode() + b"\n"
    return encoded


if __name__ == "__main__":
    sys.stdout.buffer.write(run(sys.stdin.buffer.readline(12_000_001)))
