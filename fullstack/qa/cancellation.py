"""Case 12. Independent cancellation, isolation and resale on a migrated database."""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from first import BASE, Client, booking, expect, leg, mobile, staff, sync_playwright
from second import available, lookup, parallel


def main():
    a, b = [Client().login("admin-" + tenant, os.environ["SEED_PASSWORD"]) for tenant in "ab"]
    driver = staff(a, "buspilot", "driver")
    legs = [leg(a, "Trip" + str(day), 1, driver, day) for day in (22, 23)]
    for admin, name in [(a, "seller"), (a, "reseller"), (b, "foreign")]:
        staff(admin, name)
    seller, reseller, foreign = [Client().login(n) for n in ("seller", "reseller", "foreign")]
    foreign_before = b.call("report")
    empty = available(a)
    full = {**empty, **dict.fromkeys(legs, 0)}
    assert all(empty[i] == 1 for i in legs)
    ticket = seller.call("bookings", booking(*legs))
    payload = {"code": ticket["code"]}
    missing = "A" * len(ticket["code"])
    assert missing != ticket["code"]
    assert foreign.call("vouchers?code=" + ticket["code"], expected=404) == foreign.call(
        "vouchers?code=" + missing, expected=404)
    assert foreign.call("cancel", payload, expected=404) == foreign.call(
        "cancel", {"code": missing}, expected=404)
    assert b.call("report") == foreign_before
    assert available(a) == full and lookup(reseller, ticket["code"]) == ticket
    reseller.call("bookings", booking(*legs), expected=409)

    replies = parallel([(client, "cancel", payload) for client in (seller, reseller)])
    cancelled = {**ticket, "status": "cancelled"}
    assert all(status == 200 and result == cancelled for status, result, _ in replies)
    foreign.call("cancel", payload, expected=404)
    assert available(a) == empty and lookup(seller, ticket["code"]) == cancelled
    replacement = reseller.call("bookings", booking(*legs))
    assert replacement["code"] != ticket["code"] and replacement["status"] == "confirmed"
    assert seller.call("cancel", payload) == cancelled
    foreign.call("cancel", {"code": replacement["code"]}, expected=404)
    seller.call("bookings", booking(*legs), expected=409)
    assert available(a) == full and lookup(seller, replacement["code"]) == replacement
    rows = [v for v in a.call("report")["vouchers"] if v["outboundId"] == legs[0]]
    assert len(rows) == 2 and sorted(r["status"] for r in rows) == ["cancelled", "confirmed"]
    assert b.call("report") == foreign_before

    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        page = mobile(browser, "seller", errors)
        for item in (cancelled, replacement):
            page.locator("#search input").fill(item["code"])
            page.locator("#search button").first.tap()
            expect(page.locator("#search [data-voucher]")).to_have_text(item["code"])
            expect(page.locator("#search [data-status]")).to_have_attribute("data-status", item["status"])
        # Same network error before dispatch and after a confirmed commit.
        dispatches = []
        def lose_reply(route):
            if dispatches:
                reply = route.fetch(max_retries=0, max_redirects=0)
                assert reply.status == 200
                reply.dispose()
                dispatches.append("committed")
            else:
                dispatches.append("unsent")
            route.abort("connectionreset")

        page.route(BASE + "/api/cancel", lose_reply)
        for expected in ("unsent", "committed"):
            assert page.evaluate("""async code => {
                try {
                    await fetch("/api/cancel", {method:"POST",
                        headers:{"Content-Type":"application/json"}, body:JSON.stringify({code})})
                    return false
                } catch { return true }
            }""", replacement["code"])
            assert dispatches[-1] == expected
            if expected == "unsent":
                assert lookup(reseller, replacement["code"]) == replacement
                assert available(a) == full
        assert lookup(seller, replacement["code"]) == {**replacement, "status": "cancelled"}
        page.reload()
        page.locator("#search input").fill(replacement["code"])
        page.locator("#search button").first.tap()
        expect(page.locator("#search [data-voucher]")).to_have_text(replacement["code"])
        expect(page.locator("#search [data-status]")).to_have_attribute("data-status", "cancelled")
        assert dispatches == ["unsent", "committed"]
        assert available(a) == empty and b.call("report") == foreign_before
        browser.close()
    assert not errors, errors
    print("PASS cancellation response body discarded, recovery by fresh lookup")
    print("PASS case12 simultaneous cancellation, tenant isolation, single resale and mobile lookup")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    main()
