"""Play back the accepted interaction contract inside an offline Chromium sandbox."""
import json
import sys
import tkinter as tk
from pathlib import Path

sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import sync_playwright

delivery = Path("/run/bc-view-data/hotel.json")
origin = "https://hotel.invalid/"
root = tk.Tk()
root.overrideredirect(True)
root.geometry("1670x884+0+0")
screen = tk.Canvas(root, width=1670, height=884, bg="#0b111c", highlightthickness=0)
screen.pack()
screens = [(0, 1280), (1280, 390)]
images = []
for x, width in screens:
    screen.create_text(x + width//2, 410, text="Προετοιμασία προεπισκόπησης…",
                       fill="white", font=("DejaVu Sans", -16))
root.update()


def demo(context, item):
    def offline(route):
        if route.request.url == origin and route.request.method == "GET":
            route.fulfill(content_type="text/html; charset=utf-8", body=item["html"])
        else:
            route.abort()

    context.route("**/*", offline)
    context.route_web_socket("**/*", lambda ws: ws.close())
    pages = []
    for _, width in screens:
        page = context.new_page()
        page.set_viewport_size({"width":width, "height":844})
        page.set_default_timeout(10000)
        page.goto(origin)
        page.get_by_test_id("room-cove").wait_for()
        pages.append(page)
    source = "Pro" if item["origin"] == "CODEX_PRO" else "Τοπικό δείγμα"
    steps = [
        ("Αρχική οθόνη", lambda p: p.get_by_test_id("reset").click()),
        ("3 επισκέπτες", lambda p: p.get_by_test_id("guests").fill("3")),
        ("4 νύχτες", lambda p: p.get_by_test_id("nights").fill("4")),
        ("Δωμάτια με θέα", lambda p: p.get_by_test_id("sea").check()),
        ("Αποτελέσματα", lambda p: p.get_by_test_id("results").evaluate("el => el.scrollIntoView()")),
        ("Αρχική επιλογή", lambda p: p.get_by_test_id("reset").click()),
    ]
    while delivery.stat().st_mtime_ns == version:
        for index, (label, action) in enumerate(steps, start=1):
            if delivery.stat().st_mtime_ns != version:
                return
            frames = []
            for page in pages:
                action(page)
                if label != "Αποτελέσματα":
                    page.evaluate("window.scrollTo(0,0)")
                frames.append(tk.PhotoImage(data=page.screenshot(animations="disabled")))
            screen.delete("all")
            images[:] = frames
            for (x, width), frame in zip(screens, frames):
                screen.create_image(x, 40, anchor="nw", image=frame)
                screen.create_text(x+width//2, 20, text=f"{source}  ·  {item['digest'][:7]}  /  {index}  {label}",
                                   fill="#7be7cc", font=("DejaVu Sans", -14))
            root.update()
            root.after(5500, root.quit)
            root.mainloop()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/opt/codex-chromium/chrome", chromium_sandbox=True)
    while True:
        if not delivery.is_file():
            root.after(3000, root.quit)
            root.mainloop()
            continue
        version = delivery.stat().st_mtime_ns
        data = json.loads(delivery.read_text())
        context = browser.new_context(service_workers="block", accept_downloads=False, locale="el-GR")
        try:
            demo(context, data)
        finally:
            context.close()
