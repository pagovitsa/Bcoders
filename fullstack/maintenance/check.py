import sys
sys.path.insert(0,"/opt/bcoders/python")
from playwright.sync_api import sync_playwright,expect
phase=sys.argv[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    page=browser.new_page()
    page.goto('http://127.0.0.1:39141/')
    expect(page.locator("li h2")).to_have_text(["Η μεγάλη αίθουσα","Το καμίνι","Ο αργαλειός"])
    page.get_by_text("Μικρότερη διάρκεια").click()
    expect(page).to_have_url("http://127.0.0.1:39141/?order=short")
    expect(page.locator("li")).to_have_count(3)
    values=page.locator("li").evaluate_all("rows=>rows.map(r=>Number(r.dataset.minutes))")
    assert values==([12,2,5] if phase=="baseline" else [2,5,12]),values
    if phase=="second":
        expect(page.locator("details")).to_have_count(1)
        page.get_by_text("Απομαγνητοφώνηση").click()
        expect(page.get_by_text("Ήχος δοκιμής")).to_be_visible()
    browser.close()
    print("MUSEUM",phase,values)
