"""Black-box acceptance against an isolated, local production build."""
import argparse
import base64
import os
import re
import sys

sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright


def fits(page, width):
    assert page.evaluate("""width => innerWidth === width &&
        document.documentElement.scrollWidth <= width""", width), f"overflow at {width}px"


def activate(button, width):
    expect(button).to_be_enabled()
    if width == 360:
        button.tap()
    else:
        button.press("Enter")


def try_invalid(button, width):
    # Invalid operations may be omitted, disabled or explicitly refused.
    if button.is_visible() and button.is_enabled():
        activate(button, width)


def search(page, query, target, other):
    field = page.locator("#search")
    field.fill(query)
    expect(target).to_be_visible()
    expect(other).to_be_hidden()
    field.fill("xyz-no-match")
    page.get_by_role("button", name="Καθαρισμός αναζήτησης").press("Enter")
    expect(field).to_be_focused()
    expect(other).to_be_visible()


def repair(page, width):
    device, tech, add = (page.locator("#" + key) for key in ("device", "tech", "add"))
    parts = page.locator("#parts")
    first, second, third = [page.get_by_test_id(f"job-{n}") for n in range(1, 4)]
    expect(parts).to_have_text("2")
    for name, person in [("   ", "Λένα"), ("Οθόνη", "   ")]:
        device.fill(name)
        tech.fill(person)
        try_invalid(add, width)
        expect(first).to_have_count(0)
    previous_notice = ""
    for row, name in [(first, "Οθόνη"), (second, "Κινητό"), (third, "Κάμερα")]:
        device.fill(name)
        tech.fill("Ιωάννα")
        activate(add, width)
        for value in (name, "Ιωάννα", "Ανοιχτή"):
            expect(row).to_contain_text(value)
        live = page.locator('[role="status"].sr-only')
        expect(live).not_to_have_text(previous_notice)
        previous_notice = live.inner_text()
    search(page, "Κινητό", second, first)
    try_invalid(first.get_by_test_id("finish"), width)
    expect(first).to_contain_text("Ανοιχτή")
    for row in (second, first, third):
        activate(row.get_by_test_id("start"), width)
        expect(row).to_contain_text("Σε εξέλιξη")
    expect(parts).to_have_text("2")
    activate(second.get_by_test_id("finish"), width)
    expect(second).to_contain_text("Έτοιμη")
    expect(second).to_be_focused()
    expect(parts).to_have_text("1")
    fits(page, width)
    page.reload()
    expect(second).to_contain_text("Έτοιμη")
    try_invalid(second.get_by_test_id("finish"), width)
    expect(parts).to_have_text("1")
    activate(first.get_by_test_id("finish"), width)
    expect(first).to_contain_text("Έτοιμη")
    expect(parts).to_have_text("0")
    try_invalid(third.get_by_test_id("finish"), width)
    expect(third).to_contain_text("Σε εξέλιξη")
    page.reload()
    expect(parts).to_have_text("0")
    expect(third).to_contain_text("Σε εξέλιξη")


def library(page, width):
    title, add = page.locator("#title"), page.locator("#add")
    first, book = page.get_by_test_id("book-1"), page.get_by_test_id("book-2")
    title.fill("   ")
    try_invalid(add, width)
    expect(first).to_have_count(0)
    for row, name in [(first, "Ιλιάδα"), (book, "Οδύσσεια")]:
        title.fill(name)
        activate(add, width)
        expect(row).to_contain_text(name)
        expect(row).to_contain_text("Διαθέσιμο")
    search(page, "Ιλιάδα", first, book)
    member = book.get_by_test_id("member")
    member.fill("   ")
    try_invalid(book.get_by_test_id("loan"), width)
    expect(book).to_contain_text("Διαθέσιμο")
    member.fill("Εύα")
    activate(book.get_by_test_id("loan"), width)
    expect(book).to_contain_text("Εύα")
    page.evaluate("() => { window.savedWrite = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw Error('full') } }")
    activate(book.get_by_test_id("return"), width)
    expect(book.get_by_role("alert")).to_be_visible()
    expect(member).to_have_attribute("aria-invalid", "false")
    page.evaluate("() => { Storage.prototype.setItem = window.savedWrite }")
    status = book.get_by_role("status")
    expect(status).to_have_count(1)
    reserve = book.get_by_test_id("reserve")
    for name, duplicate in [("Εύα", True), ("Νίκος", False), ("Νίκος", True), ("Άννα", False)]:
        member.fill(name)
        if duplicate:
            try_invalid(reserve, width)
        else:
            activate(reserve, width)
            expect(status).to_contain_text("Θέση 1." if name == "Νίκος" else "Θέση 2.")
        expect(book).to_contain_text(name)
    fits(page, width)
    page.reload()
    for name in ("Εύα", "Νίκος", "Άννα"):
        expect(book).to_contain_text(name)
    for previous, current in [("Εύα", "Νίκος"), ("Νίκος", "Άννα"), ("Άννα", "Διαθέσιμο")]:
        activate(book.get_by_test_id("return"), width)
        expect(book).not_to_contain_text(previous)
        expect(book.get_by_test_id("member")).to_be_focused()
        expect(book).to_contain_text(current)
        expect(first).to_contain_text("Διαθέσιμο")
    page.reload()
    expect(book).to_contain_text("Διαθέσιμο")


