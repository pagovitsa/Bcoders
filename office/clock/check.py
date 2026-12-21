"""Require synchronized time or a matching VMware host before starting the private database."""
import datetime
import os
from pathlib import Path
import subprocess
import time


def aligned(utc, now):
    host = datetime.datetime.strptime(utc.strip(), '%d %b %Y %H:%M:%S')
    return abs(now - host.replace(tzinfo=datetime.timezone.utc).timestamp()) <= 60


def check():
    if Path('/run/systemd/timesync/synchronized').exists():
        return True
    try:
        value = subprocess.check_output(['/usr/bin/vmware-toolbox-cmd', 'stat', 'hosttime'],
            env=dict(os.environ, TZ='UTC', LC_ALL='C'), text=True, timeout=3)
        return aligned(value, time.time())
    except (ValueError, OSError, subprocess.SubprocessError):
        return False


if __name__ == '__main__':
    for attempt in range(20):
        if check():
            break
        time.sleep(2)
    else:
        raise SystemExit('Clock not verified, retry scheduled by systemd')
