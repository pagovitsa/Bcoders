"""Independent checks for the two successive releases in the isolated lab."""
import sys

sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright

ORIGIN = "http://127.0.0.1:39141"
API = ORIGIN + "/api/plants"
PLANTS = {"a": ("Βασιλικός", "Α1"), "b": ("Δυόσμος", "Β2"), "c": ("Ρίγανη", "Γ3")}


def record(key, watered):
    name, bed = PLANTS[key]
    return dict(id=key, name=name, bed=bed, watered=watered)


def check_api(request, wet):
    response = request.get(API, max_redirects=0)
    assert response.status == 200, response.status
    data = response.json()
    assert data == [record(key, key in wet) for key in PLANTS], data
    assert all(type(item["watered"]) is bool for item in data), data


def check_rejections(request, second):
    valid = {"id": "c", "watered": True}
    headers = {"Origin": ORIGIN, "Content-Type": "application/json"}
    cases = [
        (415, valid, {**headers, "Content-Type": "text/plain"}),
        (403, valid, {"Content-Type": "application/json"}),
        (403, valid, {**headers, "Origin": "http://127.0.0.1:39142"}),
        (400, "{", headers),
        (400, {"id": "c"}, headers),
        (400, {**valid, "watered": 1}, headers),
        (400, {**valid, "watered": "true"}, headers),
        (400, {**valid, "bed": "Α1"}, headers),
        (404, {**valid, "id": "x"}, headers),
    ]
    if not second:
        cases.append((400, {"id": "b", "watered": False}, headers))
    for status, body, sent in cases:
        response = request.put(API, headers=sent, data=body, max_redirects=0)
        assert response.status == status, (body, sent, status, response.status)
        check_api(request, "ab")


def row(page, key):
    return page.get_by_role("listitem").filter(has_text=PLANTS[key][0])


def check_view(page, wet, second=False, filtered=False):
    remaining = len(PLANTS) - len(wet)
    expect(page.get_by_text(f"Απομένουν {remaining} από 3")).to_be_visible()
    expect(page.get_by_role("listitem")).to_have_count(remaining if filtered else 3)
    for key, (name, bed) in PLANTS.items():
        plant = row(page, key)
        if filtered and key in wet:
            expect(plant).to_be_hidden()
            continue
        expect(plant.get_by_text(name)).to_be_visible()
        expect(plant.get_by_text(bed)).to_be_visible()
        water = plant.get_by_role("button", name="Ποτίστηκε")
        undo = plant.get_by_role("button", name="Αναίρεση")
        if key in wet:
            expect(plant.get_by_text("Ποτισμένο")).to_be_visible()
            expect(water).to_be_hidden()
            if second:
                expect(undo).to_be_visible()
        else:
            expect(water).to_be_visible()
            expect(undo).to_be_hidden()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "overflow"


def change(page, key, watered, touch=False):
    label = "Ποτίστηκε" if watered else "Αναίρεση"
    button = row(page, key).get_by_role("button", name=label)
    with page.expect_response(lambda r: r.url == API and r.request.method == "PUT") as result:
        if touch:
            button.tap()
        else:
            button.press("Enter")
    response = result.value
    assert response.status == 200, response.status
    data = response.json()
    assert data == record(key, watered) and data["watered"] is watered, data


def first_release(page):
    check_view(page, "b")
    change(page, "a", True, touch=True)
    check_view(page, "ab")
    page.reload()
    # Check the restored UI before any further operation could repair a lost update.
    try:
        expect(row(page, "a").get_by_text("Ποτισμένο")).to_be_visible()
    except AssertionError as error:
        raise AssertionError("GARDEN_RELOAD_A_LOST") from error
    check_view(page, "ab")
    check_api(page.request, "ab")
    repeated = page.request.put(API, headers={"Origin": ORIGIN}, data={"id": "a", "watered": True})
    assert repeated.status == 200 and repeated.json() == record("a", True)
    check_api(page.request, "ab")


def second_release(page, writes):
    check_view(page, "ab", second=True)
    only_dry = page.get_by_role("checkbox", name="Μόνο απότιστα")
    only_dry.press("Space")
    expect(only_dry).to_be_checked()
    check_view(page, "ab", second=True, filtered=True)
    change(page, "c", True)
    check_view(page, "abc", second=True, filtered=True)
    expect(only_dry).to_be_focused()
    only_dry.press("Space")
    check_view(page, "abc", second=True)
    check_api(page.request, "abc")

    dialogs = []

    def confirm(dialog):
        dialogs.append(dialog.type)
        if len(dialogs) == 1:
            dialog.dismiss()
        else:
            dialog.accept()

    page.on("dialog", confirm)
    row(page, "c").get_by_role("button", name="Αναίρεση").press("Enter")
    assert dialogs == ["confirm"], dialogs
    expect(row(page, "c").get_by_role("button", name="Αναίρεση")).to_be_focused()
    check_view(page, "abc", second=True)
    check_api(page.request, "abc")
    assert len(writes) == 1, "unexpected write on cancel"
    change(page, "c", False)
    assert dialogs == ["confirm", "confirm"], dialogs
    check_view(page, "ab", second=True)
    expect(row(page, "c").get_by_role("button", name="Ποτίστηκε")).to_be_focused()
    page.reload()
    check_view(page, "ab", second=True)
    check_api(page.request, "ab")


def run(phase):
    if phase not in ("first", "second"):
        raise ValueError(phase)
    second = phase == "second"
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        errors, writes = [], []
        for fresh in (False, True):
            mobile = fresh == second
            page = browser.new_page(
                viewport={"width": 360 if mobile else 1280, "height": 800},
                has_touch=mobile, is_mobile=mobile, locale="el-GR",
            )
            page.set_default_timeout(10000)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("request", lambda r: writes.append(r.method) if r.method != "GET" else None)
            if not fresh:
                check_api(page.request, "ab" if second else "b")
            page.goto(ORIGIN)
            if fresh:
                check_view(page, "ab", second)
            elif second:
                second_release(page, writes)
            else:
                first_release(page)
            if not fresh:
                check_rejections(page.request, second)
            page.close()
        browser.close()
        assert writes == ["PUT"] * (2 if second else 1), writes
        assert not errors, errors
        print("GARDEN", phase, "PASS")


if __name__ == "__main__":
    run(sys.argv[1])
