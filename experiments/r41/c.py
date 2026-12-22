def check(page):
    page.set_default_timeout(500)
    by_id = page.get_by_test_id
    fields = [by_id(name) for name in ("hikers", "share", "bottle")]
    result = by_id("result")

    def shows(text):
        result.filter(has_text=text).wait_for(state="visible")
        return result.inner_text().strip() == text

    def defaults():
        return [field.input_value() for field in fields] == ["4", "750", "500"] and shows("Ready")

    def fill(values):
        for field, value in zip(fields, values):
            field.fill(str(value))

    def plan(values, expected):
        fill(values)
        by_id("plan").click()
        return shows(expected)

    def edit():
        if not plan((3, 500, 300), "1500 mL / 5 bottles"):
            return False
        fields[0].fill("5")
        return shows("Ready")

    def reset():
        fill((7, 620, 900))
        by_id("plan").click()
        by_id("reset").click()
        return defaults()

    checks = [
        defaults,
        lambda: plan((6, 625, 750), "3750 mL / 5 bottles"),
        lambda: plan((2, 500, 0), "Invalid"),
        lambda: plan((3, 410, 500), "1230 mL / 3 bottles"),
        lambda: plan((4, "", 600), "Invalid"),
        edit,
        lambda: plan((1.5, 800, 400), "Invalid"),
        reset,
    ]
    outcomes = []
    for case in checks:
        try:
            outcomes.append(case())
        except Exception:
            outcomes.append(False)
    return outcomes
