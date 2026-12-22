"""Acceptance on a newly seeded synthetic two-warehouse app, independent of product code."""
import os
import sys
from pathlib import Path
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "qa"))
from first import BASE, Client, expect, sync_playwright
from second import parallel


def inventory(client, expected):
    state = client.call("state")
    rows = state["stock"]
    assert len(rows) == len(expected)
    actual = {(r["warehouse"], r["sku"]): r["available"] for r in rows}
    assert actual == expected, actual
    return state


def browser_check(password):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        page = browser.new_page(viewport={"width": 360, "height": 780}, is_mobile=True, has_touch=True)
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE + "/")
                   else route.abort())
        page.goto(BASE)
        page.locator("#login [name=username]").fill("clerk-b")
        page.locator("#login [name=password]").fill(password)
        page.locator("#login button").tap()
        expect(page.locator("#reserve")).to_be_visible()
        expect(page.locator("#transfer")).to_have_count(0)
        expect(page.locator("[data-stock='a-P1']")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#reserve [name=sku]").select_option("P2")
        page.locator("#reserve [name=quantity]").fill("2")
        keys=[]
        def disconnect(route):
            keys.append(route.request.post_data_json["key"])
            if len(keys)==1:
                assert route.fetch().ok
                route.abort()
            else:
                route.continue_()
        page.route("**/api/reserve",disconnect)
        page.locator("#reserve button").tap()
        expect(page.get_by_text("Η σύνδεση διακόπηκε.",exact=False)).to_be_visible()
        page.reload()
        page.locator("#reserve [name=sku]").select_option("P2")
        page.locator("#reserve [name=quantity]").fill("2")
        with page.expect_response("**/api/reserve") as response:
            page.locator("#reserve button").tap()
        assert response.value.ok and len(keys)==2 and keys[0]==keys[1]
        print("PASS lost response, hard refresh and stable reservation key")
        action = page.locator("[data-reservation]").get_by_role("button", name="Επιστροφή")
        expect(action).to_be_visible()
        observer = Client().login("clerk-b", password)
        inventory(observer, {("b", "P1"): 4, ("b", "P2"): 3})
        action.tap()
        expect(action).not_to_be_visible()
        inventory(observer, {("b", "P1"): 4, ("b", "P2"): 5})
        browser.close()


def main():
    password = os.environ["SEED_PASSWORD"]
    Client().call("state", expected=401)
    manager, a, peer, b = [Client().login(name, password)
                           for name in ("manager", "clerk-a", "clerk-a2", "clerk-b")]
    initial = {("a", "P1"): 1, ("a", "P2"): 8, ("b", "P1"): 4, ("b", "P2"): 2}
    assert not inventory(manager, initial)["reservations"]
    inventory(a, {("a", "P1"): 1, ("a", "P2"): 8})
    inventory(b, {("b", "P1"): 4, ("b", "P2"): 2})
    reserve = dict(warehouse="a", sku="P1", quantity=1, key=str(uuid4()))
    transfer = {"from": "a", "to": "b", "sku": "P2", "quantity": 3, "key": str(uuid4())}
    manager.call("reserve", reserve, 403)
    b.call("reserve", reserve, 403)
    a.call("transfer", transfer, 403)
    a.call("reserve", {**reserve, "quantity": 0}, 400)
    manager.call("transfer", {**transfer, "quantity": 9}, 409)
    assert not inventory(manager, initial)["transfers"]
    print("PASS role, warehouse, invalid quantity and transfer rollback")

    cases = [(user, "reserve", {**reserve, "key": str(uuid4())}) for user in (a, peer)]
    results = parallel(cases)
    statuses = [r[0] for r in results]
    assert sorted(statuses) == [200, 409], statuses
    winner = statuses.index(200)
    client, endpoint, payload = cases[winner]
    item = results[winner][1]
    assert client.call(endpoint, payload)["id"] == item["id"]
    held = {**initial, ("a", "P1"): 0}
    row, = inventory(manager, held)["reservations"]
    assert row["id"] == item["id"] and not row["returned"]
    assert (row["warehouse"], row["sku"], row["quantity"]) == ("a", "P1", 1)
    assert not b.call("state")["reservations"]
    target = {"id": row["id"]}
    b.call("return", target, 404)
    manager.call("return", target, 403)
    inventory(manager, held)
    client.call("return", target)
    client.call("return", target)
    returned, = inventory(manager, initial)["reservations"]
    assert returned["id"] == row["id"] and returned["returned"]
    print("PASS overlapping last-item requests, single reservation, authorized return and replay")

    saved = manager.call("transfer", transfer)
    assert manager.call("transfer", transfer)["id"] == saved["id"]
    manager.call("transfer", {**transfer, "quantity": 1}, 409)
    final = {**initial, ("a", "P2"): 5, ("b", "P2"): 5}
    moved, = inventory(manager, final)["transfers"]
    assert moved["id"] == saved["id"]
    assert all(moved[k] == transfer[k] for k in ("from", "to", "sku", "quantity"))
    browser_check(password)
    inventory(Client().login("manager", password), final)
    print("PASS transfer, conflicting key, mobile reserve/return and persisted stock")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Acceptance requires Python assertions")
    main()