def tabs(context, page, base, workflow):
    other = context.new_page()
    other.goto(base)
    expect(other.locator("main[data-ready=true]")).to_be_visible()
    field = "#device" if workflow == repair else "#title"
    for tab, label in [(page, "Δείγμα Α"), (other, "Δείγμα Β")]:
        tab.locator(field).fill(label)
        if workflow == repair:
            tab.locator("#tech").fill("Άννα")
    page.locator("#add").evaluate("btn => { btn.click(); btn.click() }")
    expect(page.get_by_text("Δείγμα Α", exact=True).first).to_be_visible()
    other.locator("#add").click()
    expect(other.get_by_text("Δείγμα Β", exact=True).first).to_be_visible()
    page.reload()
    for label in ["Δείγμα Α", "Δείγμα Β"]:
        expect(page.get_by_text(label, exact=True)).to_have_count(1)
    other.close()
    broken = "{" if workflow == repair else '{"books":[{"id":2,"title":"X","queue":[],"borrower":null}]}'
    page.evaluate("x=>localStorage.setItem(localStorage.key(0),x)", broken)
    page.reload()
    expect(page.locator("main[data-ready=true]")).to_be_visible()
    page.locator(field).fill("Αλλαγή")
    if workflow == repair:
        page.locator("#tech").fill("Άννα")
    page.locator("#add").click()
    expect(page.get_by_role("alert").filter(has_text="Η εγγραφή ακυρώθηκε")).to_be_visible()
    assert page.evaluate("localStorage.getItem(localStorage.key(0))") == broken


def run(browser, base, workflow, width):
    mobile = width == 360
    context = browser.new_context(viewport={"width": width, "height": 780},
                                  has_touch=mobile, is_mobile=mobile, service_workers="block")
    errors = []

    def local_only(route):
        if route.request.url.startswith(base + "/"):
            route.continue_()
        else:
            errors.append("off-origin request")
            route.abort()

    context.route("**/*", local_only)
    context.set_default_timeout(5000)
    try:
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        response = page.goto(base)
        assert response and response.ok
        expect(page.locator("main[data-ready=true]")).to_be_visible()
        fits(page, width)
        workflow(page, width)
        fits(page, width)
        shot = page.screenshot(full_page=True, animations="disabled")
        print("PREVIEW", workflow.__name__, width, base64.b64encode(shot).decode())
        if width == 1280:
            tabs(context, page, base, workflow)
        assert not errors, errors
    finally:
        context.close()


def main():
    workflows = {"repair": repair, "library": library}
    parser = argparse.ArgumentParser()
    parser.add_argument("project", choices=workflows)
    project = parser.parse_args().project
    base = os.environ["BASE"].rstrip("/")
    if not re.fullmatch(r"http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}", base):
        raise ValueError("isolated loopback origin required")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        try:
            for width in (360, 1280):
                run(browser, base, workflows[project], width)
                print(f"PASS {project} {width}px")
        finally:
            browser.close()
    print("PASS")


if __name__ == "__main__":
    main()
