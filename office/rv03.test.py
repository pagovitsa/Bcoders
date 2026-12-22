"""RV-03. Run with the same isolated environment as qa/check.py."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / "qa"))
from check import HTML, STEPS, check, package

if not __debug__:
    raise SystemExit(1)

counter = HTML.split("<script>")[0] + """<script>
const output = document.querySelector("p")
output.textContent = localStorage.count || "0"
document.querySelector("button").onclick = () => {
    output.textContent = Number(output.textContent) + 1
    localStorage.count = output.textContent
}
</script></body></html>"""
memory = counter.replace("localStorage.count = output.textContent", "")
add, one = STEPS[2], dict(STEPS[3], value="1")
two = dict(one, value="2")

for action in ("reload", "second-tab"):
    start = [add, one, dict(add, action=action)]
    check(action + " blind rewrite", dict(package(memory), checks=start + [add, one]), False, False)
    steps = start + [one, add, two]
    reply = check(action + " memory only", dict(package(memory), checks=steps), True, False)
    assert reply["reason"].count("Αστοχία στο βήμα 4.") == 3, reply["reason"]
    check(action + " saved", dict(package(counter), checks=steps), True, True)
