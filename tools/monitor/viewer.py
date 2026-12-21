"""An X display and a websocket bridge. Both use local Unix sockets only."""
import asyncio
import hashlib
import hmac
import os
import secrets
import socket
import subprocess
import sys
from pathlib import Path

from aiohttp import web, WSMsgType

ROOT = Path(__file__).parent
PREVIEW = len(sys.argv) == 2 and sys.argv[1] == "--preview"
SOCKETS = {"system": Path("/run/bc-screen/rfb.sock"), "app": Path("/run/bc-preview/rfb.sock")}
RFB = SOCKETS["app" if PREVIEW else "system"]
CONFIG = Path("/etc/bcoders/monitor")
if not PREVIEW:
    HOST, LOGIN_HASH = (CONFIG / "viewer").read_text().split()
ASSETS = {"/" + str(p.relative_to(ROOT)): p for folder in ("core", "vendor")
          for p in (ROOT / folder).rglob("*.js")}
ASSETS.update({"/": ROOT / "index.html", "/view.js": ROOT / "view.js"})


async def bridge(req):
    if req.headers.get("Origin") != "https://" + HOST:
        raise web.HTTPForbidden()
    ws = web.WebSocketResponse(protocols=("binary",), compress=False, max_msg_size=65536,
                               heartbeat=30)
    if not ws.can_prepare(req).ok:
        raise web.HTTPBadRequest()
    target = SOCKETS.get(req.query.get("display", "system"))
    if not target:
        raise web.HTTPNotFound()
    reader, writer = await asyncio.wait_for(asyncio.open_unix_connection(target), 4)

    async def from_desktop():
        while data := await reader.read(65536):
            await ws.send_bytes(data)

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


async def serve(req):
    users = req.headers.getall("Tailscale-User-Login", [])
    if (len(users) != 1 or req.host != HOST or not hmac.compare_digest(
            hashlib.sha256(users[0].strip().lower().encode()).hexdigest(), LOGIN_HASH)):
        raise web.HTTPForbidden()
    if req.path == "/websockify":
        return await bridge(req)
    if req.path not in ASSETS:
        raise web.HTTPNotFound()
    return web.FileResponse(ASSETS[req.path], headers={
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; "
                                   "img-src 'self' data: blob:; connect-src wss://" + HOST +
                                   "; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    })


async def main():
    if not PREVIEW:
        listener = socket.socket(fileno=3)
        assert listener.family == socket.AF_UNIX
    auth = os.environ["XAUTHORITY"]
    display = os.environ["DISPLAY"]
    password = Path(os.environ["CREDENTIALS_DIRECTORY"]) / "vnc" if PREVIEW else CONFIG / "passwd"
    Path(auth).touch(mode=0o600)
    subprocess.run(["xauth", "-f", auth], check=True, text=True,
                   input="add " + display + " . " + secrets.token_hex(16) + "\n")
    RFB.unlink(missing_ok=True)
    xvnc = await asyncio.create_subprocess_exec(
        "/usr/bin/Xtigervnc", display, "-auth", auth, "-nolisten", "tcp", "-localhost",
        "-rfbport", "-1", "-rfbunixpath", str(RFB), "-rfbunixmode", "0660" if PREVIEW else "0600",
        "-geometry", "1670x884" if PREVIEW else "1280x760", "-depth", "24", "-desktop", "Bcoders Ubuntu",
        "-SecurityTypes", "VncAuth", "-PasswordFile", str(password),
        "-AlwaysShared", "-noclipboard", "-AcceptKeyEvents=0", "-AcceptPointerEvents=0",
        "-AcceptCutText=0", "-SendCutText=0", "-SetPrimary=0", "-SendPrimary=0",
        "-AcceptSetDesktopSize=0", "-BlacklistThreshold=4", "-BlacklistTimeout=45",
    )
    for _ in range(100):
        if RFB.is_socket():
            break
        await asyncio.sleep(.05)
    screen = await asyncio.create_subprocess_exec(sys.executable, "-IB", "preview.py" if PREVIEW else "desktop.py")
    if not PREVIEW:
        app = web.Application()
        app.router.add_get("/{path:.*}", serve)
        runner = web.AppRunner(app, access_log=None)
        await runner.setup()
        await web.SockSite(runner, listener).start()
    await asyncio.wait([asyncio.create_task(proc.wait()) for proc in (xvnc, screen)],
                       return_when=asyncio.FIRST_COMPLETED)
    raise RuntimeError("Display stopped")


if __name__ == "__main__":
    asyncio.run(main())
