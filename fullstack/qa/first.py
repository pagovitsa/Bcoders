"""Independent first-release acceptance. Requires an isolated freshly seeded lab."""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from threading import Barrier
from uuid import uuid4

sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright

HOST = "127.0.0.1:39141"
BASE = "http://" + HOST
PASSWORD = uuid4().hex


class Client:
    cookie = ""

    def call(self, endpoint, payload=None, expected=200):
        headers = {"Content-Type": "application/json", "Origin": BASE, "Cookie": self.cookie}
        conn = HTTPConnection(HOST, timeout=30)
        try:
            body = None if payload is None else json.dumps(payload)
            conn.request("GET" if body is None else "POST", "/api/" + endpoint, body, headers)
            response = conn.getresponse()
            data = json.loads(response.read())
            if isinstance(expected, tuple) and response.status in expected:
                return response.status, data
            if response.status != expected:
                raise AssertionError((endpoint, expected, response.status, data.get("error")))
            if response.getheader("Set-Cookie"):
                self.cookie = response.getheader("Set-Cookie").split(";")[0]
            return data
        finally:
            conn.close()

    def login(self, username, password=PASSWORD):
        self.call("login", dict(username=username, password=password))
        return self


def staff(admin, username, role="staff"):
    admin.call("staff", dict(username=username, password=PASSWORD, role=role))
    return next(s["id"] for s in admin.call("state")["staff"] if s["username"] == username)


def leg(admin, name, capacity, driver, day):
    admin.call("vehicles", dict(name=name, capacity=capacity))
    vehicle = next(v for v in admin.call("state")["vehicles"] if v["name"] == name)
    admin.call("departures", dict(name=name, vehicleId=vehicle["id"], driverId=driver,
                                 startsAt=f"2030-07-{day:02d}T10:00:00.000Z"))
    return next(d["id"] for d in admin.call("state")["departures"] if d["name"] == name)


def booking(out, back):
    return dict(outboundId=out, returnId=back, seats=1, key=str(uuid4()))


def race(admin, clerks, out, back):
    gate = Barrier(len(clerks), timeout=15)

    def reserve(client):
        payload = booking(out, back)
        gate.wait()
        status, result = client.call("bookings", payload, (200, 409))
        if status == 409:
            return None
        return client, payload, result["code"]

    with ThreadPoolExecutor(max_workers=len(clerks)) as pool:
        winners = list(filter(None, pool.map(reserve, clerks)))
    assert len(winners) == 1, len(winners)
    client, payload, code = winners[0]
    assert client.call("bookings", payload)["code"] == code
    state = admin.call("state")
    assert [v["code"] for v in state["vouchers"]] == [code]
    assert {d["id"]: d["available"] for d in state["departures"]} == {out: 7, back: 0}
    print("PASS 8 clerks, 1 voucher, 7 conflicts, same-key replay and remaining seats")


def mobile(browser, username, errors):
    page = browser.new_page(viewport={"width": 360, "height": 780}, is_mobile=True, has_touch=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE + "/")
               else route.abort())
    page.goto(BASE)
    page.locator("#login [name=username]").fill(username)
    page.locator("#login [name=password]").fill(PASSWORD)
    page.get_by_role("button", name="Σύνδεση", exact=True).tap()
    expect(page.get_by_role("button", name="Έξοδος")).to_be_visible()
    return page


def fits(page):
    assert page.evaluate("innerWidth === 360 && document.documentElement.scrollWidth <= innerWidth")


def browser_flow(out, back, observer, driver, other):
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        seller = mobile(browser, "clerk0", errors)
        form = seller.locator("#bookings")
        form.locator("[name=outboundId]").select_option(out)
        form.locator("[name=returnId]").select_option(back)
        form.locator("[name=seats]").fill("2")
        form.get_by_role("button", name="Έκδοση voucher").tap()
        voucher = seller.locator("[data-voucher]")
        expect(voucher).to_be_visible()
        code = voucher.inner_text().strip()
        assert code
        fits(seller)
        lookup = "vouchers?code=" + code
        other.call(lookup, expected=404)
        item = observer.call(lookup)
        assert (item["code"], item["seats"], item["outboundId"], item["returnId"],
                item["boarded"]) == (code, 2, out, back, [])
        search = mobile(browser, "clerk1", errors)
        search.locator("#search [name=code]").fill(code)
        search.locator("#search").get_by_role("button", name="Αναζήτηση").tap()
        expect(search.locator("[data-voucher]")).to_have_text(code)
        fits(search)
        driver.call("board", dict(code=code, departureId=back), 404)
        observer.call("board", dict(code=code, departureId=out), 403)
        assert observer.call(lookup)["boarded"] == []
        page = mobile(browser, "driver1", errors)
        expect(page.locator(f'[data-departure="{back}"]')).to_have_count(0)
        row = page.locator(f'[data-code="{code}"][data-departure="{out}"]')
        row.get_by_role("button", name="Επιβίβαση").tap()
        expect(row).to_contain_text("Επιβιβάστηκε")
        fits(page)
        assert observer.call(lookup)["boarded"] == [out]
        driver.call("board", dict(code=code, departureId=out))
        assert observer.call(lookup)["boarded"] == [out]
        browser.close()
    assert not errors, errors
    print("PASS mobile booking, separate lookup, assigned-only boarding and duplicate confirmation")


def main():
    Client().call("state", expected=401)
    a, b = [Client().login(name, os.environ["SEED_PASSWORD"]) for name in ("admin-a", "admin-b")]
    assert a.call("state")["user"]["tenant"] != b.call("state")["user"]["tenant"]
    staff(b, "other")
    other = Client().login("other")
    before = other.call("state")
    drivers = [staff(a, f"driver{i}", "driver") for i in (1, 2)]
    clerks = []
    for i in range(8):
        staff(a, f"clerk{i}")
        clerks.append(Client().login(f"clerk{i}"))
    out = leg(a, "North", 8, drivers[0], 1)
    back = leg(a, "South", 1, drivers[1], 2)
    clerks[0].call("vehicles", dict(name="Blocked", capacity=4), 403)
    clerks[0].call("bookings", {**booking(out, back), "seats": 0}, 400)
    other.call("bookings", booking(out, back), 404)
    race(a, clerks, out, back)
    first = leg(a, "East", 5, drivers[0], 3)
    second = leg(a, "West", 4, drivers[1], 4)
    browser_flow(first, second, clerks[2], Client().login("driver1"), other)
    assert other.call("state") == before
    state = Client().login("admin-a", os.environ["SEED_PASSWORD"]).call("state")
    assert len(state["vouchers"]) == 2
    assert {d["id"]: d["available"] for d in state["departures"]} == {
        out: 7, back: 0, first: 3, second: 2}
    print("PASS two tenants, final availability and persisted vouchers")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Acceptance requires Python assertions")
    main()
