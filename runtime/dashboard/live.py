"""Read-only local-test acceptance check. Supply the owner key on stdin, never as an argument."""
import hashlib
import io
import re
import sys
import tempfile
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright


ORIGIN = "http://127.0.0.1:39270"
ROOT = Path.home() / "work/bcoders"
AXE = ROOT / "r02/tools/node_modules/axe-core/axe.min.js"
SCREEN = ROOT / "r27/live-ui.png"
HEADERS = {"Origin": ORIGIN, "X-Bcoders": "owner", "Content-Type": "application/json"}


def check(ok, label):
    if not ok:
        raise ValueError(label)


def authorize(api):
    url = ORIGIN + "/api/"
    check(api.get(url + "state", max_redirects=0).status == 401, "anonymous state")
    # No operational command, identifier or version is sent, even in the negative cases.
    for headers in ({**HEADERS, "Origin": "http://127.0.0.1:39271"},
                    {"Origin": ORIGIN, "Content-Type": "application/json"},
                    {**HEADERS, "Content-Type": "text/plain"}):
        response = api.post(url + "command", headers=headers, data="{}", max_redirects=0)
        check(response.status == 403, "POST origin, custom header or MIME check")
    print("PASS anonymous GET 401, invalid POST origin/header/MIME 403", flush=True)
    key = sys.stdin.readline().strip()
    check(re.fullmatch("[0-9a-f]{64}", key), "owner key input")
    response = api.post(url + "login", headers=HEADERS, data={"key": key}, max_redirects=0)
    del key
    check(response.status == 200, "loopback sign-in")
    check(api.post(url + "command", headers=HEADERS, data="{}", max_redirects=0).status == 400,
          "empty command envelope")
    check(api.get(url + "state", headers={"Origin": "http://127.0.0.1:39271"}, max_redirects=0).status == 403,
          "cross-origin state")
    print("PASS sign-in, empty envelope 400, cross-origin GET 403", flush=True)


def read_state(api):
    response = api.get(ORIGIN + "/api/state", max_redirects=0)
    check(response.status == 200 and response.headers.get("cache-control") == "no-store", "private state")
    state = response.json()
    check(state["profile"] == "local-test" and state["ai"]["allowed"] is False, "local-test guard")
    check(len(state["roles"]) == 51, "role catalog")
    return state


def delivery(page, job):
    project = job["id"]
    check(re.fullmatch(r"p-[0-9a-f-]{36}", project), "delivery identifier")
    button = page.get_by_role("button", name=re.compile(re.escape(project)))
    button.press("Enter")
    article = page.get_by_role("article")
    expect(article).to_be_focused()
    expect(article).to_contain_text(job["receipt"])
    expect(article).to_contain_text("Επιβεβαιωμένη")
    link = article.get_by_role("link", name="Λήψη ιδιωτικής παράδοσης")
    path = "/api/delivery/" + project
    expect(link).to_have_attribute("href", path)
    with page.expect_download() as downloaded:
        link.click()
    file = downloaded.value
    check(file.suggested_filename == project + ".zip", "attachment name")
    payload = file.path().read_bytes()
    file.delete()
    repeat = page.context.request.get(ORIGIN + path, max_redirects=0)
    check(repeat.status == 200 and repeat.headers["content-type"] == "application/zip", "zip response")
    check(payload == repeat.body(), "second read mismatch")
    with ZipFile(io.BytesIO(payload)) as archive:
        names = archive.namelist()
        check(len(names) < 2048 and len(names) == len(set(names)), "duplicate or too many members")
        check(sum(m.file_size for m in archive.infolist()) < 40_000_000, "archive size")
        check(all(not PurePosixPath(n).is_absolute() and ".." not in PurePosixPath(n).parts and "\\" not in n
                  for n in names), "archive paths")
        entry = "server.mjs" if job["fixture"] == "hotel-full" else "index.html"
        check({"START.txt", "package-lock.json", "app/studio/Studio.tsx", "out/index.html", entry} <= set(names),
              "delivery files")
        check(archive.testzip() is None, "archive CRC")
    article.get_by_role("button", name=re.compile("Επιστροφή")).press("Enter")
    expect(button).to_be_focused()
    print("PASS", job["fixture"], "zip bytes", len(payload), "sha256", hashlib.sha256(payload).hexdigest(), flush=True)


