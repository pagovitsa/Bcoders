"""Separate guest-loopback and authenticated Tailscale Serve entrances."""
import asyncio
import base64
import grp
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import signal
import socket
import stat

from aiohttp import ClientError, ClientSession, ClientTimeout, DummyCookieJar, UnixConnector, web, WSMsgType

ROOT = Path(__file__).resolve().parent
UI = ROOT.parent / "ui"
MONITOR = Path("/opt/bcoders/monitor")
VIEWER = Path("/etc/bcoders/monitor/viewer")
MANAGER = "/run/bc-manager.sock"
LISTENER = "/run/bc-office-http.sock"
LOCAL = "127.0.0.1:39185"
DESKTOP = ("127.0.0.1", 5909)
UUID = r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}"
ARCHIVE = re.compile(r"/office/archive/" + UUID + r"/(project\.zip)")
DELIVERY = re.compile(r"/office/delivery/" + UUID + r"/(desktop\.png|mobile\.png|project\.zip)")
MAX_BODY = 12000
KEY = secrets.token_bytes(32)
STATIC = {"/": UI / "index.html", "/office/office.js": UI / "office.js",
          "/office/office.css": UI / "office.css"}


def viewer():
    with os.fdopen(os.open(VIEWER, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), encoding="ascii") as f:
        info = os.fstat(f.fileno())
        if (not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or info.st_size > 512
                or info.st_gid != grp.getgrnam("bc-screen").gr_gid or stat.S_IMODE(info.st_mode) != 0o640):
            raise ValueError("viewer permissions")
        host, digest = f.read().split()
    if not re.fullmatch(r"[a-z0-9.-]+(?::[0-9]{1,5})?", host) or not re.fullmatch("[a-f0-9]{64}", digest):
        raise ValueError("viewer format")
    return host, digest


def authorize(req, remote):
    logins = req.headers.getall("Tailscale-User-Login", [])
    if remote:
        try:
            host, expected = viewer()
        except (OSError, KeyError, ValueError):
            raise web.HTTPServiceUnavailable() from None
        if len(logins) != 1 or not logins[0].strip():
            raise web.HTTPForbidden()
        actual = hashlib.sha256(logins[0].strip().lower().encode()).hexdigest()
        if not hmac.compare_digest(actual, expected):
            raise web.HTTPForbidden()
    else:
        host = LOCAL
        if logins:
            raise web.HTTPForbidden()
    if req.headers.getall("Host", []) != [host]:
        raise web.HTTPForbidden()
    origin = ("https://" if remote else "http://") + host
    origins = req.headers.getall("Origin", [])
    if origins or req.method == "POST" or req.path == "/vm/websockify":
        if origins != [origin]:
            raise web.HTTPForbidden()
    return host


def headers(host, console=False):
    connect = "wss://" + host if console else "'self'"
    images = "'self' data: blob:" if console else "'self'"
    return {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "DENY",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), clipboard-read=(), clipboard-write=()",
        "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; "
                                   f"img-src {images}; connect-src {connect}; "
                                   "frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    }


async def bridge(req, security):
    ws = web.WebSocketResponse(protocols=("binary",), compress=False, max_msg_size=65536, heartbeat=30)
    ws.headers.update(security)
    if not ws.can_prepare(req).ok:
        raise web.HTTPBadRequest()
    reader, writer = await asyncio.wait_for(asyncio.open_connection(*DESKTOP), 4)

    async def from_desktop():
        while chunk := await reader.read(65536):
            await ws.send_bytes(chunk)

    async def from_browser():
        async for message in ws:
            if message.type != WSMsgType.BINARY:
                break
            writer.write(message.data)
            await writer.drain()

    tasks = []
    try:
        await ws.prepare(req)
        tasks = [asyncio.create_task(fn()) for fn in (from_desktop, from_browser)]
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        writer.close()
        await ws.close()
    return ws


def csrf(host, cookie):
    return hmac.digest(KEY, (host + "/" + cookie).encode(), "sha256").hex()


