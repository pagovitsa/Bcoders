def check(page):
    page.set_default_timeout(500)
    by_id = page.get_by_test_id
    fields = [by_id(name) for name in ("window", "slot", "gap")]

    def shows(expected):
        result = by_id("result")
        result.and_(page.get_by_text(expected, exact=True)).wait_for(state="visible")
        return result.inner_text().strip() == expected

    def ready():
        return [field.input_value() for field in fields] == ["95", "20", "5"] and shows("Ready")

    def submit(values):
        for field, value in zip(fields, values):
            field.fill(value)
        by_id("plan").click()

    def plan(values, expected):
        submit(values)
        return shows(expected)

    def reset():
        submit(("83", "12", "3"))
        by_id("reset").click()
        return ready()

    results = []
    for case in (
        ready,
        lambda: plan(("65", "15", "10"), "3 slots | 0 min left"),
        lambda: plan(("80", "0", "2"), "Invalid"),
        lambda: plan(("92", "20", "5"), "3 slots | 22 min left"),
        lambda: plan(("60", "12", ""), "Invalid"),
        lambda: plan(("9", "10", "4"), "0 slots | 9 min left"),
        lambda: plan(("55", "9", "0"), "6 slots | 1 min left"),
        reset,
    ):
        try:
            results.append(case())
        except Exception:
            results.append(False)
    return results
