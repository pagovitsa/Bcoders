"""Independent local capacity fixtures. No service sockets, database, network or model."""
import json
import os
from pathlib import Path
import resource
import shutil
import signal
import subprocess
import sys
import tempfile
import time

MIB = 1024 ** 2
REPEATS = 500
WIDTHS = (3, 6, 12, 30)
SCRIPT = str(Path(__file__).resolve())


def require(condition):
    if not condition:
        raise RuntimeError('invalid fixture or exhausted headroom')


def worker(index):
    resource.setrlimit(resource.RLIMIT_AS, (64 * MIB, 64 * MIB))
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    signal.alarm(12)
    os.nice(12)
    print('ready', flush=True)
    require(sys.stdin.buffer.read(1) == b'!')
    start = time.monotonic_ns()
    rooms = ((2, 90 + index), (4, 125 + index), (5, 180 + index))
    count = total = 0
    for _ in range(REPEATS):
        for guests in range(1, 7):
            for nights in range(1, 15):
                for capacity, price in rooms:
                    if guests <= capacity:
                        count += 1
                        total += nights * price
    print(json.dumps([index, count, total, start, time.monotonic_ns(),
                      time.process_time_ns(), resource.getrusage(resource.RUSAGE_SELF).ru_maxrss]))


def headroom():
    with open('/proc/meminfo') as info:
        ram = next(int(line.split()[1]) // 1024 for line in info if line.startswith('MemAvailable:'))
    disk = shutil.disk_usage('/tmp').free // MIB
    require(ram >= 1536 and disk >= 2048)
    return ram, disk


def ms(ns):
    return round(ns / 1e6, 3)


def measure(width, cwd):
    ram, disk = headroom()
    require(ram >= 1536 + 64 * width and os.getloadavg()[0] < 2 * len(os.sched_getaffinity(0)))
    jobs = []
    start = time.monotonic_ns()
    try:
        for i in range(width):
            p = subprocess.Popen([sys.executable, '-I', '-B', SCRIPT, str(i)], cwd=cwd,
                                 stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                 env={'HOME': cwd, 'TMPDIR': cwd})
            jobs.append(p)
        for p in jobs:
            require(p.stdout.readline() == b'ready\n')
        free, space = headroom()
        release = time.monotonic_ns()
        for p in jobs:
            p.stdin.write(b'!')
            p.stdin.close()
        rows = []
        for i, p in enumerate(jobs):
            require(p.wait(timeout=12) == 0)
            row = json.loads(p.stdout.read(1024))
            # Independent closed forms for correct room counts and all nightly prices.
            require(row[:3] == [i, 154 * REPEATS, (1580 + 11 * i) * 105 * REPEATS])
            require(release <= row[3] < row[4] <= time.monotonic_ns() and 0 < row[6] < 64 * 1024)
            rows.append(row)
        elapsed = time.monotonic_ns() - start
    finally:
        for p in jobs:
            if p.poll() is None:
                p.kill()
            p.wait()
            p.stdout.close()
            p.stdin.close()
    wait = sorted(r[3] - release for r in rows)
    peak = max(sum(b[3] <= a[3] < b[4] for b in rows) for a in rows)
    require(len(rows) == width and peak >= 2)
    return dict(workers=width, accepted=len(rows), peakOverlap=peak, wallMs=ms(elapsed),
                startupMs=ms(release - start), waitP50Ms=ms(wait[(width - 1) // 2]),
                waitP95Ms=ms(wait[(width * 95 - 1) // 100]), maxWaitMs=ms(wait[-1]),
                workerCpuMs=ms(sum(r[5] for r in rows)), sumPeakRssMiB=round(sum(r[6] for r in rows) / 1024, 2),
                freeMemoryMiB=min(ram, free), freeDiskMiB=min(disk, space),
                fixturesPerHour=round(width * 3600e9 / elapsed))


def timeout(*_):
    raise TimeoutError()


if __name__ == '__main__':
    if len(sys.argv) == 2:
        worker(int(sys.argv[1]))
    else:
        samples = []
        signal.signal(signal.SIGALRM, timeout)
        signal.alarm(60)
        try:
            require(len(sys.argv) == 1)
            with tempfile.TemporaryDirectory(prefix='bc-capacity-', dir='/tmp') as tmp:
                for size in WIDTHS:
                    samples.append(measure(size, tmp))
        except Exception as error:
            print(type(error).__name__, file=sys.stderr)
        finally:
            signal.alarm(0)
            print(json.dumps({'samples': samples}))
        sys.exit(0 if len(samples) == len(WIDTHS) else 1)
