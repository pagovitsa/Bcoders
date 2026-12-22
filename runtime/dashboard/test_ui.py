"""Offline component checks with synthetic API replies. No service or account required."""
import json
import re
import sys
from pathlib import Path
from uuid import UUID

from playwright.sync_api import expect, sync_playwright


ORIGIN = "http://127.0.0.1:19832"
STAMP = "2026-12-21T04:12:34Z"


def fixture():
    jobs = []
    for i, status in enumerate(("held", "running", "done", "cancelled", "queued", "failed")):
        jobs.append(dict(
            id=f"LAB-{i}", title=f"Έλεγχος έκδοσης {i}", kind="project", status=status,
            worker="Worker A", reviewer="QA B", step="Δοκιμή", reason="Αναμονή ελεγκτή" if i == 0 else "",
            receipt="a" * 64 if i in (0, 2) else None, updatedAt=STAMP,
            events=[dict(actor="GM", message="Δοκιμή <img src='x'>", at=STAMP)],
            generation=2, priority=4, profile="local-test", fixture="hotel", seconds=38,
            qa="Σε εξέλιξη", next="Επανέλεγχος", needsOwner=i == 0,
            actions=["review", "approve", "resume", "priority", "cancel"] if i == 0 else ["pause"] if i == 1 else [],
        ))
    return dict(
        version=3, profile="local-test", paused=False, healthy=True, heartbeat=STAMP, generatedAt=STAMP,
        demoGoals={"hotel": "Δίγλωσση επιλογή δωματίου και τιμή",
                   "hotel-full": "Δοκιμή κρατήσεων και ακύρωσης. Στο Pro προστίθεται μόνο δίγλωσση συμβουλή άφιξης."},
        metrics=dict(cpu=1.2, freeMiB=300, diskMiB=1500, backupAt=None, uptimeSeconds=3200, oldestSeconds=30,
                     gaps=1, workers=2, aiActive=False, deliveriesToday=1, failuresToday=1),
        daily="Δοκιμαστική αναφορά", jobs=jobs,
        specialties=[dict(id=i, name=f"Ειδικότητα {i}", available=i != 17, inRoute=i != 48)
                     for i in (1, 26, 17, 27, 29, 38, 36, 48)],
        roles=[dict(id=i, name="Σχεδιαστής" if i == 1 else f"Αναλυτής {i}", office="Προϊόν" if i == 1 else "Έρευνα",
                    reviewer=2 if i == 1 else 1) for i in range(1, 52)],
        ai=dict(allowed=False, reason="Εκκρεμεί σύνδεση", reasons=["AUTH_REQUIRED"],
                checkedAt=None, nextAt=None, auth=None,
                proOnly=False, otherAuthAttempted=None, paused=False),
    )


def layout(page, axe):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.evaluate("""[...document.querySelectorAll("button,input,select,summary,a")].every(e =>
        !e.getClientRects().length || e.offsetHeight >= 44)""")
    if page.evaluate("typeof axe === 'undefined'"):
        page.add_script_tag(path=str(axe))
    errors = page.evaluate("""async () => (await axe.run(document)).violations
        .map(v => [v.id,v.nodes.map(n => [n.target, n.failureSummary])])""")
    assert not errors, errors


