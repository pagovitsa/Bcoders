"""Private acceptance checks. Caller supplies a synchronous Playwright browser and a local URL."""

import json
import re
import time
import unicodedata
from urllib.parse import urlsplit


SIZES = ((390, 844), (768, 1024), (1280, 840))
REPAIRS = (
    [(1, "Laptop", "Άννα", "Ανοιχτή"), (2, "Laptop", "Πέτρος", "Σε εξέλιξη"),
     (3, "Tablet", "Άννα", "Σε εξέλιξη")],
    [(46, "Camera Mini", "Θάλεια", "Αναμονή"), (73, "Camera Plus", "Σίμος", "Παραλαβή"),
     (29, "Monitor", "Θάλεια", "Παραλαβή")],
)
START = ("Εύα", ["Νίκος", "Άννα"])

# Observe storage without forcing a key name or a serialization format.
INIT = """
(() => {
  const proto = Storage.prototype;
  const {getItem, setItem, removeItem, clear} = proto;
  const seen = new WeakMap();
  function reads(store) {
    if (!seen.has(store)) seen.set(store, new Set());
    return seen.get(store);
  }
  proto.getItem = function(k) {
    reads(this).add(String(k));
    return getItem.call(this,k);
  };
  function before(store,k,value) {
    const saved = getItem.call(store,k);
    if (saved !== null && saved !== value && !reads(store).has(String(k)))
      window.__prematureWrite = true;
    reads(store).add(String(k));
  }
  proto.setItem = function(k,v) {
    before(this,k,String(v));
    return setItem.call(this,k,v);
  };
  proto.removeItem = function(k) {
    before(this,k,null);
    return removeItem.call(this,k);
  };
  proto.clear = function() {
    for (let i=0; i<this.length; i++) before(this,this.key(i),null);
    return clear.call(this);
  };
})();
"""

SNAPSHOT = """
() => {
  const root = document.documentElement;
  let issue = root.scrollWidth > root.clientWidth + 1 ||
              document.body.scrollWidth > root.clientWidth + 1 ? 'horizontal overflow' : '';
  if (window.__prematureWrite) issue = 'changed saved value before reading';
  const text = {}, value = {};
  for (const el of document.querySelectorAll('[data-testid]')) {
    if (!el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const id = el.dataset.testid;
    if (Object.hasOwn(text,id)) issue = 'duplicate visible test id';
    if (box.left < -1 || box.right > root.clientWidth + 1) issue = 'control outside viewport';
    text[id] = el.innerText.trim();
    if (el.tagName === 'SELECT') value[id] = el.selectedOptions[0]?.label.trim() || '';
    if (el.tagName === 'INPUT') value[id] = el.value;
  }
  return {issue,text,value,body:document.body.innerText};
}
"""


def require(condition, reason):
    if not condition:
        raise AssertionError(reason)


def folded(text):
    return "".join(c for c in unicodedata.normalize("NFD", " ".join(text.split()).casefold())
                   if not unicodedata.combining(c))


