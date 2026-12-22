"""Blind, offline acceptance of two delivered prototype ZIPs inside private-lab."""
import argparse
import base64
import io
import json
import mimetypes
import os
from pathlib import Path
import socket
import struct
import sys
from urllib.parse import urlsplit
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(ROOT / "office/qa"), str(HERE)]
import worker
from playwright.sync_api import expect, sync_playwright

SIZES = ((390, 844), (768, 1024), (1280, 840))
SOURCE = "app/studio/Studio.tsx"
LOCK = (ROOT / "experiments/offices/base/package-lock.json").read_bytes()
AXE = Path("/opt/bcoders/tools/node_modules/axe-core/axe.min.js").read_text()


def unpack(raw, hashes):
    job = dict(hash=hashes["digest"], sourceHash=hashes["sourceHash"], checks=[],
               artifact=base64.b64encode(raw).decode())
    worker.validate(json.dumps(job).encode() + b"\n")
    with ZipFile(io.BytesIO(raw)) as archive:
        assert archive.read("package-lock.json") == LOCK
        assets = {s[4:]: archive.read(s) for s in archive.namelist() if s.startswith("out/")}
        assert assets["index.html"]
        return archive.read(SOURCE).decode(), {"index.html": archive.read("index.html")}, assets


def load(path):
    hashes = json.loads(path.with_suffix(".json").read_bytes(), object_pairs_hook=worker.unique)
    assert 0 < path.stat().st_size <= 8_000_000
    return hashes, unpack(path.read_bytes(), hashes)


def rebuild(source):
    # Only the disposable lab worker sees the changed TSX. Never run archive scripts here.
    with socket.socket(socket.AF_UNIX) as build:
        build.settimeout(165)
        build.connect("/run/bc-build.sock")
        build.sendall(json.dumps(dict(fixture="office", source=source)).encode() + b"\n")
        with build.makefile("rb") as stream:
            line = stream.readline(12_000_001)
    assert line.endswith(b"\n") and len(line) <= 12_000_000
    result = json.loads(line, object_pairs_hook=worker.unique)
    assert result.get("ok") is True, "variant build"
    raw = base64.b64decode(result["artifact"], validate=True)
    digest = worker.sha(source.encode())
    _, portable, assets = unpack(raw, dict(digest=result["hash"], sourceHash=digest))
    return digest, portable, assets


def disable_click(portable, key):
    script = """<script>
        addEventListener("click", event => {
            if (event.target.closest('[data-testid="%s"]')) {
                document.documentElement.dataset.blockedClick = "yes";
                event.stopImmediatePropagation();
                event.preventDefault();
            }
        }, true);
    </script>""" % key
    body = portable["index.html"]
    assert body.count(b"</body>") == 1
    return {"index.html": body.replace(b"</body>", script.encode() + b"</body>")}


def exercise(browser, cases, files, size, version, data, *, mutant=None, capture=False):
    width, height = size
    touch = width != 1280
    context = browser.new_context(viewport={"width": width, "height": height}, locale="el-GR",
                                  offline=True, is_mobile=touch, has_touch=touch,
                                  accept_downloads=False, service_workers="block")
    errors = set()

    def serve(route):
        req = route.request
        key = urlsplit(req.url).path[1:] or "index.html"
        if not req.url.startswith(worker.URL) or req.method != "GET" or key not in files:
            errors.add("blocked-request")
            return route.abort()
        policy = worker.POLICY.replace("'unsafe-inline'", "'unsafe-inline' 'self'")
        route.fulfill(body=files[key], content_type=mimetypes.guess_type(key)[0] or "application/octet-stream",
                      headers={"Content-Security-Policy": policy, "Cache-Control": "no-store"})

    def block_socket(ws):
        errors.add("socket")
        ws.close()

    context.route("**/*", serve)
    context.route_web_socket("**/*", block_socket)
    page = context.new_page()
    context.on("page", lambda _: errors.add("popup"))
    page.on("pageerror", lambda _: errors.add("script"))
    page.on("console", lambda m: errors.add("console") if m.type == "error" else None)
    page.on("download", lambda _: errors.add("download"))
    page.set_default_timeout(4000)
    try:
        assert page.goto(worker.URL).ok
        expect(page.locator("main[data-ready=true]")).to_be_visible()
        session = context.new_cdp_session(page)

        def audit():
            worker.audit(session, AXE, width)

        audit()
        png = None
        if capture:
            png = page.screenshot(type="png", animations="disabled", scale="css")
            assert png.startswith(b"\x89PNG\r\n\x1a\n") and struct.unpack(">II", png[16:24]) == size
        try:
            cases.check(page, version, data, touch, audit)
        except cases.MutantDetected:
            if not mutant:
                raise
            expect(page.locator("html")).to_have_attribute(mutant, "yes")
        else:
            assert not mutant, "mutant escaped"
        assert page.url == worker.URL and len(page.frames) == 1
    finally:
        context.close()
        assert not errors, errors
    return png