def scenario(browser, html, axe, width):
    state, sent, errors = fixture(), [], []
    signed_in = False
    result = 200
    page = browser.new_page(viewport={"width": width, "height": 900}, offline=True)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(4000)

    def handle(route):
        nonlocal signed_in
        request = route.request
        path = request.url.removeprefix(ORIGIN)
        if path == "/":
            return route.fulfill(content_type="text/html; charset=utf-8", body=html)
        if path == "/favicon.ico":
            return route.fulfill(status=204)
        if path == "/api/state":
            return route.fulfill(json=state if signed_in else {}, status=200 if signed_in else 401)
        if path not in ("/api/login", "/api/command"):
            errors.append(path)
            return route.abort()
        assert request.method == "POST" and request.headers["x-bcoders"] == "owner"
        assert request.headers["content-type"] == "application/json"
        body = request.post_data_json
        if path == "/api/login":
            signed_in = body == {"key": "synthetic-only"}
            return route.fulfill(status=200 if signed_in else 401, json={})
        assert signed_in and body["version"] == state["version"]
        assert UUID(body["requestId"]).version == 4 and body["requestId"] not in [x["requestId"] for x in sent]
        sent.append(body)
        if result is None:
            return route.abort()
        if result == 200:
            state["version"] += 1
        return route.fulfill(status=result, json={})

    page.route("**/*", handle)
    page.goto(ORIGIN)
    secret = page.get_by_label("Κλειδί ιδιοκτήτη")
    secret.fill("invalid")
    secret.press("Enter")
    expect(page.get_by_text("Η σύνδεση απορρίφθηκε", exact=False)).to_be_visible()
    expect(secret).to_have_value("")
    secret.fill("synthetic-only")
    secret.press("Enter")
    article = page.get_by_role("article")
    expect(article).to_contain_text("Μη επιβεβαιωμένη")
    expect(article.get_by_role("link")).to_have_count(0)
    expect(page.locator(".overview").get_by_text("Εκκρεμεί σύνδεση", exact=True)).to_be_visible()
    assert "synthetic-only" not in page.content() and page.url == ORIGIN + "/"
    layout(page, axe)
    page.get_by_text("Σύνδεση Pro", exact=True).press("Enter")
    expect(page.get_by_text("AUTH_REQUIRED")).to_be_visible()
    page.get_by_text("Νέο αίτημα", exact=True).press("Enter")
    layout(page, axe)
    scenario_picker = page.get_by_role("combobox", name="Σενάριο")
    goal = page.get_by_role("textbox", name="Στόχος", exact=True)
    goal.fill("πρόσθεσε φίλτρο πρωινού")
    for fixture_name, expected in state["demoGoals"].items():
        scenario_picker.select_option(fixture_name)
        expect(goal).to_have_value(expected)
        expect(goal).not_to_be_editable()
        expect(page.get_by_text("Για διαφορετικό στόχο", exact=False)).to_be_visible()
        messages = []
        page.once("dialog", lambda dialog: (messages.append(dialog.message), dialog.dismiss()))
        page.get_by_role("button", name="Υποβολή στόχου").click()
        assert len(messages) == 1 and expected in messages[0] and "πρωινού" not in messages[0]
    scenario_picker.select_option("brief")
    expect(goal).to_have_value("πρόσθεσε φίλτρο πρωινού")
    assert not sent
    page.get_by_role("button", name=re.compile("LAB-2")).press("Enter")
    expect(article).to_be_focused()
    expect(article.get_by_role("link")).to_have_attribute("href", "/api/delivery/LAB-2")
    page.get_by_role("button", name=re.compile("Επιστροφή")).press("Enter")
    expect(page.get_by_role("button", name=re.compile("LAB-2"))).to_be_focused()
    page.get_by_role("button", name="Ειδικότητες (8)").press("Enter")
    team = page.get_by_role("region", name="Ειδικότητες νέων έργων")
    expect(team.get_by_text("Ανενεργή", exact=True)).to_have_count(1)
    expect(team.get_by_text("Διαθέσιμη", exact=True)).to_have_count(7)
    expect(team.get_by_text("Τεχνικό ID 17")).to_be_visible()
    expect(team.get_by_text("Εκτός διαδικασίας Α/Ζ")).to_be_visible()
    layout(page, axe)
    page.get_by_role("button", name="Ιστορικοί ρόλοι (51)").press("Enter")
    page.get_by_role("searchbox", name="Αναζήτηση ρόλου").fill("ΣΧΕΔΙΑΣΤΗΣ")
    expect(page.get_by_role("status")).to_contain_text("1 από 51")
    page.get_by_role("combobox").select_option(label="Έρευνα")
    expect(page.get_by_role("status")).to_have_text("Δεν βρέθηκαν ρόλοι.")
    layout(page, axe)
    page.get_by_role("button", name="Εργασίες", exact=True).press("Enter")
    refresh = page.get_by_role("button", name="Ανανέωση", exact=True)
    pause = page.get_by_role("button", name="Γενική παύση", exact=True)
    page.once("dialog", lambda dialog: dialog.dismiss())
    pause.click()
    assert not sent
    page.on("dialog", lambda dialog: dialog.accept())
    page.get_by_text("Νέο αίτημα", exact=True).click()
    goal.fill("   ")
    page.get_by_role("button", name="Υποβολή στόχου").click()
    assert not sent
    goal.fill("Μόνο συνθετικό αίτημα")
    page.get_by_role("button", name="Υποβολή στόχου").evaluate("b=>{b.click(); b.click()}")
    expect(page.get_by_text("Έκδοση 4 ·", exact=False)).to_be_visible()
    assert len(sent) == 1 and sent[0]["action"] == "submit" and sent[0]["project"] == "all"
    article.get_by_role("combobox").select_option("9")
    article.get_by_role("button", name="Αλλαγή προτεραιότητας").click()
    expect(page.get_by_text("Έκδοση 5 ·", exact=False)).to_be_visible()
    assert sent[-1]["priority"] == 9 and sent[-1]["project"] == "LAB-0"
    result = 409
    article.get_by_role("button", name="Έγκριση", exact=True).click()
    expect(page.get_by_text("Η έκδοση άλλαξε", exact=False)).to_be_visible()
    expect(pause).to_be_disabled()
    state["version"] += 1
    state["ai"].update(reason="Παύση από τον πάροχο", reasons=["QUOTA_HOLD"])
    refresh.click()
    expect(page.get_by_text("Παύση από τον πάροχο", exact=True)).to_be_visible()
    expect(page.locator("meter")).to_have_count(0)
    result = None
    pause.click()
    expect(page.get_by_text("Άγνωστη έκβαση", exact=False)).to_be_visible()
    expect(pause).to_be_disabled()
    assert len(sent) == 4 and sent[-1]["version"] == 6 and sent[-1]["action"] == "pause"
    result = 200
    state["paused"] = True
    refresh.click()
    page.get_by_text("Νέο αίτημα", exact=True).click()
    expect(page.get_by_role("button", name="Υποβολή στόχου")).to_be_disabled()
    state["paused"] = False
    state["ai"]["paused"] = True
    page.get_by_role("button", name="Γενική επανέναρξη").click()
    expect(page.get_by_text("Έκδοση 7 ·", exact=False)).to_be_visible()
    assert sent[-1]["action"] == "resume" and sent[-1]["project"] == "all"
    state["ai"]["paused"] = False
    page.get_by_role("button", name="Επανέλεγχος και επανέναρξη AI").click()
    expect(page.get_by_text("Έκδοση 8 ·", exact=False)).to_be_visible()
    assert sent[-1]["action"] == "pro-resume"
    state["ai"]["paused"] = True
    page.get_by_role("button", name="Παύση AI", exact=True).click()
    expect(page.get_by_text("Έκδοση 9 ·", exact=False)).to_be_visible()
    assert sent[-1]["action"] == "pro-pause"
    result = 401
    article.get_by_role("button", name="Επανεξέταση").click()
    expect(secret).to_be_visible()
    expect(article).to_have_count(0)
    assert sent[-1]["action"] == "review"
    state["version"] = -1
    secret.fill("synthetic-only")
    secret.press("Enter")
    expect(page.get_by_text("Δεν ήταν δυνατή", exact=False)).to_be_visible()
    expect(pause).to_have_count(0)
    assert not errors, errors
    page.close()
    print(width, "px · owner controls, version conflict, interrupted reply, keyboard and axe passed")


