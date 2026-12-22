"""Run with Playwright, a local Next export and axe.min.js. No shared database."""
import argparse
import os
import re
import subprocess
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright


def midnight(page, origin, arrival, invalid):
    day = "2026-12-31"
    page.clock.install(time="2026-12-31T23:59:00Z")
    page.route("**/api/session", lambda route: route.fulfill(json={"token": "synthetic", "today": day}))
    room = {"id": "cove", "rate": 90, "capacity": 2, "nights": 2, "total": 180}
    page.route("**/api/availability", lambda route: route.fulfill(json={"rooms": [room]}))

    def bookings(route):
        assert route.request.method == "GET"
        route.fulfill(json={"bookings": [], "today": day, "nextDayMs": 60000 if day == "2026-12-31" else 86000000})

    page.route("**/api/bookings", bookings)
    page.goto(origin)
    field = page.get_by_test_id
    expect(field("book-cove")).to_be_enabled()
    field("arrival").fill(arrival)
    field("departure").fill("2027-01-05")
    expect(field("book-cove")).to_be_enabled()
    day = "2027-01-01"
    page.clock.fast_forward(120000)
    expect(field("arrival")).to_have_attribute("min", day)
    expect(field("arrival")).to_have_value(arrival)
    expect(field("departure")).to_have_value("2027-01-05")
    if invalid:
        expect(field("error")).to_contain_text("νέα ημερομηνία άφιξης")
        expect(field("arrival")).to_have_attribute("aria-invalid", "true")
        expect(field("departure")).to_have_attribute("aria-invalid", "false")
        expect(field("book-cove")).to_have_count(0)
        field("arrival").fill(day)
    expect(field("error")).to_have_count(0)
    expect(field("book-cove")).to_be_enabled()
    # A resumed tab must use the server day even when its own clock is behind.
    day = "2027-01-02"
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    expect(field("arrival")).to_have_attribute("min", day)
    field("reset").click()
    expect(field("arrival")).to_have_value("2027-01-03")
    page.context.close()


