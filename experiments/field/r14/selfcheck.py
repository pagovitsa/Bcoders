"""Synthetic controls only. Run with the same Python as verify.py."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from verify import oracle


assert oracle("light", 1380, 60, 0) == ("00:00", "1")
assert oracle("light", 1439, 180, 1) == ("06:14", "1")
assert oracle("ferry", 7, 5, 1) == ("0", "0")
assert oracle("ferry", 33, 6, 1) == ("5", "5")

GOOD = """<meta charset=utf-8><style>body{margin:0}input{display:block}</style>
<h1>Δείγμα</h1>
<label>Σελίδες<input type=number min=1 max=64 data-testid=x id=x></label>
<label>Έντυπα<input type=number min=1 max=40 data-testid=y id=y></label>
<label>Επιλογή<input type=checkbox data-testid=z id=z></label>
<button data-testid=reset onclick="start()">Επαναφορά</button>
<p aria-live=polite><b id=a data-testid=main></b> <b id=b data-testid=secondary></b>
<b id=c data-testid=extra></b></p><div id=e data-testid=error></div>
<script>
function render(){
  const valid = x.value && y.value && x.validity.valid && y.validity.valid
  e.textContent = valid ? '' : 'Λάθος'
  if(!valid){a.textContent=b.textContent=c.textContent='';return}
  const size = z.checked ? 8 : 4
  a.textContent = Math.ceil(+x.value / size) * +y.value
  b.textContent = +a.textContent * size - +x.value * +y.value
  c.textContent = 'Προτείνουμε '+b.textContent
}
function start(){x.value=14;y.value=8;z.checked=false;render()}
document.oninput=render;start()
</script>"""

with TemporaryDirectory() as tmp:
    app = Path(tmp)
    (app / "out").mkdir()
    (app / "out/index.html").write_text(GOOD)
    bad = (GOOD.replace("Math.ceil", "Math.floor").replace("margin:0", "margin:0;min-width:500px")
           .replace("a.textContent=b.textContent=c.textContent='';", "")
           .replace("'Προτείνουμε '+b.textContent", "'Προτείνουμε 1'")
           .replace('onclick="start()"', 'onclick="render()"'))
    (app / "index.html").write_text(bad)
    out = app / "results"
    subprocess.run([sys.executable, Path(__file__).with_name("verify.py"), app, out, "print"], check=True)
    report = json.loads((out / "report.json").read_text())
    ok, mutant = report["next"], report["portable"]
    assert not ok["errors"] and not mutant["errors"]
    assert all(ok[k] == 1 for k in ("valid", "reset", "invalid", "dynamic", "layout", "access"))
    assert mutant["valid"] == 3 / 8 and mutant["primary_failure"]
    assert mutant["invalid"] == mutant["reset"] == 0 and all(r["stale"] for r in mutant["invalid_cases"])
    assert mutant["layout"] == 1 / 3 and not mutant["dynamic"]
    assert len(json.loads((out / "jury.json").read_text())["cases"]) == 3
    for name in ("desktop.png", "phone.png"):
        assert (out / name).stat().st_size > 0
