"""Run after the V1 acceptance database is upgraded. No app imports or DB credentials."""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from pathlib import Path
from threading import Barrier
from time import monotonic, sleep
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parent))
from first import BASE, HOST, Client, booking, expect, leg, mobile, staff, sync_playwright


def parallel(cases, discard=False):
    """Measure overlap inside the server, not just between client thread starts."""
    gate = Barrier(len(cases), timeout=20)

    def send(case):
        client, endpoint, payload = case
        conn = HTTPConnection(HOST, timeout=40)
        try:
            headers = {"Content-Type": "application/json", "Origin": BASE, "Cookie": client.cookie}
            conn.connect()
            gate.wait()
            body = None if payload is None else json.dumps(payload)
            conn.request("GET" if body is None else "POST", "/api/" + endpoint, body, headers)
            response = conn.getresponse()
            interval = (int(response.headers["x-start-us"]), int(response.headers["x-end-us"]))
            data = None if discard else json.loads(response.read())
            return interval, (response.status, data, response.headers.get("x-cache"))
        finally:
            conn.close()

    with ThreadPoolExecutor(max_workers=len(cases)) as pool:
        intervals, results = zip(*pool.map(send, cases))
    assert all(start < end for start, end in intervals), intervals
    peak = max(sum(s <= start < e for s, e in intervals) for start, _ in intervals)
    assert peak >= 2, intervals
    print(cases[0][1], "peak overlapping handlers", peak, "/", len(cases))
    return results


def available(client):
    return {d["id"]: d["available"] for d in client.call("state")["departures"]}


def lookup(client, code):
    return client.call("vouchers?code=" + code)


def entries(report, key, code):
    return [item for item in report[key] if item["code"] == code]


def last_seat(admin, clerks, out, back, discard):
    before = admin.call("report?tenant=a")
    cases = [(c, "bookings", booking(out, back)) for c in clerks]
    results = parallel(cases, discard)
    statuses = [status for status, _, _ in results]
    assert sorted(statuses) == [200] + [409] * (len(cases) - 1), statuses
    after = admin.call("report?tenant=a")
    new, = [v for v in after["vouchers"] if v["outboundId"] == out]
    assert (new["seats"], new["returnId"]) == (1, back)
    if discard:
        winner, endpoint, payload = cases[statuses.index(200)]
        assert winner.call(endpoint, payload)["code"] == new["code"]
    else:
        assert results[statuses.index(200)][1]["code"] == new["code"]
    final = admin.call("report?tenant=a")
    for key in ("vouchers", "outbox"):
        assert len(final[key]) == len(after[key]) == len(before[key]) + 1
        assert len(entries(final, key, new["code"])) == 1
    free = available(admin)
    assert (free[out], free[back]) == (7, 0)
    print("PASS FS02 discarded response bodies and replay" if discard else "PASS FS01 last seat")


def shared(admins, agents, legs, counts):
    a, b = admins
    east, west = legs
    token = a.call("share", {"departureId": east[0], "partner": "b"})["token"]
    b.call("accept", {"departureId": west[0], "token": token})
    for agent, pair, count in zip(agents, legs, counts):
        agent.call("bookings", {**booking(*pair), "seats": count})
    cases = [(c, "bookings", booking(*pair)) for c, pair in zip(agents, legs)]
    results = parallel(cases)
    statuses = [r[0] for r in results]
    assert sorted(statuses) == [200, 409], statuses
    winner = statuses.index(200)
    loser = 1 - winner
    assert [available(c)[pair[0]] for c, pair in zip(agents, legs)] == [0, 0]
    agents[winner].call("cancel", {"code": results[winner][1]["code"]})
    assert [available(c)[pair[0]] for c, pair in zip(agents, legs)] == [1, 1]
    agents[loser].call("bookings", booking(*legs[loser]))
    for i, (admin, pair) in enumerate(zip(admins, legs)):
        rows = admin.call("state")["vouchers"]
        sold = sum(v["seats"] for v in rows if v["outboundId"] == pair[0] and v["status"] == "confirmed")
        assert sold == counts[i] + int(i == loser)
        assert available(admin)[pair[0]] == 0
    print("PASS FS03 shared seats", counts)