def audit(page, size):
    check(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "horizontal overflow")
    check(page.evaluate("""[...document.querySelectorAll('button, input, select, summary, a')].every(e =>
          !e.getClientRects().length || e.offsetHeight >= 44)"""), "target size")
    violations = page.evaluate("async () => (await axe.run(document)).violations.map(v => v.id)")
    check(not violations, "axe " + ",".join(violations))
    print("PASS", size, "px, visible controls, layout and axe", flush=True)


def run(browser):
    context = browser.new_context(viewport={"width": 1440, "height": 960}, service_workers="block")
    context.set_default_timeout(6000)
    errors = []

    def local_only(route):
        request = route.request
        if request.method == "GET" and request.url.startswith(ORIGIN + "/"):
            return route.continue_()
        errors.append("unexpected request")
        return route.abort()

    context.route("**/*", local_only)
    page = context.new_page()
    page.on("pageerror", lambda _: errors.append("page error"))
    page.goto(ORIGIN)
    expect(page.get_by_label("Κλειδί ιδιοκτήτη")).to_be_visible()
    authorize(context.request)
    before = read_state(context.request)
    print("PASS state, revision", str(before["revision"])[:12], "jobs", len(before["jobs"]), flush=True)
    done = [j for j in before["jobs"] if j["status"] == "done" and j["receipt"]
            and j["fixture"] in ("hotel", "hotel-full")]
    check({j["fixture"] for j in done} == {"hotel", "hotel-full"}, "both accepted fixtures")
    page.reload()
    expect(page.get_by_text("local-test · Προσομοίωση AI", exact=True)).to_be_visible()
    expect(page.get_by_role("article")).to_be_visible()
    expect(page.get_by_label("Κλειδί ιδιοκτήτη")).to_have_count(0)
    if all(job["profile"] == "local-test" and job["fixture"] in ("hotel", "hotel-full") for job in before["jobs"]):
        check(not re.search(r"\b[a-f0-9]{64}\b", page.locator("body").inner_text()), "screenshot redaction")
        with tempfile.NamedTemporaryFile(dir=SCREEN.parent, delete=False) as image:
            image.write(page.screenshot())
        Path(image.name).replace(SCREEN)
        print("PASS private synthetic screenshot", flush=True)
    for job in done:
        delivery(page, job)
    page.add_init_script(path=AXE)
    page.reload()
    expect(page.get_by_role("article")).to_be_visible()
    page.keyboard.press("Tab")
    current = page.get_by_role("button", name="Εργασίες", exact=True)
    expect(current).to_be_focused()
    check(current.evaluate("e => parseFloat(getComputedStyle(e).outlineWidth)>0"), "visible focus")
    for width in (1440, 768, 390, 320):
        page.set_viewport_size({"width": width, "height": 900})
        audit(page, width)
    page.get_by_role("button", name="Ειδικότητες (8)").press("Enter")
    expect(page.get_by_role("region", name="Ειδικότητες νέων έργων")).to_be_visible()
    audit(page, 320)
    page.get_by_role("button", name="Ιστορικοί ρόλοι (51)").press("Enter")
    expect(page.get_by_role("status")).to_contain_text("51 από 51")
    audit(page, 320)
    after = read_state(context.request)
    for field in ("version", "paused", "profile"):
        check(before[field] == after[field], "state changed during inspection")
    check([job["receipt"] for job in before["jobs"]] == [job["receipt"] for job in after["jobs"]],
          "receipts changed during inspection")
    check(not errors, "unexpected page error or external request")
    context.close()
    print("PASS keyboard, roles, unchanged version, pause and receipts")


if __name__ == "__main__":
    try:
        with sync_playwright() as pw:
            chromium = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
            run(chromium)
            chromium.close()
    except Exception as exc:
        # Never echo HTTP request details, headers or returned content on an error.
        tb = exc.__traceback__
        while tb.tb_next and tb.tb_next.tb_frame.f_code.co_filename == __file__:
            tb = tb.tb_next
        print("FAIL", type(exc).__name__, "line", tb.tb_lineno)
        sys.exit(1)