def exercise(browser, origin, private, axe, shots):
    failures = []

    def tab(width=1280, **options):
        context = browser.new_context(viewport={"width": width, "height": 900}, **options)

        def restrict(route):
            if route.request.url.startswith(origin + "/"):
                route.continue_()
            else:
                failures.append("unexpected network")
                route.abort()

        context.route("**/*", restrict)
        page = context.new_page()
        page.on("pageerror", lambda _: failures.append("page error"))
        return page

    def audit(page, name):
        if not page.evaluate("!!window.axe"):
            page.evaluate(axe.read_text(encoding="utf-8"))
        violations = page.evaluate("async () => (await axe.run()).violations.map(v => v.id)")
        assert not violations, (name, violations)
        if shots:
            page.screenshot(path=str(shots / (name + ".png")), full_page=True)

    midnight(tab(), origin, "2026-12-31", True)
    midnight(tab(), origin, "2027-01-03", False)
    print("PASS RV10 UTC · expired and future arrivals, focus and reset")
    page = tab()
    page.goto(origin)
    t = page.get_by_test_id
    expect(t("book-cove")).to_be_enabled()
    expect(t("total-cove")).to_have_text("180 EUR")
    expect(t("total-pine")).to_have_text("250 EUR")
    expect(t("total-terrace")).to_have_text("360 EUR")
    for width in [320, 390, 448, 449, 736, 737, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if width in (320, 768, 1440):
            audit(page, "guest-" + str(width))
    page.keyboard.press("Tab")
    expect(t("language")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_role("main")).to_have_attribute("lang", "en")
    page.keyboard.press("Tab")
    expect(page.get_by_label("Arrival", exact=True)).to_be_focused()
    arrival = t("arrival").input_value()
    t("departure").fill(arrival)
    expect(t("error")).to_be_visible()
    expect(t("results").locator("article")).to_have_count(0)
    audit(page, "invalid")
    end = (date.fromisoformat(arrival) + timedelta(days=4)).isoformat()
    t("departure").fill(end)
    t("guests").fill("6")
    expect(t("empty")).to_be_visible()
    t("guests").fill("3")
    t("sea").check()
    expect(t("results").locator("article")).to_have_count(1)
    expect(t("total-terrace")).to_have_text("720 EUR")
    t("language").click()
    expect(t("arrival")).to_have_value(arrival)
    expect(t("departure")).to_have_value(end)
    expect(t("guests")).to_have_value("3")
    expect(t("sea")).to_be_checked()
    t("reset").click()
    expect(t("book-cove")).to_be_enabled()

    # Capture a stale second guest before another guest claims the last room.
    other = tab(390)
    other.goto(origin)
    expect(other.get_by_test_id("book-cove")).to_be_enabled()
    t("book-cove").evaluate("button => { button.click(); button.click(); }")
    expect(t("bookings").locator(".stay")).to_have_count(1)
    expect(t("room-cove")).to_have_count(0)
    expect(page.locator("#bookings-heading")).to_be_focused()
    other.get_by_test_id("book-cove").click()
    expect(other.get_by_test_id("notice")).to_contain_text("ήδη")
    expect(other.get_by_test_id("bookings").locator(".stay")).to_have_count(0)
    expect(other.get_by_test_id("room-cove")).to_have_count(0)
    page.reload()
    expect(t("bookings").locator(".stay")).to_have_count(1)
    expect(t("room-cove")).to_have_count(0)
    audit(page, "confirmed")
    page.locator('[data-testid^="cancel-"]').click()
    expect(t("bookings")).to_contain_text("Ακυρώθηκε")
    expect(t("book-cove")).to_be_enabled()
    assert other.request.get(origin + "/admin").status == 401

    def never_arrived(route):
        if route.request.method == "POST":
            route.abort()
        else:
            route.continue_()

    page.route("**/api/bookings", never_arrived)
    t("book-pine").click()
    expect(t("notice")).to_contain_text("δεν επιβεβαιώθηκε")
    expect(t("book-pine")).to_be_enabled()
    expect(t("bookings").locator(".stay")).to_have_count(1)
    page.unroute("**/api/bookings", never_arrived)

    # Drop a real response after commit. Never repeat the write to recover it.
    committed = []

    def lose_reply(route):
        if route.request.method == "POST":
            committed.append(route.fetch().status)
            route.abort()
        else:
            route.continue_()

    page.route("**/api/bookings", lose_reply)
    t("book-pine").click()
    expect(t("notice")).to_contain_text("αποθηκευμένη εγγραφή")
    expect(t("room-pine")).to_have_count(0)
    expect(t("bookings").locator(".stay")).to_have_count(2)
    assert committed == [201]
    page.unroute("**/api/bookings", lose_reply)
    page.route("**/api/availability", lambda route: route.abort())
    t("refresh").click()
    expect(t("read-error")).to_be_visible()
    expect(t("results").locator("article")).to_have_count(0)
    page.unroute("**/api/availability")
    t("refresh").click()
    expect(t("book-cove")).to_be_enabled()
    expect(t("room-pine")).to_have_count(0)

    admin = tab(390, http_credentials={
        "username": "owner", "password": (private / "owner.key").read_text().strip(),
        "origin": origin,
    })
    admin.goto(origin + "/admin")
    expect(admin.locator("article")).to_have_count(2)
    audit(admin, "management")
    admin.get_by_role("link", name="English").click()
    expect(admin.get_by_role("heading", level=1)).to_contain_text("Management")
    admin.get_by_role("link", name="Ελληνικά").click()
    admin.get_by_role("button").click()
    expect(admin.get_by_text("Ακυρώθηκε", exact=True)).to_have_count(2)
    expect(admin.get_by_role("button")).to_have_count(0)
    t("refresh").click()
    expect(t("book-pine")).to_be_enabled()
    assert not failures, failures
    print("OK · Chromium · 9 πλάτη · 6 έλεγχοι axe · 2 επισκέπτες · ιδιωτική διαχείριση · χαμένη απόκριση")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("axe", type=Path)
    parser.add_argument("--shots", type=Path)
    args = parser.parse_args()
    assert (args.out / "index.html").is_file() and args.axe.is_file()
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="avlaki-browser-") as directory, sync_playwright() as pw:
        server = subprocess.Popen(
            ["node", str(Path(__file__).resolve().with_name("server.mjs"))],
            cwd=directory, env={"PATH": os.environ["PATH"], "PORT": "0", "OUT_DIR": str(args.out.resolve())},
            stdout=subprocess.PIPE, text=True,
        )
        try:
            origin = server.stdout.readline().strip().split(" ")[-1]
            assert re.fullmatch(r"http://127\.0\.0\.1:\d+", origin)
            browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
            try:
                exercise(browser, origin, Path(directory), args.axe, args.shots)
            finally:
                browser.close()
        finally:
            server.terminate()
            server.wait(timeout=10)


if __name__ == "__main__":
    main()
