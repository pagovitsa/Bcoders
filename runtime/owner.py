"""Windows launcher for the private Bcoders dashboard on Codex Ubuntu."""
import argparse
import http.client
import importlib.util
import os
from pathlib import Path
import socket
import subprocess
import sys
import time


HOST, PORT = "127.0.0.1", 39270
FORWARD = f"{HOST}:{PORT}:{HOST}:{PORT}"


def ssh_command():
    helper = Path(os.environ["USERPROFILE"]) / ".codex/skills/ubuntu-vm/scripts/vm.py"
    spec = importlib.util.spec_from_file_location("bcoders_vm", helper)
    if not helper.is_file() or not spec or not spec.loader:
        sys.exit("The Codex Ubuntu VM helper is unavailable.")
    vm = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    spec.loader.exec_module(vm)
    args = [vm.OPENSSH / "ssh.exe", *vm.SSH, "-o", "ExitOnForwardFailure=yes", "-L", FORWARD]
    return args, vm.connect()


def probe(path, expected):
    connection = http.client.HTTPConnection(HOST, PORT, timeout=3)
    try:
        connection.request("GET", path)
        reply = connection.getresponse()
        if reply.status != expected or reply.getheader("Cache-Control") != "no-store":
            sys.exit("Unexpected response from the private dashboard.")
        if path == "/" and b"<title>Bcoders" not in reply.read(4096):
            sys.exit("The local page is not the Bcoders dashboard.")
    finally:
        connection.close()


def check(command, destination):
    with subprocess.Popen([*command, "-N", "-T", destination], stdin=subprocess.DEVNULL) as tunnel:
        try:
            deadline = time.monotonic() + 15
            while tunnel.poll() is None and time.monotonic() < deadline:
                try:
                    probe("/", 200)
                    probe("/api/state", 401)
                except (OSError, http.client.HTTPException):
                    time.sleep(0.2)
                    continue
                if tunnel.poll() is None:
                    break
            else:
                sys.exit("SSH tunnel or guest dashboard unavailable.")
        finally:
            if tunnel.poll() is None:
                tunnel.terminate()
    print("PASS 127.0.0.1:39270 via SSH, dashboard 200, anonymous state 401, check tunnel stopped.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Probe without an owner key, then close the tunnel.")
    options = parser.parse_args()
    if sys.platform != "win32":
        parser.error("Run from Windows on the owner PC.")
    if not options.check and not (sys.stdin.isatty() and sys.stdout.isatty() and sys.stderr.isatty()):
        parser.error("A private interactive terminal is required. Do not redirect or record its output.")
    # Never probe or reuse a listener already present on the host.
    with socket.socket() as test:
        test.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            test.bind((HOST, PORT))
        except OSError:
            sys.exit("Local port 39270 is unavailable. No existing process was stopped.")
    command, destination = ssh_command()
    if options.check:
        return check(command, destination)
    return subprocess.call([*command, "-tt", destination, "bcoders access && exec /bin/bash -l"])


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
    except (OSError, subprocess.TimeoutExpired) as exc:
        sys.exit(str(exc))