class Scenario:
    def __init__(self, page, version, variant):
        self.page, self.version, self.variant = page, version, variant
        self.rows = REPAIRS[variant]
        self.step = "open"

    def mounted(self):
        self.page.get_by_test_id("count").first.wait_for(state="visible")
        self.page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))")

    def reload(self):
        self.step = "first read after reload"
        self.page.reload(wait_until="load")
        self.mounted()

    def check(self, verify):
        # Retry ordinary reactive renders. After reload take one snapshot before interacting.
        until = time.monotonic() + (0 if self.step.startswith("first read") else .38)
        while True:
            snapshot = self.page.evaluate(SNAPSHOT)
            try:
                require(not snapshot["issue"], snapshot["issue"])
                verify(snapshot["text"], snapshot["value"], snapshot["body"])
                return
            except AssertionError:
                if time.monotonic() >= until:
                    raise
                self.page.evaluate("() => new Promise(done => requestAnimationFrame(done))")

    def control(self, key, touch):
        self.step = key + (" touch" if touch else " keyboard")
        loc = self.page.get_by_test_id(key)
        require(loc.is_visible(), "missing or hidden control")
        if touch:
            loc.tap()
        else:
            for _ in range(16):
                if loc.evaluate("e => e === document.activeElement"):
                    break
                self.page.keyboard.press("Tab")
            else:
                raise AssertionError("unreachable by Tab")
        return loc

    def input(self, key, content, touch=False):
        loc = self.control(key, touch)
        if touch:
            loc.fill(content)
        else:
            self.page.keyboard.press("Control+a")
            if content:
                self.page.keyboard.insert_text(content)
            else:
                self.page.keyboard.press("Backspace")

    def choose(self, key, label, touch=False):
        loc = self.control(key, touch)
        options, current = loc.evaluate("""e => [
            Array.from(e.options).filter(o => !o.disabled).map(o => o.label.trim()),
            e.selectedOptions[0]?.label.trim()]""")
        require(options.count(label) == 1, "missing or duplicate option")
        if touch:
            # Native Chromium picker options are outside the DOM.
            self.page.keyboard.press("Escape")
            loc.select_option(label=label)
        else:
            delta = options.index(label) - (options.index(current) if current in options else -1)
            for _ in range(abs(delta)):
                self.page.keyboard.press("ArrowDown" if delta > 0 else "ArrowUp")

    def press(self, key, touch=False):
        self.control(key, touch)
        if not touch:
            self.page.keyboard.press("Enter")

    def repairs(self, query="", tech="", status=""):
        expected = {f"row-{num}": (num, device, who, state)
                    for num, device, who, state in self.rows
                    if query.casefold() in device.casefold() and (not tech or tech == who)
                    and (not status or status == state)}

        def verify(text, value, body):
            require(value.get("search") == query, "search value")
            for key, chosen, index in [("technician", tech, 2), ("status", status, 3)]:
                if key == "status" and self.version < 2:
                    continue
                require(key in value, "missing " + key)
                if chosen:
                    require(value[key] == chosen, key + " value")
                else:
                    require(value[key] not in {r[index] for r in self.rows}, key + " not cleared")
            require(text.get("count") == str(len(expected)), "result count")
            require({k for k in text if k.startswith("row-")} == set(expected), "visible row ids")
            for key, (num, device, who, state) in expected.items():
                line = folded(text[key])
                require(re.search(rf"(?<!\d){num}(?!\d)", line), "row number")
                require(all(folded(field) in line for field in (device, who, state)), "row fields")
            require(bool(text.get("empty")) == (not expected), "empty result message")

        self.check(verify)

    def search_and_save(self):
        self.repairs()
        q = "ame" if self.variant else "lap"
        who = self.rows[0][2]
        self.input("search", q)
        self.repairs(q)
        self.choose("technician", who)
        self.repairs(q, who)
        self.reload()
        self.repairs(q, who)
        self.press("clear")
        self.repairs()
        self.reload()
        self.repairs()

    def no_matches(self):
        self.repairs()
        q, who = self.rows[2][1], self.rows[1][2]
        self.input("search", q, True)
        self.repairs(q)
        self.choose("technician", who, True)
        self.repairs(q, who)
        self.press("clear", True)
        self.repairs()
        self.input("search", who)
        self.repairs(who)

    def status(self):
        self.repairs()
        who, state = self.rows[2][2:]
        q = "Mini" if self.variant else "lap"
        self.choose("technician", who, True)
        self.repairs(tech=who)
        self.choose("status", state)
        self.repairs("", who, state)
        self.reload()
        self.repairs("", who, state)
        self.input("search", q)
        self.repairs(q, who, state)
        self.choose("status", self.rows[0][3], True)
        self.repairs(q, who, self.rows[0][3])
        self.reload()
        self.repairs(q, who, self.rows[0][3])
        self.press("clear", True)
        self.repairs()
        self.reload()
        self.repairs()

    def book(self, borrower, waiting, error=False):
        def verify(text, value, body):
            require("το νησι του ηλιου" in folded(body), "book title")
            require("member" in value, "member field")
            if borrower:
                require(text.get("borrower") == borrower, "borrower")
            else:
                require(text.get("borrower") not in self.members, "stale borrower")
            require(text.get("count") == str(len(waiting)), "waiting count")
            queue = {k: v for k, v in text.items() if k.startswith("waiting-")}
            require(queue == {f"waiting-{i}": name for i, name in enumerate(waiting, 1)}, "waiting order")
            if error:
                require(text.get("notice"), "missing rejection notice")

        self.check(verify)

    def reject(self, action, member, expected, touch=False, optional=False):
        self.input("member", member, touch)
        self.step = "reject " + action
        button = self.page.get_by_test_id(action)
        visible = button.is_visible()
        require(optional or visible, "missing action")
        active = visible and button.is_enabled()
        if active:
            self.press(action, touch)
        self.book(*expected, error=active)

    def circulation(self):
        self.book(*START)
        names = ["Φώτης", "Αργυρώ"] if self.variant else ["Λένα"]
        borrower, queue = START[0], START[1].copy()
        for i, name in enumerate(names):
            self.input("member", name, i == 0)
            self.press("reserve", i == 0)
            queue.append(name)
            self.book(borrower, queue)
        self.reload()
        self.book(borrower, queue)
        for i in range(len(queue) + 1):
            self.press("return", i % 2 == 1)
            borrower = queue.pop(0) if queue else None
            self.book(borrower, queue)
        self.reload()
        self.book(None, [])
        self.reject("reserve", names[0], (None, []), optional=True)
        self.reject("loan", "   ", (None, []), True)
        new = "Δώρα" if self.variant else "Σοφία"
        self.input("member", new)
        self.press("loan", True)
        self.book(new, [])
        self.reload()
        self.book(new, [])

    def invalid_reservations(self):
        self.book(*START)
        self.reject("reserve", "ΑΝΝΑ" if self.variant else "ΝΙΚΟΣ", START)
        self.reject("reserve", "ευα", START, True)
        self.reject("reserve", "  ", START)
        self.reject("loan", "Δώρα", START, True, optional=True)
        self.reload()
        self.book(*START)

    def cancellation(self):
        self.book(*START)
        if self.variant:
            self.input("member", "Φώτης", True)
            self.press("reserve", True)
            self.book("Εύα", ["Νίκος", "Άννα", "Φώτης"])
            self.input("member", "αννα")
            self.press("cancel")
            remaining = ["Νίκος", "Φώτης"]
        else:
            self.input("member", "ΝΙΚΟΣ")
            self.press("cancel")
            remaining = ["Άννα"]
        self.book("Εύα", remaining)
        self.reload()
        self.book("Εύα", remaining)
        self.press("return", True)
        self.book(remaining[0], remaining[1:])
        if self.variant:
            self.input("member", "ΦΩΤΗΣ", True)
            self.press("cancel", True)
            self.book(remaining[0], [])
        self.reload()
        self.book(remaining[0], [])

    def invalid_cancellations(self):
        self.book(*START)
        self.reject("cancel", "Νίκο" if self.variant else "Μάνος", START, True)
        self.reject("cancel", "ΕΥΑ", START)
        self.reject("cancel", "", START)
        self.reload()
        self.book(*START)

    members = {"Εύα", "Νίκος", "Άννα", "Λένα", "Φώτης", "Αργυρώ", "Σοφία", "Δώρα"}