def unique_fields(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate key")
    return result


async def message(req, host, cookie):
    submitted = req.headers.getall("X-Bcoders-CSRF", [])
    if (not cookie or len(submitted) != 1 or not re.fullmatch("[a-f0-9]{64}", submitted[0])
            or not hmac.compare_digest(submitted[0], csrf(host, cookie))):
        raise web.HTTPForbidden()
    if (req.content_type != "application/json" or len(req.headers.getall("Content-Type")) != 1
            or "Content-Encoding" in req.headers):
        raise web.HTTPUnsupportedMediaType()
    if (req.content_length or 0) > MAX_BODY:
        raise web.HTTPRequestEntityTooLarge(max_size=MAX_BODY, actual_size=req.content_length)
    try:
        body = json.loads((await req.read()).decode("utf-8"), object_pairs_hook=unique_fields)
        if req.path == "/office/control":
            if (not isinstance(body, dict) or set(body) != {"id","action","version"}
                    or not isinstance(body["id"], str) or not re.fullmatch(UUID, body["id"])
                    or type(body["version"]) is not int or not 1 <= body["version"] <= 2147483647
                    or body["action"] not in ("pause","resume","cancel","urgent","normal")):
                raise ValueError("command")
            return json.dumps(body).encode()
        if isinstance(body,dict) and req.path == "/office/project" and "options" in body:
            if not isinstance(body["options"],dict) or not set(body["options"]) <= {"scope","platform","base","digest","fullstack"}:
                raise ValueError("options")
            options=body["options"].copy()
            if "fullstack" in options:
                spec=options.pop("fullstack")
                if options.get("scope")!="fullstack" or not isinstance(spec,dict) or set(spec)!={"mode","suite","digest"}:
                    raise ValueError("fullstack")
                options.update({"fs_"+k:v for k,v in spec.items()})
            if any(v is not None and (not isinstance(v,str) or len(v)>64) for v in options.values()):
                raise ValueError("option")
        elif isinstance(body,dict) and "options" in body:
            raise ValueError("channel")
        if (not isinstance(body, dict) or set(body)-{"options"} != {"id", "text"}
                or not isinstance(body["id"], str) or not re.fullmatch(UUID, body["id"])
                or not isinstance(body["text"], str) or not body["text"].strip()
                or len(body["text"]) > 3000 or "\0" in body["text"]):
            raise ValueError("message")
        return json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode()
    except (ValueError, RecursionError):
        raise web.HTTPBadRequest() from None


async def forward(req, session, host, remote, security):
    delivery = DELIVERY.fullmatch(req.path) or ARCHIVE.fullmatch(req.path)
    write = req.method == "POST"
    if (write and req.path not in ("/office/message", "/office/design", "/office/project", "/office/control")) or (not write and req.path != "/office/state" and not delivery):
        raise web.HTTPNotFound()
    name = "__Host-bc-office" if remote else "bc-office-local"
    cookie = req.cookies.get(name, "")
    if not re.fullmatch("[a-f0-9]{64}", cookie):
        cookie = ""
    data = await message(req, host, cookie) if write else None
    async with session.request(req.method, "http://localhost" + req.path, data=data,
                               headers={"Content-Type": "application/json"} if write else {},
                               allow_redirects=False) as upstream:
        if not 200 <= upstream.status < 300:
            retry = upstream.headers.get("Retry-After", "")
            if upstream.status == 429 and re.fullmatch(r"[0-9]{1,6}", retry):
                security["Retry-After"] = retry
            status = upstream.status if 400 <= upstream.status < 600 else 502
            return web.Response(status=status, headers=security)
        if delivery:
            filename = delivery.group(1)
            archive = filename.endswith(".zip")
            security["Content-Type"] = "application/zip" if archive else "image/png"
            security["Content-Disposition"] = ("attachment" if archive else "inline") + "; filename=" + filename
            response = web.StreamResponse(headers=security)
            response.content_length = upstream.content_length
            await response.prepare(req)
            async for data in upstream.content.iter_chunked(65536):
                await response.write(data)
            await response.write_eof()
            return response
        if write and upstream.status == 204:
            return web.Response(status=204, headers=security)
        result = await upstream.json()
        if not isinstance(result, dict):
            raise web.HTTPBadGateway()
        if write:
            return web.json_response(result, status=upstream.status, headers=security)
        cookie = cookie or secrets.token_hex(32)
        result["csrf"] = csrf(host, cookie)
        response = web.json_response(result, headers=security)
        response.set_cookie(name, cookie, path="/", httponly=True, secure=remote, samesite="Strict")
        return response


def gallery_assets(folder):
    # Only the reviewed static export. No URL-to-filesystem mapping at request time.
    assets = {}
    for path in folder.rglob("*"):
        rel = path.relative_to(folder).as_posix()
        if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(folder.resolve()):
            continue
        if re.fullmatch(r"(?:[ABCDE][123][abc]/)?index\.html", rel):
            scripts = re.findall(rb"<script[^>]*>(.*?)</script>", path.read_bytes(), re.S)
            hashes = sorted({"'sha256-" + base64.b64encode(hashlib.sha256(s).digest()).decode() + "'" for s in scripts if s})
            assets["/r42/" + rel[:-10]] = (path, " ".join(hashes))
        elif re.fullmatch(r"_next/static/[a-zA-Z0-9_./\[\]-]+\.(?:css|js)", rel):
            assets["/r42/" + rel] = (path, "")
    return assets


async def application(remote):
    gallery = gallery_assets(ROOT.parent / "gallery")
    assets = dict(STATIC)
    if remote:
        assets.update({"/vm/": ROOT / "vm.html", "/vm/vm.js": ROOT / "vm.js", "/vm/vm.css": ROOT / "vm.css"})
        for folder in ("core", "vendor"):
            for path in (MONITOR / folder).rglob("*.js"):
                if path.resolve().is_relative_to(MONITOR / folder):
                    assets["/vm/" + str(path.relative_to(MONITOR))] = path
    session = ClientSession(connector=UnixConnector(path=MANAGER, limit=12), cookie_jar=DummyCookieJar(),
                            timeout=ClientTimeout(total=60, connect=4, sock_read=15))

    async def handle(req):
        try:
            host = authorize(req, remote)
            if req.method == "GET" and req.path in gallery and req.raw_path in (
                    req.path, req.path.replace("[id]", "%5Bid%5D")):
                path, hashes = gallery[req.path]
                policy = headers(host)
                policy["Content-Security-Policy"] = (
                    "default-src 'none'; script-src 'self' " + hashes +
                    "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
                    "connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
                return web.FileResponse(path, headers=policy)
            if req.raw_path != req.path or req.method not in ("GET", "POST"):
                raise web.HTTPNotFound()
            security = headers(host, req.path.startswith("/vm/"))
            if req.method == "GET":
                if req.path in assets:
                    return web.FileResponse(assets[req.path], headers=security)
                if remote and req.path == "/vm/websockify":
                    return await bridge(req, security)
            return await forward(req, session, host, remote, security)
        except web.HTTPException as error:
            return web.Response(status=error.status, headers=headers(LOCAL))
        except (OSError, asyncio.TimeoutError, ClientError, ValueError):
            return web.Response(status=502, headers=headers(LOCAL))

    async def cleanup(app):
        await session.close()

    app = web.Application(client_max_size=MAX_BODY + 1, handler_args={"auto_decompress": False})
    app.router.add_route("*", "/{path:.*}", handle)
    app.on_cleanup.append(cleanup)
    return app


async def main():
    if os.getenv("LISTEN_PID") != str(os.getpid()) or os.getenv("LISTEN_FDS") != "1":
        raise RuntimeError("One systemd socket required")
    listener = socket.socket(fileno=3)
    if (listener.family != socket.AF_UNIX or listener.getsockname() != LISTENER
            or not listener.getsockopt(socket.SOL_SOCKET, socket.SO_ACCEPTCONN)):
        raise RuntimeError("Invalid systemd socket")
    stopped = asyncio.Event()
    for sig in (signal.SIGTERM, signal.SIGINT):
        asyncio.get_running_loop().add_signal_handler(sig, stopped.set)
    local = web.AppRunner(await application(False), access_log=None, shutdown_timeout=4)
    remote = web.AppRunner(await application(True), access_log=None, shutdown_timeout=4)
    try:
        await local.setup()
        await remote.setup()
        await web.SockSite(remote, listener).start()
        await web.TCPSite(local, "127.0.0.1", 39185).start()
        await stopped.wait()
    finally:
        await asyncio.gather(local.cleanup(), remote.cleanup())


if __name__ == "__main__":
    asyncio.run(main())
