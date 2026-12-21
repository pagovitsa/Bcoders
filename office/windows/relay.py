"""Foreground relay for the current Windows session. No service, scheduled task or guest secrets."""
import ipaddress
import msvcrt
import os
from pathlib import Path
import subprocess
import sys
import time

root = Path(__file__).resolve().parent
vm = root / 'VM' / 'Bcoders.vmx'
key = root / 'Access' / 'operator'
known = root / 'Access' / 'known_hosts'
vmrun = Path(os.environ['ProgramFiles(x86)']) / 'VMware/VMware Workstation/vmrun.exe'
ssh = Path(os.environ['SystemRoot']) / 'System32/OpenSSH/ssh.exe'
hidden = dict(creationflags=subprocess.CREATE_NO_WINDOW, stdin=subprocess.DEVNULL,
              stderr=subprocess.DEVNULL, text=True)


def vmware(*args):
    return subprocess.check_output([vmrun, '-T', 'ws', *args], timeout=60, **hidden).strip()


def run():
    if not all(p.is_file() for p in (vm, key, known, vmrun, ssh)):
        return 2
    if sys.argv[1:] == ['--start']:
        if str(vm).lower() not in vmware('list').lower().splitlines():
            vmware('start', vm, 'nogui')
    with (root / 'Access' / 'relay.lock').open('a+b') as handle:
        handle.seek(0)
        try:
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            return 0
        while True:
            try:
                addr = ipaddress.IPv4Address(vmware('getGuestIPAddress', vm))
                if addr in ipaddress.IPv4Network('192.168.153.0/24'):
                    subprocess.run([ssh, '-F', 'none', '-i', key, '-o', 'IdentitiesOnly=yes',
                        '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
                        '-o', 'HostKeyAlias=bcoders-hq', '-o', 'UserKnownHostsFile='+known.as_posix(),
                        '-o', 'ConnectTimeout=6', '-o', 'ForwardAgent=no', '-o', 'ServerAliveInterval=20',
                        '-o', 'ServerAliveCountMax=3', '-o', 'ExitOnForwardFailure=yes', '-N', '-T',
                        '-L', '127.0.0.1:39273:/run/bc-office-http.sock', 'ubuntu@'+str(addr)],
                        stdout=subprocess.DEVNULL, **hidden)
            except (OSError, ValueError, subprocess.SubprocessError):
                pass
            time.sleep(12)


if __name__ == '__main__':
    sys.exit(run())
