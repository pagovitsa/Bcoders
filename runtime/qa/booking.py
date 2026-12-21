"""Black-box acceptance of the R27 synthetic hotel export. Run unprivileged in the QA guest."""
import base64
import json
import os
import re
import secrets
import shutil
import socket
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier
from uuid import UUID

from playwright.sync_api import expect, sync_playwright


HOST = "127.0.0.1"
BOOK = "/api/bookings"
ADMIN = "/api/admin/bookings"
ROOMS = {"cove": (2, True, 90), "pine": (4, False, 125), "terrace": (5, True, 180)}
DENIED = (401, 403)
MISSING = (200, 404)


class Client:
    def __init__(self, port, owner):
        self.port = port
        self.origin = f"http://{HOST}:{port}"
        self.owner = owner

    @contextmanager
    def send(self, path, token=None, body=None, *, barrier=None, headers=None):
        fields = {"Authorization": "Bearer " + token} if token else {}
        if body is not None:
            fields.update({"Origin": self.origin, "Content-Type": "application/json"})
        fields.update(headers or {})
        conn = HTTPConnection(HOST, self.port, timeout=4)
        try:
            conn.connect()
            if barrier:
                barrier.wait(timeout=4)
            data = None if body is None else json.dumps(body)
            conn.request("GET" if body is None else "POST", path, data, fields)
            yield conn
        finally:
            conn.close()

    def call(self, path, token=None, body=None, codes=(200,), **options):
        with self.send(path, token, body, **options) as conn:
            response = conn.getresponse()
            raw = response.read(1_048_577)
            assert len(raw) <= 1_048_576 and response.status in codes
            assert self.owner.encode() not in raw
            if response.status >= 400 or not raw or path == "/admin":
                return response.status, raw
            return response.status, json.loads(raw)

    def records(self, token):
        path = ADMIN if token == self.owner else BOOK
        rows = self.call(path, token)[1]["bookings"]
        indexed = {row["id"]: row for row in rows}
        assert len(rows) == len(indexed)
        return indexed

    def search(self, token, stay, expected, sea=False):
        query = {k: stay[k] for k in ("arrival", "departure", "guests")}
        rooms = self.call("/api/availability", token, dict(query, sea=sea))[1]["rooms"]
        assert sorted(r["id"] for r in rooms) == sorted(expected)
        for item in rooms:
            capacity, view, rate = ROOMS[item["id"]]
            assert item["capacity"] == capacity and item["sea"] is view
            check_price(item, query, rate)


