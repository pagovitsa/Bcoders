"""Stop when a caller exceeds SQLite integer bounds or the recorded assignment has changed."""
from pathlib import Path
import runpy

v4 = runpy.run_path(str(Path(__file__).with_name('v4.py')))
install = v4['install']
advance = runpy.run_path(str(Path(__file__).with_name('v2.py')))['deliver']


def assignment(queue, row, author):
    if (type(row) is not tuple or len(row) != 4 or type(row[2]) is not int
            or not -(2**63) <= row[2] < 2**63):
        return 'roster_hold'
    denial = v4['assignment'](queue, row, author)
    if denial:
        return denial
    if not queue.execute("SELECT 1 FROM jobs WHERE project=? AND task=? AND generation=? AND payload=?",
                         row).fetchone():
        return 'stale_hold'


def deliver(folder, row, author, clock, *, safe_stop=False, kill=None, gate=None):
    return advance(folder, row, author, clock, authorize=assignment,
                   safe_stop=safe_stop, kill=kill, gate=gate)
