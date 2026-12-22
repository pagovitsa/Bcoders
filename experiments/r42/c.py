def check(page):
    base = page.url.split("#")[0]
    edit = page.get_by_test_id("edit")
    title = "Stone & Light · Σύρος"

    def shows(tab, expected):
        heading = tab.locator('h1[data-testid="headline"]')
        heading.filter(has_text=expected).wait_for(state="visible", timeout=1500)
        return heading.text_content().strip() == expected

    def follow(name, target):
        link = page.locator(f'a[data-testid="{name}"][href="#{target}"]')
        link.click(timeout=1500)
        page.wait_for_url(base + "#" + target, timeout=1500)

    def project():
        follow("project", "item")
        edit.wait_for(state="visible", timeout=1500)
        return edit.input_value() == "" and "Syros" in page.locator("body").inner_text()

    def preview(value):
        page.goto(base + "#item")
        edit.fill(value, timeout=1500)
        follow("preview", "finish")
        return shows(page, value or "Courtyard House")

    def recover():
        page.goto(base + "#finish")
        page.reload()
        persisted = shows(page, title)
        follow("back", "home")
        return persisted and shows(page, title)

    def sync():
        page.goto(base + "#item")
        other = page.context.new_page()
        try:
            other.goto(base + "#home")
            if not shows(other, title) or edit.input_value(timeout=1500) != title:
                return False
            edit.fill("Lantern Court", timeout=1500)
            return shows(other, "Lantern Court")
        finally:
            other.close()

    results = []
    for case in (lambda: shows(page, "Courtyard House"), project,
                 lambda: preview(title), recover, sync, lambda: preview("")):
        try:
            results.append(case())
        except Exception:
            results.append(False)
    return results
