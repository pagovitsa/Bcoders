"""Repairs contract. The expected rows are fixed independently of the filter code."""
import json
import re

from playwright.sync_api import expect

MUTATE_ID = "clear"


class MutantDetected(AssertionError):
    pass


def replace(source, given, variant):
    line, = re.findall(r"^const records = (\[.*\])$", source, re.MULTILINE)
    assert json.loads(line) == given["records"]
    return source.replace("const records = " + line, "const records = " +
                          json.dumps(variant["records"], ensure_ascii=False))


def read_once(portable):
    """Consume the saved value on its first successful read in a disposable page."""
    script = b"""<script>
        const initialRead = Storage.prototype.getItem;
        Storage.prototype.getItem = function (key) {
            const value = initialRead.call(this, key);
            if (this === localStorage && value !== null) {
                this.removeItem(key);
                sessionStorage.consumed = "yes";
            }
            return value;
        };
        if (sessionStorage.consumed === "yes" && !localStorage.length) {
            document.documentElement.dataset.lost = "yes";
        }
    </script>"""
    body = portable["index.html"]
    assert body.count(b"<body>") == 1
    return {"index.html": body.replace(b"<body>", b"<body>" + script)}


def stale_technician(portable):
    """Show the new technician but persist the previous non-empty selection."""
    script = b"""<script>
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, raw) {
            if (this === localStorage) {
                const previous = JSON.parse(this.getItem(key));
                const next = JSON.parse(raw);
                if (previous?.technician && next.technician && previous.technician !== next.technician) {
                    next.technician = previous.technician;
                    raw = JSON.stringify(next);
                    sessionStorage.swapped = "yes";
                }
            }
            write.call(this, key, raw);
        };
        if (sessionStorage.swapped === "yes") document.documentElement.dataset.swapped = "yes";
    </script>"""
    body = portable["index.html"]
    assert body.count(b"<body>") == 1
    return {"index.html": body.replace(b"<body>", b"<body>" + script)}


def check(page, version, data, touch, audit):
    find = page.get_by_test_id
    records = {r["id"]: r for r in data["records"]}
    fields = ["search", "technician"] + (["status"] if version == 2 else [])
    for key in fields + ["clear"]:
        expect(find(key)).to_be_visible()
        expect(find(key)).to_have_accessible_name(re.compile("[Α-Ωα-ω]"))
    if version == 1:
        expect(find("status")).to_have_count(0)

    def state(ids, query="", tech="", status="", *, reload=0):
        if reload:
            page.reload()
            expect(page.locator("main[data-ready=true]")).to_be_visible()
        # Take the first snapshot after the ready signal. No corrective input or retries.
        actual = page.evaluate("""keys => {
            const find = id => document.querySelector('[data-testid="' + id + '"]');
            return {values: keys.map(k => find(k).value), count: find('count').innerText.trim(),
                ids: [...document.querySelectorAll('[data-testid^="row-"]')].map(e => e.dataset.testid)}
        }""", fields)
        if (reload == 2 and actual["values"] == [""] * len(fields)
                and actual["count"] == str(len(records))
                and sorted(actual["ids"]) == sorted(f"row-{i}" for i in records)):
            raise MutantDetected("filters lost on second reload")
        if reload and tech == data["other"] and actual["values"][1] == data["technician"]:
            raise MutantDetected("previous technician restored")
        assert actual["values"] == [query, tech, status][:len(fields)], "filter values"
        assert sorted(actual["ids"]) == sorted(f"row-{i}" for i in ids), "visible set"
        assert actual["count"] == str(len(ids)), "count"
        expect(find("count")).to_be_visible()
        if ids:
            expect(find("empty")).not_to_be_visible()
        else:
            expect(find("empty")).to_be_visible()
            expect(find("empty")).to_contain_text(re.compile("[Α-Ωα-ω]{3}"))
        for i in ids:
            row = find(f"row-{i}")
            expect(row).to_be_visible()
            text = " ".join(row.inner_text().split())
            assert re.search(rf"(?<!\d){i}(?!\d)", text), "row number"
            for key in ("device", "technician", "status"):
                assert records[i][key] in text, key

    def persisted(ids, query, technician, status=""):
        for reload in (0, 1, 2):
            state(ids, query, technician, status, reload=reload)

    def focus(key):
        for _ in range(32):
            page.keyboard.press("Tab")
            if find(key).evaluate("e => e === document.activeElement"):
                assert find(key).evaluate("e => e.matches(':focus-visible')")
                return
        raise AssertionError(f"unreachable by Tab: {key}")

    def search(value):
        if touch:
            find("search").tap()
        else:
            focus("search")
        page.keyboard.press("Control+a")
        page.keyboard.type(value)

    def choose(key, value):
        field = find(key)
        expect(field.get_by_role("option", name=value, exact=True)).to_have_count(1)
        if touch:
            field.select_option(label=value)  # Chromium's native picker is outside the page.
        else:
            focus(key)
            index = field.evaluate("(s, v) => Array.from(s.options).findIndex(o => o.value === v)", value)
            assert index >= 0
            page.keyboard.press("Home")
            for _ in range(index):
                page.keyboard.press("ArrowDown")

    def clear():
        if touch:
            find("clear").tap()
        else:
            focus("clear")
            page.keyboard.press("Enter")
        if find("technician").input_value() != "":
            raise MutantDetected("technician retained after clear")
        state(records)
        state(records, reload=1)

    query, tech, other = data["query"], data["technician"], data["other"]
    state(records)
    search(query)
    state(data["queryIds"], query)
    choose("technician", tech)
    persisted(data["pairIds"], query, tech)
    search(data["missing"])
    choose("technician", other)
    persisted([], data["missing"], other)
    audit()
    clear()
    if version == 2:
        status = data["status"]
        choose("technician", tech)
        choose("status", status)
        persisted(data["statusIds"], "", tech, status)
        search(query)
        state([], query, tech, status)
        choose("technician", other)
        persisted(data["tripleIds"], query, other, status)
        clear()
