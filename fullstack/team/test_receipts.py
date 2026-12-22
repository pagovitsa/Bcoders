import json
import sys
import unittest
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from receipts import audit


class TestLinks(unittest.TestCase):
    def setUp(self):
        self.plan = json.loads((here / "cancellation.json").read_text())
        self.batches = [json.loads((here.parents[1] / "memory" / "ci" / (rev + "-links.json")).read_text())
                        for rev in ("c943f27", "0209555")]

    def test_snapshot(self):
        result = audit(self.plan, self.batches)
        self.assertEqual(result["sessions"], 30)
        self.assertEqual(len(result["design_pass"]), 11)
        self.assertEqual(result["hold"], ["privacy"])
        self.assertEqual(result["pending"], ["package", "restore"])
        self.assertEqual(result["certified"], [])
        print("PASS design-only dossiers", result)

    def test_tampering(self):
        a, r = self.batches[0]["records"][:2]
        for field, value in (("actor", a["actor"]), ("session", a["session"]),
                             ("reviewed", "0"*64), ("verdict", "propose"), ("step", "flow")):
            saved = r[field]
            r[field] = value
            with self.assertRaises(ValueError):
                audit(self.plan, self.batches)
            r[field] = saved

    def test_unresolved_dependency(self):
        self.batches[0]["records"][1]["verdict"] = "hold"
        with self.assertRaisesRegex(ValueError, "dependency"):
            audit(self.plan, self.batches)


if __name__ == "__main__":
    unittest.main()
