"""D043 blind task probes. Run inside the isolated pair lab against a loopback BASE."""
import argparse
import json
import os
import re
import sys
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
from time import monotonic

sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright


KEYS = {"repair": "office-cc1db05e-d146-4a05-9dcf-1573473d4c47:repairs:v1",
        "library": "municipal-library:office-979050be:v1"}
CASES = ("typical", "long_touch", "empty", "no_match", "boundary", "stale")
VIEWPORT = {"width": 320, "height": 640}


def fixture(repair, case):
    """Expected states are independent of the product's reducer."""
    suffix = "Ζ" * 82 if case == "long_touch" else ""
    if repair:
        state = {"parts": 2, "jobs": [
            {"id": 1, "device": "Δέκτης Β17", "tech": "Σία", "status": "working"},
            {"id": 2, "device": "Δέκτης Β71" + suffix, "tech": "Άλκη" + suffix,
             "status": "working" if case in ("long_touch", "boundary") else "open"},
            {"id": 3, "device": "Δέκτης Α71", "tech": "Πάνος", "status": "open"}]}
        if case == "boundary":
            state["parts"] = 0
            state["jobs"][0]["status"] = state["jobs"][2]["status"] = "done"
        query = "ΔΕΚΤΗΣ Β71"
    else:
        state = {"books": [
            {"id": 1, "title": "Νήσος 81", "borrower": "Νία", "queue": ["Εύη"]},
            {"id": 2, "title": "Νήσος 18" + suffix, "borrower": "Ιώ" + suffix,
             "queue": [] if case == "boundary" else ["Ζωή" + suffix, "Αριάδνη"]},
            {"id": 3, "title": "Πόλη 18", "borrower": None, "queue": []}]}
        query = "ΝΗΣΟΣ 18"
    if case == "empty":
        state["jobs" if repair else "books"] = []
    after = deepcopy(state)
    if case in ("empty", "no_match"):
        return state, after, "ανύπαρκτο", None
    if repair:
        if case == "stale":
            after["jobs"][0]["status"] = "done"
            after["parts"] = 1
        elif case == "long_touch":
            after["jobs"][1]["status"] = "done"
            after["parts"] = 1
        elif case == "typical":
            after["jobs"][1]["status"] = "working"
        action = "start" if state["jobs"][1]["status"] == "open" else "finish"
    else:
        # A concurrent return already promoted the first member in the stale case.
        book = after["books"][1]
        book["borrower"] = book["queue"].pop(0) if book["queue"] else None
        action = "return"
    return state, after, query, action


def check_row(page, row, state):
    if "jobs" in state:
        job = state["jobs"][1]
        status = {"open": "Ανοιχτή", "working": "Σε εξέλιξη", "done": "Έτοιμη"}
        expect(row.get_by_text(status[job["status"]], exact=True)).to_be_visible()
        expect(row).to_contain_text(job["tech"], use_inner_text=True)
        expect(page.locator("#parts")).to_have_text(str(state["parts"]))
        name = job["device"]
    else:
        book = state["books"][1]
        status = "Σε δανεισμό" if book["borrower"] else "Διαθέσιμο"
        expect(row.get_by_text(status, exact=True)).to_be_visible()
        if book["borrower"]:
            expect(row.get_by_text(book["borrower"], exact=True)).to_be_visible()
            queue = row.locator("ol li")
            expect(queue).to_have_count(len(book["queue"]))
            for index, person in enumerate(book["queue"]):
                expect(queue.nth(index)).to_be_visible()
                expect(queue.nth(index)).to_contain_text(person, use_inner_text=True)
        name = book["title"]
    expect(row.get_by_role("heading", name=name, exact=True)).to_be_visible()


