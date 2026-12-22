"""Offline cancellation reference lab. No production transport or session creation."""
import hashlib
import sqlite3
import tempfile
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from threading import Barrier


def fixture(path):
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
            CREATE TABLE sessions(id TEXT PRIMARY KEY, tenant TEXT NOT NULL, active INTEGER);
            CREATE TABLE departures(tenant TEXT, id TEXT, free INTEGER CHECK(free BETWEEN 0 AND 1),
                                    PRIMARY KEY(tenant,id));
            CREATE TABLE bookings(tenant TEXT, code TEXT, trip TEXT, state TEXT,
                                  PRIMARY KEY(tenant,code),
                                  FOREIGN KEY(tenant,trip) REFERENCES departures(tenant,id));
            INSERT INTO sessions VALUES ('seller','A',1),('reseller','A',1),
                                        ('foreign','B',1),('revoked','A',0);
            INSERT INTO departures VALUES ('A','same',0),('B','same',0);
            INSERT INTO bookings VALUES ('A','ticket','same','confirmed'),
                                        ('B','other','same','confirmed');
        """)


def request(path, session, code, *, cancel=False, barrier=None):
    with closing(sqlite3.connect(path.as_uri() + '?mode=rw', uri=True)) as db, db:
        db.execute("PRAGMA foreign_keys=ON")
        if barrier:
            barrier.wait(timeout=5)
        db.execute("BEGIN IMMEDIATE" if cancel else "BEGIN")
        row = db.execute("""SELECT b.tenant,b.trip,b.state FROM bookings b
                            JOIN sessions s ON s.tenant=b.tenant
                            WHERE s.id=? AND s.active=1 AND b.code=?""", (session, code)).fetchone()
        if not row:
            raise PermissionError("Unavailable")
        tenant, trip, state = row
        if cancel and state == 'confirmed':
            db.execute("UPDATE bookings SET state='cancelled' WHERE tenant=? AND code=?",
                       (tenant, code))
            if db.execute("UPDATE departures SET free=free+1 WHERE tenant=? AND id=?",
                          (tenant, trip)).rowcount != 1:
                raise RuntimeError("Missing departure")
            state = 'cancelled'
        return state


def snapshot(path):
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as db:
        return db.execute("""SELECT bookings.tenant,code,state,free FROM bookings
            JOIN departures ON departures.tenant=bookings.tenant AND departures.id=bookings.trip
            ORDER BY bookings.tenant""").fetchall()


def package(path, destination):
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as source:
        with closing(sqlite3.connect(destination)) as copy:
            source.backup(copy)
    return hashlib.sha256(destination.read_bytes()).hexdigest()


def restore(archive, expected, target):
    payload = archive.read_bytes()
    if hashlib.sha256(payload).hexdigest() != expected:
        raise ValueError("Unexpected snapshot digest")
    with target.open('xb') as output:
        output.write(payload)
    with closing(sqlite3.connect(target.as_uri() + '?mode=ro', uri=True)) as db:
        if db.execute("PRAGMA integrity_check").fetchall() != [('ok',)] or db.execute(
                "PRAGMA foreign_key_check").fetchall():
            raise ValueError("Invalid snapshot")


def scenario(root):
    source = root / 'source.sqlite'
    fixture(source)
    before = snapshot(source)
    for action in (False, True):
        try:
            request(source, 'foreign', 'ticket', cancel=action)
        except PermissionError:
            continue
        raise AssertionError("Foreign access")
    if snapshot(source) != before:
        raise AssertionError("Foreign mutation")
    gate = Barrier(2)
    with ThreadPoolExecutor(max_workers=2) as pool:
        replies = [pool.submit(request, source, who, 'ticket', cancel=True, barrier=gate)
                   for who in ('seller', 'reseller')]
        if [reply.result() for reply in replies] != ['cancelled', 'cancelled']:
            raise AssertionError("Inconsistent replies")
    expected = [('A', 'ticket', 'cancelled', 1), ('B', 'other', 'confirmed', 0)]
    if snapshot(source) != expected:
        raise AssertionError("Incorrect release")
    archive = root / 'snapshot.sqlite'
    digest = package(source, archive)
    for label in ('restore', 'clean'):
        target = root / (label + '.sqlite')
        restore(archive, digest, target)
        if snapshot(target) != expected or request(target, 'seller', 'ticket', cancel=True) != 'cancelled':
            raise AssertionError("Restore mismatch")
        if snapshot(target) != expected:
            raise AssertionError("Duplicate release after restore")
    return digest


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        print("PASS SQLite cancellation reference, snapshot SHA256", scenario(Path(tmp)))