def judge(browser, args, cases, sample, pictures):
    versions = []
    for version, path in enumerate([args.first, args.second], 1):
        hashes, (source, portable, assets) = load(path)
        print(f"QA v{version} · {hashes['digest']}", file=sys.stderr, flush=True)
        changed = cases.replace(source, sample["given"], sample["variant"])
        assert changed != source
        variant_hash, alt_portable, alt_assets = rebuild(changed)
        for label, files, data in [
            ("portable", portable, "given"), ("next", assets, "given"),
            ("portable", alt_portable, "variant"), ("next", alt_assets, "variant")
        ]:
            for size in SIZES:
                capture = version == 2 and files is portable
                print("QA", label, data, size, file=sys.stderr, flush=True)
                png = exercise(browser, cases, files, size, version, sample[data], capture=capture)
                if capture:
                    pictures[f"{size[0]}x{size[1]}.png"] = png
        broken = disable_click(portable, cases.MUTATE_ID)
        exercise(browser, cases, broken, SIZES[0], version, sample["given"], mutant="data-blocked-click")
        if args.project == "repairs":
            exercise(browser, cases, cases.read_once(portable), SIZES[0], version, sample["given"],
                     mutant="data-lost")
            exercise(browser, cases, cases.stale_technician(portable), SIZES[0], version, sample["given"],
                     mutant="data-swapped")
        exercise(browser, cases, portable, SIZES[0], version, sample["given"])
        checks = ["next", "portable", "keyboard", "touch", "reload"]
        checks += (["clear", "empty", "second-reload", "second-reload-mutation-rejected",
                    "technician-swap-mutation-rejected"]
                   if args.project == "repairs" else ["queue", "borrower"])
        checks += ["axe", "variant", "mutation-rejected", "recheck"]
        if version == 2:
            checks.append("status" if args.project == "repairs" else "cancel")
        versions.append(dict(version=version, digest=hashes["digest"], sourceHash=hashes["sourceHash"],
                             variantSourceHash=variant_hash, checks=checks, views=[f"{w}x{h}" for w, h in SIZES]))
    assert versions[0]["sourceHash"] != versions[1]["sourceHash"]
    original, (_, portable, _) = load(args.first)
    assert original["digest"] == versions[0]["digest"]
    exercise(browser, cases, portable, SIZES[2], 1, sample["given"])
    return versions


def main():
    if not __debug__ or os.geteuid() == 0 or not Path("/run/p1-lab").is_file():
        raise SystemExit("Require non-root private-lab")
    assert [name for _, name in socket.if_nameindex()] == ["lo"]
    parser = argparse.ArgumentParser()
    parser.add_argument("first", type=Path)
    parser.add_argument("second", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--project", choices=("repairs", "library"), default="repairs")
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    args.output.mkdir(mode=0o700)
    cases = __import__(args.project)
    fixture = (HERE / f"{args.project}.json").read_bytes()
    sample = json.loads(fixture, object_pairs_hook=worker.unique)
    pictures = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True,
                                     args=["--host-resolver-rules=MAP * ~NOTFOUND"])
        versions = judge(browser, args, cases, sample, pictures)
        summary = dict(schema=1, project=args.project, passed=True, browser=browser.version,
                       fixtureHash=worker.sha(fixture), suiteHash=worker.sha(Path(__file__).read_bytes()),
                       caseHash=worker.sha(Path(cases.__file__).read_bytes()),
                       workerHash=worker.sha(Path(worker.__file__).read_bytes()),
                       versions=versions, rollback=versions[0]["digest"],
                       screenshots={name: worker.sha(png) for name, png in pictures.items()})
        browser.close()
    text = json.dumps(summary, separators=(",", ":"))
    files = {"summary.json": (text + "\n").encode(), **pictures}
    for name, content in files.items():
        (args.output / name).write_bytes(content)
    print("PLAN8_QA", text)
    if args.emit:
        buf = io.BytesIO()
        with ZipFile(buf, "w", ZIP_DEFLATED) as archive:
            for name, content in files.items():
                archive.writestr(name, content)
        print("PLAN8_EVIDENCE", base64.b64encode(buf.getvalue()).decode())


if __name__ == "__main__":
    main()
