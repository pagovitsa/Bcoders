"""Synthetic controls only. Use the same Python as verify.py."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

from verify import METRICS, oracle, run, verify


assert oracle("shelf", 237, 32, 1) == ("66", "21")
assert oracle("kiln", 73, 24, 1) == ("4", "19")
assert oracle("choir", 37, 8, 1) == ("6", "1")
assert oracle("choir", 36, 8, 1) == ("6", "0")

TEMPLATE = """<!doctype html><meta charset=utf-8>
<style>body{margin:0}input{display:block}</style>
<label>Πλήθος<input type=number data-testid=x id=x required step=1 FIRST></label>
<label>Μέγεθος<input type=number data-testid=y id=y required step=1 SECOND></label>
<label>Κράτηση<input type=checkbox data-testid=z id=z></label>
<button data-testid=reset onclick="start()">Επαναφορά</button>
<p aria-live=polite><b id=a data-testid=main></b> <b id=b data-testid=secondary></b>
<b id=c data-testid=extra></b></p><div id=e data-testid=error></div>
<script>
function render(){
  const valid = x.validity.valid && y.validity.valid
  e.textContent = valid ? '' : 'Διόρθωση'
  if(!valid){a.textContent=b.textContent=c.textContent='';return}
  const n=+x.value, size=+y.value, reserve=+z.checked, cap=size-reserve
  COMPUTE
  c.textContent='Χώρος '+b.textContent
}
function start(){x.value=x.defaultValue;y.value=y.defaultValue;z.checked=false;render()}
document.oninput=render;start()
</script>"""

FIXTURES = {
    "shelf": ("min=40 max=600 value=237", "min=5 max=120 value=32",
              "const mm = n*10 - reserve*n; a.textContent=Math.floor(mm/size); b.textContent=mm-a.textContent*size"),
    "kiln": ("min=1 max=900 value=73", "min=2 max=80 value=24",
             "a.textContent=Math.ceil(n/cap); b.textContent=(cap-n%cap)%cap"),
    "choir": ("min=3 max=240 value=37", "min=2 max=24 value=8",
              "a.textContent=Math.ceil(n/cap); b.textContent=n-Math.floor(n/a.textContent)*a.textContent"),
}

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    for kind, (x, y, calc) in FIXTURES.items():
        good = TEMPLATE.replace("FIRST", x).replace("SECOND", y).replace("COMPUTE", calc)
        mutant = (good.replace("reserve=+z.checked", "reserve=0")
                  .replace("a.textContent=b.textContent=c.textContent='';", "")
                  .replace("margin:0", "margin:0;min-width:500px")
                  .replace("'Χώρος '+b.textContent", "z.checked?'Α':'Β'")
                  .replace('onclick="start()"', 'onclick="render()"')
                  .replace("data-testid=y", "tabindex=-1 data-testid=y"))
        app = Path(tmp) / kind
        out = app / "reports"
        (app / "out").mkdir(parents=True)
        (app / "out/index.html").write_text(good)
        (app / "index.html").write_text(mutant)
        verify(browser, app, out, kind)
        report = json.loads((out / "report.json").read_text())
        ok, bad = report["next"], report["portable"]
        assert not ok["errors"] and not bad["errors"], (ok["errors"], bad["errors"])
        assert all(ok[k] == 1 for k in METRICS) and ok["numeric"] and ok["live"], ok
        assert not ok["primary_failure"] and not ok["stale_any"]
        assert 0 < bad["valid"] < 1 and bad["primary_failure"]
        assert bad["invalid"] == bad["reset"] == bad["extra"] == 0
        assert bad["stale"] and bad["stale_any"] and all(r["stale"] for r in bad["invalid_cases"])
        assert bad["layout"] == 1 / 3 and not bad["checks"]["tab_y"]
        assert len(json.loads((out / "jury.json").read_text())["cases"]) == 4
        for name in ("desktop.png", "phone.png"):
            assert (out / name).stat().st_size > 0
        print(kind, "OK")
        # One wrong remainder must not be reported as a wrong group count.
        if kind == "choir":
            wrong = good.replace("b.textContent=n-", "b.textContent=(n===23?1:0)+n-")
            (app / "index.html").write_text(wrong)
            secondary = run(browser, app, kind, portable=True)
            assert not secondary["errors"] and not secondary["primary_failure"]
            assert secondary["valid"] == 10 / 11 and secondary["invalid"] == 1
            print("isolated remainder error OK")
    browser.close()
