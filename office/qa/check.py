"""Synthetic checks. Run offline as a non-root user in a separate network namespace."""
import base64
import hashlib
import io
import json
from pathlib import Path
import struct
import subprocess
import sys
import zipfile

SOURCE = b"export default function Studio() {return <main>Sample</main>}"
HTML = """<!doctype html><html lang="el"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Δοκιμή</title>
<style>input,button{display:block;color:#222;background:white;font-size:18px}</style>
<body><div id="root"><main><h1>Κατάλογος</h1>
<label for="item">Όνομα</label><input id="item" data-testid="item">
<button data-testid="save" type="button">Αποθήκευση</button>
<p aria-live="polite" data-testid="output">Αρχή</p></main></div>
<script>document.querySelector("button").onclick = () => {
document.querySelector("p").textContent = document.querySelector("input").value
}</script></body></html>"""
STEPS = [{"id": "item", "action": "visible", "value": ""},
         {"id": "item", "action": "fill", "value": "Νέα εγγραφή"},
         {"id": "save", "action": "click", "value": ""},
         {"id": "output", "action": "text", "value": "Νέα εγγραφή"}]


def package(html=HTML, extra=None):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("index.html", html)
        z.writestr("app/studio/Studio.tsx", SOURCE)
        if extra:
            z.writestr(extra, "test")
    raw = buf.getvalue()
    return dict(artifact=base64.b64encode(raw).decode(), hash=hashlib.sha256(raw).hexdigest(),
                sourceHash=hashlib.sha256(SOURCE).hexdigest(), checks=STEPS)


def check(name, job, ok, passed):
    p = subprocess.run([sys.executable, "-IB", str(Path(__file__).with_name("worker.py"))],
                       input=json.dumps(job).encode() + b"\n", capture_output=True, timeout=100, check=True)
    assert p.stdout.count(b"\n") == 1 and len(p.stdout) <= 10_000_000 and not p.stderr
    reply = json.loads(p.stdout)
    assert (reply["ok"], reply["passed"]) == (ok, passed), (name, reply["reason"])
    if passed:
        assert reply["hash"] == job["hash"] and reply["checks"] == 3 * (3 + bool(job["checks"]) + len(job["checks"]))
        for key, size in (("desktop", (1280, 840)), ("mobile", (390, 844))):
            png = base64.b64decode(reply[key], validate=True)
            assert png.startswith(b"\x89PNG\r\n\x1a\n") and struct.unpack(">II", png[16:24]) == size
    else:
        assert reply["reason"] and "marker.invalid" not in reply["reason"]
    print(name, "PASS", reply["checks"], flush=True)


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit(1)
    job = package()
    check("interactions", job, True, True)
    check("empty checks", dict(job, checks=[]), True, True)
    check("wrong digest", dict(job, hash="0" * 64), False, False)
    check("wrong source", dict(job, sourceHash="0" * 64), False, False)
    check("unsafe path", package(extra="../x"), False, False)
    check("untrusted action", dict(job, checks=[{"id": "save", "action": "eval", "value": "bad"}]), False, False)
    check("invalid id", dict(job, checks=[{"id": "x >> body", "action": "click"}]), False, False)
    check("too many", dict(job, checks=STEPS * 4), False, False)
    check("wrong count", dict(job, checks=[dict(STEPS[1], value="10"), STEPS[2], dict(STEPS[3], value="1")]), True, False)
    check("broken application", package(HTML.replace(".onclick", ".removed")), True, False)
    check("network", package(HTML.replace("</main>", '<img alt="" src="https://marker.invalid/x"></main>')), True, False)
    check("mobile overflow", package(HTML.replace("</style>", "main{min-width:500px}</style>")), True, False)
    check("unlabeled field", package(HTML.replace('for="item"', 'for="other"')), True, False)
