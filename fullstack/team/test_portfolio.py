import sqlite3
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from portfolio import Portfolio


class PortfolioTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.restart()

    def restart(self):
        if hasattr(self, "office"):
            self.office.db.close()
        self.office = Portfolio(self.root / "registry")
        self.addCleanup(self.office.db.close)

    def register(self, project):
        self.office.register(project, "owner", "lead", "alternate", "Next.js", "v2",
                             project + ".sqlite", "Restore rooms and add available flag",
                             "triage", "restore", "high")

    def test_handover_from_registry_and_backup(self):
        for project in ("hotel", "other"):
            self.register(project)
            with sqlite3.connect(self.root / (project + ".sqlite")) as db:
                db.execute("CREATE TABLE rooms (name TEXT)")
                db.execute("INSERT INTO rooms VALUES (?)", (project,))
            db.close()
        self.office.handover("hotel", "lead", "new")
        self.restart()
        hotel, other = self.office.overview()
        self.assertEqual((hotel["lead"], other["lead"]), ("alternate", "lead"))
        with self.assertRaises(ValueError):
            self.office.handover("hotel", "lead", "stale")
        self.assertEqual(hotel["instructions"], "Restore rooms and add available flag")
        restored = sqlite3.connect(":memory:")
        self.addCleanup(restored.close)
        source = sqlite3.connect((self.root / hotel["healthy"]).as_uri() + "?mode=ro", uri=True)
        self.addCleanup(source.close)
        source.backup(restored)
        restored.execute("ALTER TABLE rooms ADD COLUMN available INTEGER DEFAULT 1")
        self.assertEqual(restored.execute("SELECT * FROM rooms").fetchall(), [("hotel", 1)])
        self.assertEqual(source.execute("SELECT * FROM rooms").fetchall(), [("hotel",)])

    def test_orphan_notifications(self):
        now = date(2026, 12, 1)
        with self.assertRaises(ValueError):
            self.office.schedule(None, "tls", None)
        with self.assertRaises(ValueError):
            self.office.backup_result(None, False, now)
        with self.assertRaises(sqlite3.IntegrityError):
            self.office.schedule("missing", "domain", now)
        with self.assertRaises(sqlite3.IntegrityError):
            with self.office.db:
                self.office.db.execute("INSERT INTO reminders VALUES(NULL,'tls',NULL)")
        self.assertEqual(self.office.alerts(now), [])

    def test_notifications(self):
        self.register("hotel")
        now = date(2026, 12, 1)
        self.office.schedule("hotel", "domain", now + timedelta(days=31))
        self.office.schedule("hotel", "tls", None)
        self.office.schedule("hotel", "maintenance", now)
        self.office.backup_result("hotel", False, now)
        alerts = self.office.alerts(now)
        self.assertEqual([a["kind"] for a in alerts], ["backup", "maintenance", "tls"])
        self.assertEqual(alerts[-1]["reason"], "Άγνωστη ημερομηνία")
        self.restart()
        self.office.backup_result("hotel", False, now)
        self.assertEqual(len(self.office.alerts(now + timedelta(days=1))), 4)
        self.assertEqual(self.office.db.execute("SELECT count(*) FROM notices").fetchone()[0], 4)
        for kind in ("domain", "tls", "maintenance"):
            self.office.schedule("hotel", kind, now + timedelta(days=365))
        self.office.backup_result("hotel", True, now + timedelta(days=2))
        self.assertEqual(self.office.alerts(now + timedelta(days=2)), [])

    def test_research_interrupt_resume_failure_and_limit(self):
        work = []
        def run(index):
            return self.office.research_step("ux", index, lambda _, i: work.append(i))
        self.assertFalse(run(0))
        self.office.authorize_research("ux", 2)
        self.assertTrue(run(0))
        self.register("urgent")
        self.assertFalse(run(1))
        self.office.control("urgent", "paused")
        self.restart()
        self.assertEqual(self.office.overview()[0]["state"], "paused")
        self.office.control("urgent", "active")
        self.assertFalse(run(1))
        self.office.control("urgent", "cancelled")
        with self.assertRaises(ValueError):
            self.office.control("urgent", "active")
        with self.assertRaises(OSError):
            self.office.research_step("ux", 1, lambda *_: self.fail_unit())
        self.assertFalse(run(0))
        self.assertTrue(run(1))
        self.assertFalse(run(2))
        self.assertEqual(work, [0, 1])

    def fail_unit(self):
        raise OSError("interruption")


if __name__ == "__main__":
    unittest.main()
