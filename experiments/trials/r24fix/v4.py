"""Require current assignment even when only confirming an existing receipt."""
from pathlib import Path
import runpy

v3 = runpy.run_path(str(Path(__file__).with_name('v3.py')))
install = v3['install']


def assignment(queue, row, author):
    """Run after taking the queue write lock. SQLite affinity can coerce numeric IDs."""
    if (type(author) is not str or type(row) is not tuple or len(row) != 4
            or tuple(map(type, row)) != (str, str, int, str)):
        return 'roster_hold'
    allowed = queue.execute("""SELECT 1 FROM roster WHERE project=? AND task=?
        AND generation=? AND actor=? AND role='writer'""", (*row[:3], author)).fetchone()
    if not allowed:
        return 'roster_hold'
    current = queue.execute("SELECT generation, author FROM jobs WHERE project=? AND task=?",
                            row[:2]).fetchone()
    if current != (row[2], author):
        return 'stale_hold'


def deliver(folder, row, author, clock, *, safe_stop=False, kill=None, gate=None):
    return v3['v2']['deliver'](folder, row, author, clock, authorize=assignment,
                              safe_stop=safe_stop, kill=kill, gate=gate)