def offline_copy(browser, document):
    page = browser.new_page(offline=True)
    calls = []
    page.on("request", lambda request: calls.append(request.url))
    data = fixture()
    data["jobs"][0]["title"] = "</script><img src=x>"
    for raw in (json.dumps(data).replace("<", "\\u003c"), "{invalid"):
        page.set_content(document.replace("<body>", f'<body><script type="application/json" id="snapshot">{raw}</script>'))
        if raw == "{invalid":
            expect(page.get_by_text("Δεν ήταν δυνατή", exact=False)).to_be_visible()
        else:
            expect(page.get_by_role("article")).to_contain_text(data["jobs"][0]["title"])
            expect(page.locator(".overview").get_by_text("Άγνωστο", exact=True)).to_have_count(1)
            expect(page.locator("meter")).to_have_count(0)
        expect(page.get_by_role("button", name="Γενική παύση")).to_have_count(0)
        expect(page.get_by_role("link")).to_have_count(0)
    assert not calls, calls
    page.close()
    print("read-only export and malformed snapshot passed")


if __name__ == "__main__":
    if not __debug__ or len(sys.argv) != 3:
        sys.exit("python -B test_ui.py index.html axe.min.js")
    document = Path(sys.argv[1]).read_text()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        for size in (320, 390, 768, 1024, 1440):
            scenario(chromium, document, Path(sys.argv[2]), size)
        offline_copy(chromium, document)
        chromium.close()
