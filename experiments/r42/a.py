def check(page):
    results = [False] * 6
    tab = None

    def visit(view):
        link = page.get_by_test_id(view)
        if link.get_attribute("href") != "#" + view:
            raise ValueError(view)
        link.click()
        page.wait_for_url("**#" + view)

    def shows(target, text):
        status = target.get_by_test_id("status")
        status.filter(has_text=text).wait_for(state="visible")
        return status.inner_text().strip() == text

    def locked(target):
        return all(target.get_by_test_id(piece).is_disabled() for piece in ("mug", "bowl"))

    try:
        initial = shows(page, "Empty")
        visit("finish")
        results[0] = initial and page.get_by_test_id("order").is_disabled()
    except Exception:
        pass

    try:
        visit("item")
        page.get_by_test_id("mug").click()
        results[1] = shows(page, "Mug")
    except Exception:
        pass

    try:
        visit("item")
        page.get_by_test_id("bowl").click()
        visit("home")
        results[2] = shows(page, "Bowl")
    except Exception:
        pass

    pending = False
    try:
        tab = page.context.new_page()
        tab.set_default_timeout(1200)
        tab.goto(page.url.split("#")[0] + "#item", timeout=5000)
        pending = shows(tab, "Bowl") and tab.get_by_test_id("mug").is_enabled()
    except Exception:
        pass

    order = page.get_by_test_id("order")
    try:
        visit("finish")
        order.click()
        results[3] = shows(page, "Ordered Bowl") and order.is_disabled()
    except Exception:
        pass

    try:
        results[4] = pending and shows(tab, "Ordered Bowl") and locked(tab)
    except Exception:
        pass
    finally:
        if tab is not None:
            tab.close()

    try:
        page.reload(timeout=5000)
        saved = shows(page, "Ordered Bowl") and order.is_disabled()
        visit("item")
        results[5] = saved and locked(page) and shows(page, "Ordered Bowl")
    except Exception:
        pass
    return results
