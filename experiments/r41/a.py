def check(page):
    page.set_default_timeout(500)
    control = page.get_by_test_id
    result = control("result")

    def shows(text):
        result.wait_for(state="visible")
        return result.inner_text().strip() == text

    def initial():
        return (
            control("pages").input_value() == ""
            and control("copies").input_value() == ""
            and control("sides").input_value() == "1"
            and shows("Ready")
        )

    def plan(pages, copies, sides):
        control("pages").fill(pages)
        control("copies").fill(copies)
        control("sides").select_option(value=sides)
        control("plan").click()

    def reset():
        plan("13", "4", "2")
        control("reset").click()
        return initial()

    def order(pages, copies, sides, expected):
        plan(pages, copies, sides)
        return shows(expected)

    cases = [
        initial,
        lambda: order("9", "7", "1", "Sheets 63"),
        lambda: order("0", "4", "1", "Invalid"),
        lambda: order("12", "1", "2", "Sheets 6"),
        lambda: order("6", "2.5", "2", "Invalid"),
        lambda: order("999", "3", "2", "Sheets 1500"),
        lambda: order("1000", "2", "1", "Invalid"),
        reset,
    ]
    scores = []
    for case in cases:
        try:
            scores.append(case())
        except Exception:
            scores.append(False)
    return scores