def live(a, b, clerk, other, pair):
    agents = [clerk, other, a]
    before = [c.call("state")["version"] for c in agents]
    private = ["version?tenant=a", "export?tenant=a", "report?tenant=a"]
    for path in private:
        other.call(path, expected=403)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        errors = []
        manager = browser.new_page()
        manager.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE + "/")
                      else route.abort())
        manager.goto(BASE)
        manager.locator("#login [name=username]").fill("admin-a")
        manager.locator("#login [name=password]").fill(os.environ["SEED_PASSWORD"])
        manager.locator("#login button").click()
        pages = [mobile(browser, name, errors) for name in ("desk0", "partner")] + [manager]
        for page, version in zip(pages, before):
            expect(page.locator("[data-version]")).to_have_attribute("data-version", str(version))
        code = clerk.call("bookings", booking(*pair))["code"]
        after = [c.call("state")["version"] for c in agents]
        assert after[0] == after[2] > before[0] and after[1] == before[1]
        for page, version in zip(pages, after):
            expect(page.locator("[data-version]")).to_have_attribute("data-version", str(version), timeout=12000)
        for endpoint in ("report", "export"):
            assert code in json.dumps(a.call(endpoint + "?tenant=a"))
            assert code not in json.dumps(b.call(endpoint + "?tenant=b"))
        browser.close()
        assert not errors, errors
    print("PASS FS04 private updates, reports and exports")


