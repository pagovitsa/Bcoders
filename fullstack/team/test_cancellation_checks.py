import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cancellation_checks import fixture, package, request, restore, scenario, snapshot


class CancellationChecks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.path = self.root / 'db.sqlite'

    def test_reference(self):
        digest = scenario(self.root)
        self.assertRegex(digest, r'^[0-9a-f]{64}$')
        print("SQLite cancellation reference snapshot SHA256", digest)

    def test_rollback_on_interrupted_release(self):
        fixture(self.path)
        before = snapshot(self.path)
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("""CREATE TRIGGER stop BEFORE UPDATE ON departures
                          BEGIN SELECT RAISE(ABORT,'interruption'); END""")
        with self.assertRaisesRegex(sqlite3.IntegrityError, 'interruption'):
            request(self.path, 'seller', 'ticket', cancel=True)
        self.assertEqual(snapshot(self.path), before)

    def test_same_code_in_both_tenants(self):
        fixture(self.path)
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("UPDATE bookings SET code='ticket' WHERE tenant='B'")
        request(self.path, 'seller', 'ticket', cancel=True)
        self.assertEqual(request(self.path, 'foreign', 'ticket'), 'confirmed')
        with closing(sqlite3.connect(self.path)) as db:
            self.assertEqual(db.execute("SELECT tenant,free FROM departures ORDER BY tenant").fetchall(),
                             [('A', 1), ('B', 0)])

    def test_replay_after_resale(self):
        fixture(self.path)
        request(self.path, 'seller', 'ticket', cancel=True)
        self.assertEqual(request(self.path, 'seller', 'ticket'), 'cancelled')
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("UPDATE departures SET free=0 WHERE tenant='A'")
            db.execute("INSERT INTO bookings VALUES('A','new','same','confirmed')")
        before = snapshot(self.path)
        self.assertEqual(request(self.path, 'reseller', 'ticket', cancel=True), 'cancelled')
        self.assertEqual(snapshot(self.path), before)
        for session in ('revoked', 'unknown', 'foreign'):
            with self.assertRaises(PermissionError):
                request(self.path, session, 'new', cancel=True)
        self.assertEqual(snapshot(self.path), before)

    def test_changed_package_and_existing_target(self):
        fixture(self.path)
        archive = self.root / 'backup'
        digest = package(self.path, archive)
        with self.assertRaises(FileExistsError):
            restore(archive, digest, self.path)
        archive.write_bytes(archive.read_bytes() + b'altered')
        target = self.root / 'clean'
        with self.assertRaisesRegex(ValueError, 'digest'):
            restore(archive, digest, target)
        self.assertFalse(target.exists())


if __name__ == '__main__':
    unittest.main()