def reach(page, control, result, *, search=False):
    """Count real Tab stops and at most one explicit, keyboard-reached search jump."""
    expect(control).to_be_visible()
    if result["input"] == "touch":
        control.tap()
        result["steps"] += 1
        return
    if search:
        label = re.compile("αναζ[ήη]τηση", re.I)
        shortcut = page.locator('a[href="#search"]:focus, button[aria-controls="search"]:focus').and_(
            page.get_by_role("link", name=label).or_(page.get_by_role("button", name=label)))
    for _ in range(24):
        if control.evaluate("el => el === document.activeElement"):
            expect(control).to_be_in_viewport()
            return
        page.keyboard.press("Tab")
        result["tabs"] += 1
        result["steps"] += 1
        if search and shortcut.is_visible() and shortcut.is_enabled() and label.search(shortcut.inner_text()):
            expect(shortcut).to_be_in_viewport()
            page.keyboard.press("Enter")
            result["steps"] += 1
            result["search_jump"] = True
            expect(control).to_be_focused()
            expect(control).to_be_visible()
            expect(control).to_be_in_viewport()
            return
    raise AssertionError("unreachable by Tab")


def activate(page, button, result):
    expect(button).to_be_enabled()
    reach(page, button, result)
    if result["input"] == "keyboard":
        page.keyboard.press("Enter")
        result["steps"] += 1


def conflicting_write(page, key, after, button, result):
    # Queue the actual click behind a second tab's lock. Release only once pending.
    other = page.context.new_page()
    other.goto(page.url)
    expect(other.locator("main[data-ready=true]")).to_be_visible()
    other.evaluate("""key => {
        navigator.locks.request(key, () => new Promise(release => {
            window.finishWrite = release
        }))
    }""", key)
    other.wait_for_function("() => typeof window.finishWrite === 'function'")
    page.bring_to_front()
    activate(page, button, result)
    page.wait_for_function("async key => (await navigator.locks.query()).pending.some(l => l.name === key)", arg=key)
    other.evaluate("([key, state]) => localStorage.setItem(key, JSON.stringify(state))", [key, after])
    # Chromium may propagate storage between renderers after the lock is released.
    page.wait_for_function("([key, state]) => localStorage.getItem(key) === JSON.stringify(state)", arg=[key, after])
    other.evaluate("() => window.finishWrite()")
    expect(page.get_by_role("alert").filter(has_text="Άλλαξαν τα δεδομένα")).to_be_visible()
    other.close()


def fits(page):
    assert page.evaluate("innerWidth === 320 && document.documentElement.scrollWidth <= 320"), "overflow"


def below_fold(control):
    return control.evaluate("el => Math.max(0, Math.ceil(el.getBoundingClientRect().bottom - innerHeight))")


def task(page, key, before, after, query, action, result):
    case = result["name"]
    repair = "jobs" in before
    prefix = "job-" if repair else "book-"
    row = page.get_by_test_id(prefix + "2")
    rows = page.locator(f'[data-testid^="{prefix}"]')
    search = page.get_by_role("searchbox", name=re.compile("Αναζήτηση"))
    result["phase"] = "initial"
    fits(page)
    expect(rows).to_have_count(0 if case == "empty" else 3)
    if case == "empty":
        expect(page.get_by_role("heading", name=re.compile("ελεύθερος|κενή"))).to_be_visible()
        return
    result["phase"] = "search"
    result["search_below_px"] = below_fold(search)
    reach(page, search, result, search=True)
    expect(search).to_be_focused()
    page.keyboard.insert_text(query)
    result["steps"] += 1
    if case == "no_match":
        expect(rows).to_have_count(0)
        expect(page.get_by_role("heading", name=re.compile("Δεν βρέθηκε"))).to_be_visible()
        fits(page)
        activate(page, page.get_by_role("button", name="Καθαρισμός αναζήτησης"), result)
        expect(search).to_be_focused()
        expect(search).to_have_value("")
        expect(rows).to_have_count(3)
        check_row(page, row, before)
        return
    result["phase"] = "identify"
    expect(rows).to_have_count(1)
    check_row(page, row, before)
    fits(page)
    button = row.get_by_test_id(action)
    result["phase"] = "action"
    no_stock = repair and case == "boundary"
    if no_stock and (not button.is_visible() or button.is_disabled()):
        return
    label = {"start": "Έναρξη", "finish": "Ολοκλήρωση", "return": "Επιστροφή"}[action]
    expect(button).to_have_accessible_name(re.compile(label, re.I))
    result["action_below_px"] = below_fold(button)
    if case == "stale":
        conflicting_write(page, key, after, button, result)
    else:
        activate(page, button, result)
        if no_stock:
            expect(page.get_by_role("alert").filter(has_text="ανταλλακτικά")).to_be_visible()
        else:
            expect(row if repair else row.get_by_test_id("member")).to_be_focused()
    result["phase"] = "outcome"
    check_row(page, row, after)