def reconnect(a, clerk, revoked_id, pair):
    before = clerk.call("state")["version"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        errors = []
        page = mobile(browser, "desk0", errors)
        expect(page.locator("[data-version]")).to_have_attribute("data-version", str(before))
        draft = page.locator("#bookings [name=seats]")
        draft.fill("3")
        page.context.set_offline(True)
        Client().login("desk1").call("bookings", booking(*pair))
        version = a.call("state")["version"]
        assert version > before
        page.context.set_offline(False)
        expect(page.locator("[data-version]")).to_have_attribute("data-version", str(version), timeout=12000)
        expect(draft).to_have_value("3")
        option = page.locator(f'#bookings [name=outboundId] option[value="{pair[0]}"]')
        expect(option).to_contain_text("7 διαθέσιμες")
        start = monotonic()
        a.call("revoke", dict(userId=revoked_id))
        clerk.call("bookings", booking(*pair), 401)
        expect(page.locator("#login")).to_be_visible(timeout=12000)
        assert monotonic() - start <= 12
        expect(draft).to_have_count(0)
        browser.close()
        assert not errors, errors
    print("PASS FS05 reconnect, draft and revocation")


def boarding(a, clerk, driver, driver_id, pair):
    code = clerk.call("bookings", booking(*pair))["code"]
    driver.call("board", dict(code=code, departureId=pair[1]), 404)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        errors = []
        page = mobile(browser, "pilot", errors)
        row = page.locator(f'[data-code="{code}"][data-departure="{pair[0]}"]')
        button = row.get_by_role("button", name="Επιβίβαση")
        for after in (False, True):
            def interrupt(route):
                if after:
                    assert route.fetch().status == 200
                route.abort("connectionreset")

            page.route(BASE + "/api/board", interrupt, times=1)
            with page.expect_event("requestfailed", predicate=lambda req: req.url == BASE + "/api/board"):
                button.tap()
            rows = entries(a.call("report?tenant=a"), "boardings", code)
            if not after:
                assert not rows and not lookup(clerk, code)["boarded"]
            page.reload()
        expect(row).to_contain_text("Επιβιβάστηκε")
        browser.close()
        assert not errors, errors
    item, = rows
    assert item["createdAt"] and (item["driverId"], item["departureId"]) == (driver_id, pair[0])
    driver.call("board", dict(code=code, departureId=pair[0]))
    assert entries(a.call("report?tenant=a"), "boardings", code) == rows
    print("PASS FS06 board cut before send and after commit, repeat and wrong assignment")


def payments(a, clerk, pair):
    code = clerk.call("holds", {**booking(*pair), "ttlSeconds": 300})["code"]
    notice = dict(code=code, transactionId=str(uuid4()))
    results = parallel([(clerk, "pay", notice)] * 16)
    receipt = clerk.call("pay", notice)["receipt"]
    assert all(status == 200 and result["receipt"] == receipt for status, result, _ in results)
    assert all(receipt[key] for key in ("number", "id", "createdAt"))
    assert (receipt["serviceCents"], receipt["onboardCents"]) == (1234, 5000)
    assert receipt["transactionId"] == notice["transactionId"] and receipt["code"] == code
    report = a.call("report?tenant=a")
    assert len(entries(report, "receipts", code)) == 1
    call, = entries(report, "calls", code)
    assert call["kind"] == "receipt" and call["transactionId"] == notice["transactionId"]
    assert lookup(clerk, code)["paid"]
    print("PASS FS07 16 concurrent payments + replay, stable receipt, split amounts and simulator")
    clerk.call("refund", {"code": code})
    assert lookup(clerk, code)["status"] == "refunded"
    assert sorted(c["kind"] for c in entries(a.call("report?tenant=a"), "calls", code)) == ["receipt", "refund"]


def expired(a, clerk, pair):
    code = clerk.call("holds", {**booking(*pair), "ttlSeconds": 2})["code"]
    assert available(a)[pair[0]] == 0
    deadline = monotonic() + 10
    while available(a)[pair[0]] != 1:
        assert monotonic() < deadline, "expired hold not released"
        sleep(0.15)
    new = clerk.call("bookings", booking(*pair))["code"]
    before = lookup(clerk, new)
    notice = dict(code=code, transactionId=str(uuid4()))
    for _ in range(2):
        assert clerk.call("pay", notice)["review"]
    report = a.call("report?tenant=a")
    assert len(entries(report, "reviews", code)) == 1
    assert not entries(report, "receipts", code) and not entries(report, "calls", code)
    assert lookup(clerk, code)["status"] == "expired"
    assert lookup(clerk, new) == before and available(a)[pair[0]] == 0
    print("PASS FS08 expired hold resold, duplicate late notification")


def schedules(a, b):
    expected = {}
    for tenant, admin in zip("ab", (a, b)):
        rows = admin.call("state")["departures"]
        expected[tenant] = [{k: d[k] for k in ("id", "name", "available", "startsAt", "capacity")} for d in rows]
        Client().call("schedule?tenant=" + tenant)
    tenants = "ab" * 8
    results = parallel([(Client(), "schedule?tenant=" + t, None) for t in tenants])
    hits = set()
    for t, (status, data, cache) in zip(tenants, results):
        assert status == 200 and data["tenant"] == t and data["name"] == t.upper()
        assert sorted(data["departures"], key=lambda d: d["id"]) == sorted(expected[t], key=lambda d: d["id"])
        if cache == "HIT":
            hits.add(t)
    assert hits == {"a", "b"}
    print("PASS FS09 16 public requests with cache hits for both tenants")


def main():
    cases = {f"{i:02}" for i in range(1, 11)}
    if len(sys.argv) > 2 or (len(sys.argv) == 2 and sys.argv[1] not in cases):
        raise SystemExit("usage: second.py [01..10]")
    selected = {sys.argv[1]} if len(sys.argv) == 2 else cases
    a, b = [Client().login(name, os.environ["SEED_PASSWORD"]) for name in ("admin-a", "admin-b")]
    old = a.call("state")
    assert len(old["vouchers"]) == 2 and sorted(len(v["boarded"]) for v in old["vouchers"]) == [0, 1]
    ids = [staff(a, f"desk{i}") for i in range(8 if "01" in selected else 2)]
    clerks = [Client().login(f"desk{i}") for i in range(len(ids))]
    staff(b, "partner")
    other = Client().login("partner")
    pilot = staff(a, "pilot", "driver")
    second = staff(a, "copilot", "driver")
    guest = staff(b, "guest", "driver")

    def pair(day, capacity, back=None, partner=False):
        admin, prefix = (b, "B") if partner else (a, "A")
        return (leg(admin, f"{prefix}Out{day}", capacity, guest if partner else pilot, day),
                leg(admin, f"{prefix}Back{day}", back or capacity, guest if partner else second, day + 1))

    if "01" in selected:
        last_seat(a, clerks, *pair(5, 8, 1), False)
    if "02" in selected:
        last_seat(a, clerks[:2], *pair(7, 8, 1), True)
    if "03" in selected:
        for day, counts in ((9, (25, 14)), (11, (3, 5))):
            capacity = sum(counts) + 1
            shared((a, b), (clerks[0], other), (pair(day, capacity), pair(day, capacity, partner=True)), counts)
    if "04" in selected:
        live(a, b, clerks[0], other, pair(13, 9))
    if "05" in selected:
        reconnect(a, clerks[0], ids[0], pair(21, 8))
    if "06" in selected:
        boarding(a, clerks[1], Client().login("pilot"), pilot, pair(15, 4))
    if "07" in selected:
        payments(a, clerks[1], pair(17, 5))
    if "08" in selected:
        expired(a, clerks[1], pair(19, 1))
    if "09" in selected:
        other.call("bookings", booking(*pair(23, 12, partner=True)))
        schedules(a, b)
    if selected == {"10"}:
        legs = pair(25, 16)
        for seats in range(1, 6):
            clerks[1].call("bookings", {**booking(*legs), "seats": seats})
        assert sum(v["status"] == "confirmed" for v in a.call("state")["vouchers"]) >= 5
        print("FS10 fixtures ready for paper.py")
    for voucher in old["vouchers"]:
        assert lookup(clerks[1], voucher["code"]) == voucher


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Acceptance requires Python assertions")
    main()
