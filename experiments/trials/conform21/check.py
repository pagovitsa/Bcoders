"""Reproduce the R21 action probes against the R20 components, offline."""
import json
import re
import subprocess
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
R20 = ROOT / "r20"
R21 = ROOT / "r21"
# X then Y, in the order actually presented in each round.
PAIRS = {
    1: {"shelf": ("marks", "length"), "kiln": ("load", "add"), "choir": ("call", "capacity")},
    2: {"shelf": ("length", "center"), "kiln": ("capacity", "load"), "choir": ("invite", "call")},
}
# Same probes in both rounds. Each list supplements the four archived cases.
PROBES = {
    "shelf": [(81, 30, 1), (80, 30, 1), (101, 7, 1), (121, 40, 1),
              (130, 40, 1), (133, 40, 1), (599, 5, 0), (600, 32, 1)],
    "kiln": [(53, 12, 1), (55, 12, 1), (899, 25, 1), (900, 25, 1),
             (41, 12, 1), (101, 21, 1), (1, 80, 0), (81, 80, 0), (900, 2, 1)],
    "choir": [(20, 6, 1), (30, 8, 1), (26, 7, 1), (50, 10, 1), (240, 2, 1),
              (239, 7, 0), (3, 24, 0), (25, 24, 0), (12, 8, 0), (5, 2, 0)],
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def bundle(app):
    code = f'''import {{ createRoot }} from "react-dom/client"
               import Studio from "./apps/{app}.tsx"
               createRoot(document.querySelector("#root")).render(<Studio/>)'''
    return subprocess.check_output(
        ["esbuild", "--bundle", "--loader=tsx", "--jsx=automatic", "--minify"],
        cwd=R20, input=code, text=True)


def span(a, b):
    return str(a) if a == b else f"{a}–{b}"


def check_outputs(page, kind, x, y, z):
    if kind == "shelf":
        n, spare = divmod(x * (10 - z), y)
    else:
        n = (x - 1) // (y - z) + 1
        spare = n * (y - z) - x if kind == "kiln" else x % n
    expect(page.get_by_test_id("main")).to_have_text(str(n))
    expect(page.get_by_test_id("secondary")).to_have_text(str(spare))
    return n, spare


def check_allocations(page, app, actions, x, n, z):
    base, more = divmod(x, n)
    if "call" in actions:
        cells = {"pine": "tbody tr td:nth-child(2)", "spruce": "li .range",
                 "juniper": "li .range strong", "birch": "button[aria-pressed] strong",
                 "elm": "li strong", "thyme": "ol.solo li, ol:not(.solo) li b"}
        actual = page.locator(cells.get(app, "ol li b")).all_inner_texts()
        start = 1
        expected = []
        for i in range(n):
            end = start + base + (i < more) - 1
            expected.append(span(start, end))
            start = end + 1
        assert actual == expected and start == x + 1, (actual[:6], expected[:6])
    if "load" in actions:
        selector = {"cedar": ".load", "fern": ".load", "mint": ".batch"}.get(app, ".row")
        rows = page.locator(selector).all_inner_texts()
        expected = [(span(1, more), base + 1)] if more else []
        expected.append((span(more + 1, n), base))
        assert len(rows) == len(expected), rows
        for row, (ids, amount) in zip(rows, expected):
            numbers = re.findall(r"\d+(?:–\d+)?", row.replace("ο", ""))
            assert (numbers[0], int(numbers[2 if app == "peach" else 1])) == (ids, amount), row
        if z:
            assert "δείγμα" in page.locator("main").inner_text().lower()


def probe(page, app, kind, actions, x, y, z, capture=None):
    field = page.get_by_test_id
    field("x").fill(str(x))
    field("y").fill(str(y))
    field("z").set_checked(bool(z))
    n, spare = check_outputs(page, kind, x, y, z)
    extra = field("extra")
    expect(extra).to_be_visible()
    text = " ".join(extra.inner_text().split())
    if capture:
        assert text == " ".join(capture["extra"].split()), text
        assert [str(n), str(spare)] == [capture["main"], capture["secondary"]]
    check_allocations(page, app, actions, x, n, z)
    if "marks" in actions:
        body = " ".join(page.locator("main").inner_text().split())
        assert f"Τέλος βιβλίων {n*y} mm" in body, body
        assert not z or f"Αρχή εφεδρείας {x*9} mm" in body, body
    if "center" in actions:
        if spare or app == "lemon":
            side = "πριν από την εφεδρεία" if z else "δεξιά"
            assert f"{spare//2} mm αριστερά" in text and f"{(spare+1)//2} mm {side}" in text, text
        else:
            assert "αριστερή άκρη" in text, text
    if "invite" in actions:
        count = (-x) % n
        if x + count > 240:
            assert f"{x+count}" in text and "240" in text, text
        elif count:
            assert re.search(fr"\b{count} (?:εφεδρ|πρ[οό]σκλ)", text), text
        else:
            assert "0 προσκλήσεις" in text, text

    # Find the first feasible change by enumeration, independent of the TSX formula.
    target = None
    if "length" in actions:
        target = next((v for v in range(x+1, 601) if v*(10-z)//y > n), None)
        assert (f"{target} cm" if target else "600") in text, text
    if "capacity" in actions:
        cap = 80 if kind == "kiln" else 24
        target = next((v for v in range(y+1, cap+1) if (n-1)*(v-z) >= x), None)
        if target:
            assert re.search(fr"\b{target} (?:θέσεις|άτομα)|όριο {target}\b", text), text
        elif app != "elm":
            single = "ένα ψήσιμο" if kind == "kiln" else "μία ομάδα"
            assert (str(cap) if n > 1 else single) in text, text
    if "add" in actions and x < 900 and spare:
        target = min(900, x + spare)

    if app not in {"basil", "clove", "hazel", "apple", "beech", "orchid", "cherry", "elm", "honey"}:
        return 0
    button = extra.get_by_role("button")
    if not target:
        if "add" in actions:
            expect(button).to_be_disabled()
        else:
            expect(button).to_have_count(0)
        return 0
    button.click()
    if "capacity" in actions:
        y = target
    else:
        x = target
    expect(field("x")).to_have_value(str(x))
    expect(field("y")).to_have_value(str(y))
    assert field("z").is_checked() == bool(z)
    after, _ = check_outputs(page, kind, x, y, z)
    check_allocations(page, app, actions, x, after, z)
    return 1


def main():
    registry = read(R20 / "registry.json")
    result = read(Path(__file__).with_name("results.json"))
    rows, summary = result["apps"], result["summary"]
    assert len(registry) == len(rows) == len({r["mask"] for r in registry}) == 30
    clicks = cases = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        for r in registry:
            app, mask, kind = r["id"], r["mask"], r["kind"]
            key = r["team"] + str(r["round"])
            plan = read(R21 / "directions" / f"{key}.json")[kind]
            row = rows[mask]
            assert (app, key, kind) == (row["app"], row["direction"], row["kind"])
            assert read(R20 / "packets" / f"{app}.json") == {"task": kind, "brief": plan["brief"]}
            pair = dict(zip("XY", PAIRS[r["round"]][kind]))
            expected = {p: pair[p] for p in plan["pick"]}
            assert {p: v["action"] for p, v in row["parts"].items()} == expected
            actions = set(expected.values())
            archive = read(R20 / "blind" / mask / "jury.json")
            assert archive["kind"] == kind and len(archive["cases"]) == 4
            page = browser.new_page(offline=True, viewport={"width": 1280, "height": 900})
            page.set_content('<style>body{margin:0}*{box-sizing:border-box}</style><div id="root"></div>')
            page.add_script_tag(content=bundle(app))
            inputs = [(int(c["x"]), int(c["y"]), int(c["z"]), c) for c in archive["cases"]]
            for x, y, z, capture in inputs + [(*p, None) for p in PROBES[kind]]:
                try:
                    clicks += probe(page, app, kind, actions, x, y, z, capture)
                    cases += 1
                except Exception:
                    print(mask, app, x, y, z)
                    raise
            page.close()
        assert cases == summary["archivedCases"] + summary["additionalCases"]
        assert clicks == summary["inputChangesByButton"]
        print(f"Chromium {browser.version} · {len(rows)} apps · {cases} cases · {clicks} clicks")
        browser.close()


if __name__ == "__main__":
    main()
