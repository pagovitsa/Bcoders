def check(page):
    by_id = page.get_by_test_id

    def shows(text):
        status = by_id("status")
        status.wait_for(state="visible", timeout=1500)
        page.wait_for_function(
            """expected => document.querySelector('[data-testid="status"]')
                ?.innerText.trim() === expected""",
            arg=text, timeout=1500,
        )
        return status.is_visible() and status.inner_text().strip() == text

    def visit(name):
        link = page.locator(f'a[data-testid="{name}"][href="#{name}"]')
        link.click(timeout=1500)
        page.wait_for_url(f"**#{name}", timeout=1500)

    def book(slot, time):
        visit("item")
        button = page.locator(f'button[data-testid="{slot}"]')
        label = button.inner_text(timeout=1500)
        button.click(timeout=1500)
        return time in label and shows(time) and page.url.endswith("#item")

    def persist():
        visit("finish")
        by_id("cancel").wait_for(state="visible", timeout=1500)
        shows("10:00")
        page.reload(wait_until="domcontentloaded", timeout=10000)
        return shows("10:00") and by_id("cancel").is_enabled(timeout=1500)

    def replace():
        booked = book("late", "15:00")
        visit("home")
        return booked and shows("15:00")

    def cancel():
        visit("finish")
        shows("15:00")
        button = page.locator('button[data-testid="cancel"]')
        button.click(timeout=1500)
        return shows("No booking") and button.is_disabled(timeout=1500) and page.url.endswith("#finish")

    def cleared():
        page.reload(wait_until="domcontentloaded", timeout=10000)
        by_id("cancel").wait_for(state="visible", timeout=1500)
        empty = shows("No booking") and by_id("cancel").is_disabled(timeout=1500)
        visit("home")
        return empty and shows("No booking") and book("late", "15:00")

    results = []
    for case in (lambda: shows("No booking"), lambda: book("early", "10:00"),
                 persist, replace, cancel, cleared):
        try:
            results.append(case())
        except Exception:
            results.append(False)
    return results