@contextmanager
def server(app, tmp, client):
    env = {"HOST": HOST, "PORT": str(client.port), "OUT_DIR": str(app / "out"),
           "DB_PATH": str(tmp / "qa.sqlite"), "ADMIN_FILE": str(tmp / "owner"),
           "HOME": str(tmp), "TZ": "UTC"}
    cmd = [shutil.which("node"), "--permission", f"--allow-fs-read={app}",
           f"--allow-fs-read={tmp}", f"--allow-fs-write={tmp}", str(app / "server.mjs")]
    proc = subprocess.Popen(cmd, cwd=tmp, env=env, stdin=subprocess.DEVNULL,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        deadline = time.monotonic() + 6
        while proc.poll() is None and time.monotonic() < deadline:
            try:
                assert client.call("/health")[1]["ok"] is True
                break
            except ConnectionRefusedError:
                time.sleep(0.05)
        else:
            raise RuntimeError
        yield
        assert proc.poll() is None
    finally:
        proc.kill()
        proc.wait(timeout=4)


def check_price(item, stay, rate):
    nights = (datetime.fromisoformat(stay["departure"]) - datetime.fromisoformat(stay["arrival"])).days
    assert (item["rate"], item["nights"], item["total"]) == (rate, nights, rate * nights)


def check_row(row, stay, cancelled=False):
    assert str(UUID(row["id"])) == row["id"]
    assert all(row[k] == stay[k] for k in ("room", "guests", "arrival", "departure"))
    check_price(row, stay, ROOMS[stay["room"]][2])
    expected = {"cancelled", "canceled"} if cancelled else {"confirmed", "active", "booked"}
    assert row["status"].lower() in expected


def race(api, first, second):
    ready = Barrier(2)

    def submit(request):
        return api.call(BOOK, *request, (200, 201, 409), barrier=ready)

    with ThreadPoolExecutor(max_workers=2) as pool:
        return list(pool.map(submit, [first, second]))


def api_checks(api, date, case):
    owner = api.owner
    with case("sessions"):
        guests = []
        for _ in range(2):
            session = api.call("/api/session", None, {}, (201,))[1]
            assert session["today"] == date(0) and session["token"]
            guests.append(session["token"])
        a, b = guests
        assert a != b and api.records(owner) == {}
    with case("access"):
        api.call(BOOK, codes=DENIED)
        api.call(BOOK, "invalid", codes=DENIED)
        for auth in (None, a):
            api.call(ADMIN, auth, codes=DENIED)
            api.call("/admin", auth, codes=DENIED)
        basic = base64.b64encode(("owner:" + owner).encode()).decode()
        assert b"<" in api.call("/admin", headers={"Authorization": "Basic " + basic})[1]
        api.call("/api/session", None, {}, (400, 403), headers={"Origin": "https://foreign.invalid"})
        api.call("/api/session", None, {}, (400, 415), headers={"Content-Type": "text/plain"})
    stay = dict(room="terrace", arrival=date(16), departure=date(19), guests=5, key="race_one")
    with case("availability"):
        longest = dict(stay, arrival=date(1), departure=date(15), guests=2)
        api.search(a, longest, ROOMS)
        api.search(a, longest, ["cove", "terrace"], sea=True)
        api.search(a, dict(longest, guests=6), [])
        api.search(a, stay, ["terrace"])
    with case("validation"):
        invalid = [{"arrival": date(-1), "departure": date(1)}, {"arrival": date(19)},
                   {"arrival": date(20)}, {"arrival": date(4)}, {"arrival": "2030-02-30"},
                   {"guests": 0}, {"guests": 6}, {"guests": 7}, {"guests": 2.5},
                   {"guests": True}, {"room": "cove"}, {"room": "unknown"},
                   {"key": "short"}, {"key": "a" * 81}, {"key": "not valid"}]
        for bad in invalid:
            api.call(BOOK, a, stay | bad, (400,))
        assert not api.records(owner)
    with case("last-room"):
        requests = [(a, stay), (b, dict(stay, key="race_two"))]
        replies = race(api, *requests)
        assert sorted(code for code, _ in replies) == [201, 409]
        i = 0 if replies[0][0] == 201 else 1
        winner, won = requests[i]
        other = guests[1-i]
        row = replies[i][1]["booking"]
        check_row(row, won)
        rid = row["id"]
        assert set(api.records(owner)) == set(api.records(winner)) == {rid}
        assert not api.records(other)
        api.search(other, stay, [])
    with case("ownership"):
        api.call(f"{BOOK}/{rid}/cancel", other, {}, (404,))
        api.call(f"{ADMIN}/{rid}/cancel", winner, {}, DENIED)
        code, result = api.call("/api/reconcile", other, {"key": won["key"]}, MISSING)
        assert code == 404 or result.get("booking") is None
        assert rid not in str(result) and not api.records(other)
        check_row(api.records(owner)[rid], won)
    with case("adjacent"):
        adjacent = dict(stay, arrival=date(19), departure=date(21), key="adjacent-stay")
        api.search(other, adjacent, ["terrace"])
        next_row = api.call(BOOK, other, adjacent, (201,))[1]["booking"]
        check_row(next_row, adjacent)
        following = next_row["id"]
        overlap = dict(adjacent, arrival=date(18), key="overlap_1")
        api.call(BOOK, other, overlap, (409,))
        assert set(api.records(other)) == {following}
    with case("guest-cancel"):
        api.call(f"{BOOK}/{rid}/cancel", winner, {}, (200, 204))
        api.search(winner, stay, ["terrace"])
        api.search(winner, adjacent, [])
        check_row(api.records(owner)[rid], stay, cancelled=True)
    with case("double-submit"):
        duplicate = dict(stay, room="cove", arrival=date(22), departure=date(23),
                         guests=2, key="double_click")
        pair = race(api, (a, duplicate), (a, duplicate))
        assert sorted(code for code, _ in pair) == [200, 201]
        dup_id = pair[0][1]["booking"]["id"]
        assert pair[1][1]["booking"]["id"] == dup_id
        check_row(api.records(a)[dup_id], duplicate)
        api.call(BOOK, a, dict(duplicate, departure=date(24)), (409,))
        assert set(api.records(owner)) == {rid, following, dup_id}
    with case("lost-response"):
        lost = dict(stay, room="pine", guests=4, key="missing_reply")
        # Deliberately discard the HTTP reply only after a separate reader sees the commit.
        with api.send(BOOK, b, lost):
            deadline = time.monotonic() + 4
            while time.monotonic() < deadline:
                persisted = api.records(owner)
                if len(persisted) == 4:
                    break
                time.sleep(0.05)
            else:
                raise AssertionError
        found = api.call("/api/reconcile", b, {"key": lost["key"]})[1]["booking"]
        check_row(found, lost)
        check_row(persisted[found["id"]], lost)
        assert len(api.records(owner)) == 4
    with case("admin-cancel"):
        api.call(f"{ADMIN}/{following}/cancel", owner, {}, (200, 204))
        check_row(api.records(other)[following], adjacent, cancelled=True)
        api.search(winner, adjacent, ["terrace"])
        return api.records(owner)


def browser_checks(api, date, case):
    errors = set()

    def route(request):
        if request.request.url.startswith(api.origin + "/"):
            return request.continue_()
        errors.add("external")
        request.abort()

    def socket_blocked(ws):
        errors.add("socket")
        ws.close()

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True,
                                      args=["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        ctx = browser.new_context(service_workers="block", accept_downloads=False,
                                  viewport={"width": 1280, "height": 850})
        ctx.route("**/*", route)
        ctx.route_web_socket("**/*", socket_blocked)
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda _: errors.add("page"))
        page.on("dialog", lambda dialog: dialog.accept())
        field = page.get_by_test_id
        with case("ui-desktop"):
            page.goto(api.origin + "/", timeout=10000)
            expect(field("room-cove")).to_be_visible()
            expect(field("reset")).to_have_accessible_name(re.compile("[Α-Ωα-ω]"))
            for name in ("guests", "arrival", "departure", "sea", "language"):
                expect(field(name)).to_have_accessible_name(re.compile(r"\S"))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            before = api.records(api.owner)
            assert not any(key in page.content() for key in before)
            field("departure").fill(date(8))
            field("arrival").fill(date(5))
            field("guests").fill("3")
            field("sea").press("Space")
            expect(field("room-terrace")).to_be_visible()
            expect(field("room-pine")).to_be_hidden()
            expect(field("room-cove")).to_be_hidden()
        with case("ui-language"):
            field("language").press("Enter")
            expect(field("reset")).to_have_accessible_name(re.compile("[a-z]", re.I))
            expect(field("guests")).to_have_value("3")
            expect(field("arrival")).to_have_value(date(5))
            expect(field("departure")).to_have_value(date(8))
            expect(field("sea")).to_be_checked()
            expect(field("total-terrace")).to_contain_text(re.compile(r"\b540\b"))
            field("language").press("Enter")
            expect(field("reset")).to_have_accessible_name(re.compile("[Α-Ωα-ω]"))
        with case("ui-320"):
            page.set_viewport_size({"width": 320, "height": 820})
            field("guests").fill("6")
            expect(field("empty")).to_be_visible()
            field("guests").fill("2")
            field("departure").fill(date(5))
            expect(field("error")).to_be_visible()
            expect(field("book-cove")).to_be_hidden()
            field("departure").fill(date(8))
            expect(field("total-cove")).to_contain_text(re.compile(r"\b270\b"))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with case("ui-book"):
            with page.expect_response(lambda r: r.url == api.origin + BOOK and r.request.method == "POST") as issued:
                field("book-cove").press("Enter")
            assert issued.value.status == 201
            after = api.records(api.owner)
            assert set(before) < set(after) and len(after) == len(before) + 1
            rid, = set(after) - set(before)
            chosen = dict(room="cove", arrival=date(5), departure=date(8), guests=2)
            check_row(after[rid], chosen)
            cancel = field("cancel-" + rid)
            expect(field("bookings")).to_be_visible()
            expect(cancel).to_be_visible()
            expect(field("room-cove")).to_be_hidden()
        with case("ui-cancel"):
            cancel.press("Enter")
            expect(cancel).to_be_hidden()
            expect(field("book-cove")).to_be_visible()
            check_row(api.records(api.owner)[rid], chosen, cancelled=True)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors
        ctx.close()
        browser.close()