def run(browser, url, domain, version, variant=False):
    origin = urlsplit(url)
    if origin.scheme not in ("http", "https") or origin.hostname not in ("localhost", "127.0.0.1", "::1"):
        raise ValueError("A loopback origin is required")
    if version not in (1, 2) or domain not in ("repair", "library"):
        raise ValueError("Unknown version or domain")
    if domain == "repair":
        cases = ["search_and_save", "no_matches"]
        if version == 2:
            cases.append("status")
    else:
        cases = ["circulation", "invalid_reservations"]
        if version == 2:
            cases.extend(["cancellation", "invalid_cancellations"])

    def local_only(route):
        dest = urlsplit(route.request.url)
        if (dest.scheme, dest.netloc) == (origin.scheme, origin.netloc):
            route.continue_()
        else:
            route.abort("blockedbyclient")

    results = []
    for width, height in SIZES:
        for case in cases:
            label = "private" if variant else "standard"
            name = f"{domain}.v{version}.{label}.{width}x{height}.{case}"
            ctx = test = None
            error = ""
            try:
                ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=True,
                                          locale="el-GR", service_workers="block")
                ctx.set_default_timeout(850)
                ctx.set_default_navigation_timeout(3000)
                ctx.route("**/*", local_only)
                ctx.route_web_socket("**/*", lambda ws: ws.close())
                page = ctx.new_page()
                page.add_init_script(script=INIT)
                if domain == "repair" and variant:
                    rows = [dict(zip(("id", "device", "technician", "status"), row)) for row in REPAIRS[1]]
                    page.add_init_script(script="window.__ROWS__ = " + json.dumps(rows) + ";")
                test = Scenario(page, version, variant)
                page.goto(url, wait_until="load")
                test.mounted()
                getattr(test, case)()
            except Exception as exc:
                step = test.step if test else "context"
                reason = str(exc) if isinstance(exc, AssertionError) else type(exc).__name__
                error = f"{step}: {reason}"[:110]
            finally:
                if ctx:
                    ctx.close()
            results.append({"name": name, "ok": not error, "error": error})
    return results
