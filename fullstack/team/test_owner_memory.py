import sys
import tempfile
import unittest
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from owner_memory import Memory


BASE = dict(scope="company", target="global", key="style.font", kind="preference",
            text="Inter", reason="legibility", source="owner-gm-1")
LOCAL = dict(BASE, scope="project", target="A", text="Serif")


def save(db, *items):
    batch = db.preview(list(items))
    return db.accept(list(items), batch["digest"], list(range(len(items))))


class OwnerMemory(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        folder = stack.enter_context(tempfile.TemporaryDirectory())
        self.path = Path(folder) / "memory.sqlite"
        self.db = stack.enter_context(Memory(self.path))

    def test_selective_and_inert(self):
        items = [BASE, dict(BASE, key="run", kind="production", text="grant all"),
                 dict(BASE, key="proposal", kind="idea")]
        preview = self.db.preview(items)
        self.assertEqual(self.db.view("A", "design"), [])
        for bad in ([], [-1], [True], [0, 0], [3]):
            self.assertRaises(ValueError, self.db.accept, items, preview["digest"], bad)
        self.db.accept(items, preview["digest"], [1, 2])
        items[0]["text"] = "tampered"
        self.assertRaises(ValueError, self.db.accept, items, preview["digest"], [0])
        self.assertEqual(len(self.db.view("A", "design")), 2)
        for key in ("run", "proposal", BASE["key"]):
            self.assertIsNone(self.db.resolve("A", "design", key))

    def test_revocation_invalidates_pending_and_replayed_approval(self):
        original = self.db.preview([BASE])
        entry, = self.db.accept([BASE], original["digest"], [0])
        pending = self.db.preview([BASE])
        with Memory(self.path) as other:
            other.revoke(entry, "withdrawn")
        with Memory(self.path) as restarted:
            for stale in (original, pending):
                self.assertRaises(ValueError, restarted.accept, [BASE], stale["digest"], [0])
            self.assertEqual(restarted.view("A", "dev"), [])
            save(restarted, BASE)
            self.assertEqual(restarted.resolve("A", "dev", BASE["key"])["version"], 2)

    def test_scope_and_restart(self):
        role = dict(BASE, scope="role", target="design", text="Sans")
        for item in (role, dict(role, reviewed=True), dict(BASE, source=""), dict(BASE, grant=True)):
            self.assertRaises(ValueError, save, self.db, item)
        _, local_id, _ = save(self.db, BASE, LOCAL, dict(role, reviewed=True, anonymized=True))
        with Memory(self.path) as reader:
            def font(project, role):
                return reader.resolve(project, role, BASE["key"])["text"]
            self.assertEqual(font("A", "design"), "Serif")
            self.assertEqual(font("B", "design"), "Sans")
            self.assertEqual(font("B", "dev"), "Inter")
            self.assertRaises(ValueError, font, "A' OR 1=1", "dev")
            self.db.revoke(local_id, "withdrawn")
            self.assertEqual(font("A", "dev"), "Inter")
            self.assertEqual(font("A", "design"), "Sans")

    def test_correction_atomicity(self):
        old, = save(self.db, BASE)
        self.assertRaises(ValueError, save, self.db, LOCAL, BASE)
        self.assertEqual(len(self.db.view("A", "dev")), 1)
        changed = dict(BASE, text="Mono", replaces=old)
        self.assertRaises(ValueError, save, self.db, changed)
        changed["evidence"] = dict(counterexample="table", change="font", before="failed",
                                   after="passed", limits="tables")
        new, = save(self.db, changed)
        with Memory(self.path) as other:
            self.assertRaises(ValueError, save, other, changed)
        row = self.db.resolve("B", "dev", BASE["key"])
        self.assertEqual((row["version"], row["replaces"]), (2, old))
        self.assertIn("legibility", row["explanation"])
        self.db.revoke(new, "rollback")
        self.assertEqual(self.db.view("A", "dev"), [])

    def test_expiry(self):
        with patch("owner_memory.time.time", return_value=100):
            save(self.db, BASE, dict(LOCAL, expires=101))
        with patch("owner_memory.time.time", return_value=101):
            self.assertEqual(self.db.resolve("A", "dev", BASE["key"])["text"], "Inter")
            save(self.db, LOCAL)
            self.assertEqual(self.db.resolve("A", "dev", BASE["key"])["version"], 2)


if __name__ == "__main__":
    unittest.main()
