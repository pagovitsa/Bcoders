"""Public and held-out FIFO cases for the two synthetic library exports."""
import json
import re

from playwright.sync_api import expect

MUTATE_ID = "return"


class MutantDetected(AssertionError):
    """The first return left both the borrower and the waiting list unchanged."""


def replace(source, given, variant):
    def declaration(data):
        state = {key: data[key] for key in ("borrower", "queue")}
        return "const initial = " + json.dumps(state, ensure_ascii=False, separators=(",", ":"))

    original = declaration(given)
    if source.splitlines().count(original) != 1 or source.count(original) != 1:
        raise ValueError("Unexpected library fixture")
    return source.replace(original, declaration(variant))


def check(page, version, data, touch, audit):
    if not __debug__ or version not in (1, 2):
        raise ValueError("Unsupported library check")
    item = page.get_by_test_id
    borrower, queue = data["borrower"], list(data["queue"])

    def read(reload=False):
        if reload:
            page.reload()
            expect(page.locator("main[data-ready=true]")).to_be_visible()
        else:
            # The action completes asynchronously under a Web Lock.
            expect(item("borrower")).to_have_text(borrower, use_inner_text=True)
            expect(item("count")).to_have_text(str(len(queue)), use_inner_text=True)
        # First observation after readiness, before any input or write.
        assert item("borrower").inner_text().strip() == borrower
        assert item("count").inner_text().strip() == str(len(queue))
        assert item("borrower").is_visible() and item("count").is_visible()
        rows = item("queue").locator("li")
        assert [name.strip() for name in rows.all_inner_texts()] == queue
        for i, name in enumerate(queue, 1):
            member = item(f"waiting-{i}")
            assert member.is_visible() and member.inner_text().strip() == name

    def tab_to(key):
        for _ in range(12):
            if item(key).evaluate("e => e === document.activeElement"):
                return
            page.keyboard.press("Tab")
        raise AssertionError(f"Unreachable by Tab: {key}")

    def act(key, name=None):
        if name is not None:
            if touch:
                item("member").tap()
                item("member").fill(name)
            else:
                tab_to("member")
                page.keyboard.press("Control+a")
                page.keyboard.insert_text(name)
        if touch:
            item(key).tap()
        else:
            tab_to(key)
            page.keyboard.press("Enter")

    def reject(key, name):
        act(key, name)
        alert = item("error")
        expect(alert).to_be_visible()
        expect(alert).to_have_role("alert")
        expect(alert).to_have_text(re.compile(r"\S"), use_inner_text=True)
        read()

    read()
    reject("reserve", data["duplicate"])
    act("reserve", data["new"])
    queue.append(data["new"])
    read()
    audit()
    reject("reserve", borrower)
    act("return")
    try:
        expect(item("borrower")).to_have_text(queue[0], use_inner_text=True, timeout=1200)
    except AssertionError:
        read()
        raise MutantDetected("Inert return") from None
    borrower = queue.pop(0)
    read()
    read(reload=True)

    if version == 2:
        reject("cancel", data["unknown"])
        act("cancel", data["new"])
        queue.pop()
        read()
        read(reload=True)
        reject("cancel", borrower)
        act("reserve", data["new"])
        queue.append(data["new"])
        read()
        act("cancel", data["cancel"])
        queue.pop(0)
        read()
        read(reload=True)

    while queue:
        act("return")
        borrower = queue.pop(0)
        read()
    act("return")
    borrower = "Διαθέσιμο"
    read()
    act("loan", data["borrower"])
    borrower = data["borrower"]
    read()
    read(reload=True)
