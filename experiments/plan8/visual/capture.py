"""Synthetic visual samples, rendered offline. No owner interface or customer data."""
from hashlib import sha256
from html import escape
from pathlib import Path
from playwright.sync_api import sync_playwright

CSS = """
body {font:16px DejaVu Sans;color:#172541;background:#fff;margin:20px}
h1 {font-size:20px}
header,section,footer {display:flex;align-items:center;justify-content:space-between}
header {height:44px}
section {padding:15px 0 12px;border-bottom:1px solid #c9d6db}
footer {padding-top:14px}
button {border:none;background:#15564f;color:white;font:inherit;font-weight:bold;padding:10px 14px;border-radius:6px}
aside {font-weight:bold;font-size:15px}
@media(min-width:601px) {
    body {background:#f4f8ff}
    button {background:#294384}
    body.r button {display:none}
}
"""


def screen(title, query, result, note, action, css=""):
    return f"""<!doctype html><html lang="el"><meta charset="utf-8"><style>{CSS}</style>
    <body class="{css}"><header><h1>{title}</h1><aside>{result}</aside></header>
    <section>{query}</section><footer><span>{note}</span><button>{action}</button></footer></body></html>"""


R = ("Επισκευές", "Tablet · Τεχνικός Πέτρος", "0 αποτελέσματα", "Δεν βρέθηκε συσκευή.", "Καθαρισμός")
L = ("Βιβλιοθήκη", "Οδύσσεια · Επιλεγμένο μέλος Μ-43", "2 κρατήσεις", "Σειρά αναμονής Μ-34 → Μ-43", "Ακύρωση Μ-43")
CASES = {
    "A": (600, screen(*R, "r")),
    "B": (601, screen(*R, "r")),
    "C": (601, screen(*R)),
    "D": (600, screen(R[0], R[1], "1 αποτέλεσμα", *R[3:])),
    "E": (601, screen(*L[:-1], "Ακύρωση Μ-34")),
    "F": (600, screen(*L)),
    "G": (600, screen(*L[:2], "3 κρατήσεις", *L[3:])),
    "H": (601, screen(*L)),
}


def capture(browser, order):
    page = browser.new_page(viewport={"width": 1244, "height": 1060}, offline=True)
    html = """<style>body{display:grid;grid-template-columns:repeat(2,601px);gap:12px;
      margin:12px;background:#d6dfe8}b{display:block;height:28px;font:700 18px DejaVu Sans}
      iframe{border:0;display:block}</style>"""
    for key in order:
        width, doc = CASES[key]
        html += f'<div><b>{key} · {width}px</b><iframe width="{width}" height="216" srcdoc="{escape(doc)}"></iframe></div>'
    page.set_content(html, wait_until="load")
    for key, frame in zip(order, page.frames[1:], strict=True):
        assert frame.evaluate("innerWidth") == CASES[key][0]
        assert frame.evaluate("document.documentElement.scrollHeight<=innerHeight")
        assert frame.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert frame.get_by_role("button").is_visible() == (key != "B")
        expected = {"D": "1 αποτέλεσμα", "G": "3 κρατήσεις"}.get(key, R[2] if key in "ABC" else L[2])
        assert frame.locator("aside").inner_text() == expected
        if key in "EFGH":
            assert frame.locator("button").inner_text() == ("Ακύρωση Μ-34" if key == "E" else "Ακύρωση Μ-43")
    out = Path(f"{order}.png")
    print(out.name, sha256(page.screenshot(path=out)).hexdigest())
    page.close()


if __name__ == "__main__":
    assert __debug__
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        print(browser.version)
        for order in ["ABCDEFGH", "HGFEDCBA"]:
            capture(browser, order)
        browser.close()