def run(app, tmp, case):
    assert __debug__ and os.geteuid() != 0
    assert (app / "server.mjs").is_file() and (app / "out/index.html").is_file()
    key = secrets.token_hex(32)
    secret = tmp / "owner"
    secret.touch(mode=0o600)
    secret.write_text(key)
    with socket.socket() as sock:
        sock.bind((HOST, 0))
        api = Client(sock.getsockname()[1], key)
    today = datetime.now(timezone.utc).date()

    def date(days):
        return (today + timedelta(days=days)).isoformat()

    with server(app, tmp, api):
        stored = api_checks(api, date, case)
    with server(app, tmp, api):
        with case("restart"):
            assert (tmp / "qa.sqlite").stat().st_size > 0
            assert api.records(api.owner) == stored
            fresh = api.call("/api/session", None, {}, (201,))[1]["token"]
            assert not api.records(fresh)
            api.search(fresh, dict(arrival=date(22), departure=date(23), guests=2), ["pine", "terrace"])
        browser_checks(api, date, case)


def main():
    completed = []
    details = {"passed": completed, "failed": "setup"}

    @contextmanager
    def case(name):
        details["failed"] = name
        yield
        completed.append(name)
        details["failed"] = "service"

    try:
        if len(sys.argv) != 2 or not __debug__:
            raise ValueError
        with TemporaryDirectory() as work:
            run(Path(sys.argv[1]).resolve(strict=True), Path(work), case)
        del details["failed"]
    except Exception:
        pass
    ok = "failed" not in details
    print(json.dumps({"pass": ok, "checks": len(completed), "details": details}))
    return int(not ok)


if __name__ == "__main__":
    sys.exit(main())
