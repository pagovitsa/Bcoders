"""Count date-bearing prints in downloaded SVGs. Descriptive only, after the freeze."""
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from measure import serve, start, details, download, preview, raster, sync_playwright


def describe(browser, project):
    studio = project / "app" / "studio"
    out = project / "out"
    files = [f for f in studio.rglob("*") if f.is_file()]
    results = {
        "source_nonempty_lines": sum(bool(s.strip()) for f in files for s in f.read_text().splitlines()),
        "export_bytes": sum(f.stat().st_size for f in out.rglob("*") if f.is_file()),
        "html_bytes": (project / "index.html").stat().st_size,
        "sheet_dates": {},
    }
    with serve(out) as url:
        page = browser.new_page()
        page.set_default_timeout(12000)
        start(page, url)
        page.get_by_test_id("bonus").click()
        for title in ("Ηχώ", "Η συναυλία της παρέας", "Ω" * 36):
            details(page, "title", title)
            xml = download(page)
            assert raster(page, xml) == raster(page, preview(page))
            texts = ["".join(el.itertext()) for el in ET.fromstring(xml).iter("{http://www.w3.org/2000/svg}text")]
            results["sheet_dates"][title] = "".join(texts).count("18.07.2027")
        page.close()
    return results


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
        print(json.dumps({Path(p).name:describe(browser, Path(p)) for p in sys.argv[1:]},
                         ensure_ascii=False, indent=2))
        browser.close()