def run(browser, base, project, case):
    key = KEYS[project]
    before, after, query, action = fixture(project == "repair", case)
    storage = {"origins": [{"origin": base, "localStorage": [{"name": key, "value": json.dumps(before)}]}]}
    touch = case == "long_touch"
    result = dict(name=case, input="touch" if touch else "keyboard", steps=0, tabs=0, search_jump=False,
                  ok=False, error=None, phase="setup", duration_ms=None)
    errors = []
    context = browser.new_context(viewport=VIEWPORT, is_mobile=touch, has_touch=touch,
                                  storage_state=storage, service_workers="block")
    context.set_default_timeout(4000)

    def local_only(route):
        if route.request.url.startswith(base + "/"):
            route.continue_()
        else:
            errors.append("off-origin request")
            route.abort()

    context.route("**/*", local_only)
    context.on("weberror", lambda _: errors.append("page error"))
    started = None
    try:
        page = context.new_page()
        response = page.goto(base)
        assert response and response.ok, "initial response"
        ready = page.locator("main[data-ready=true]")
        expect(ready).to_be_visible()
        started = monotonic()
        task(page, key, before, after, query, action, result)
        result["duration_ms"] = round((monotonic() - started) * 1000)
        fits(page)
        result["phase"] = "persistence"
        read = "key => JSON.parse(localStorage.getItem(key))"
        assert page.evaluate(read, key) == after, "wrong persisted state"
        page.reload()
        expect(ready).to_be_visible()
        if action:
            check_row(page, page.get_by_test_id("job-2" if project == "repair" else "book-2"), after)
        assert page.evaluate(read, key) == after, "changed on reload"
        fits(page)
        assert not errors, errors
        result.update(ok=True, phase="complete")
    except Exception as error:
        if started and result["duration_ms"] is None:
            result["duration_ms"] = round((monotonic() - started) * 1000)
        result["error"] = type(error).__name__ + " " + str(error).split("\n")[0][:140]
    finally:
        context.close()
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("project", choices=KEYS)
    parser.add_argument("--baseline", type=Path)
    args = parser.parse_args()
    base = os.environ["BASE"].rstrip("/")
    if not re.fullmatch(r"http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}", base):
        raise ValueError("isolated loopback origin required")
    protocol = sha256(Path(__file__).read_bytes()).hexdigest()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        try:
            cases = [run(browser, base, args.project, case) for case in CASES]
        finally:
            browser.close()
    completed = sum(case["ok"] for case in cases)
    report = dict(project=args.project, protocol=protocol, viewport=VIEWPORT, cases=cases,
                  completed=completed, attempts=len(cases), critical_failures=len(cases) - completed)
    if args.baseline:
        baseline = json.loads(args.baseline.read_text(encoding="utf-8"))
        if (baseline["project"] != args.project or baseline["protocol"] != protocol
                or [c["name"] for c in baseline["cases"]] != list(CASES)):
            raise ValueError("different experiment")
        report["delta_completed"] = completed - sum(c["ok"] for c in baseline["cases"])
        for case, ref in zip(cases, baseline["cases"]):
            case["delta_steps"] = case["steps"] - ref["steps"] if case["ok"] and ref["ok"] else None
    print(json.dumps(report, ensure_ascii=False))
    return int(completed < len(cases))


if __name__ == "__main__":
    sys.exit(main())
