import json
import sys
import unittest
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from catalog import catalog
from evidence import check_id, ledger
from schedule import Schedule
import probes_01
import probes_18
import probes_35


class Evidence(unittest.TestCase):
    def setUp(self):
        self.cards = catalog(here.parents[1])
        self.schedule = Schedule(":memory:", self.cards)
        self.addCleanup(self.schedule.db.close)
        self.domains = {"one": "hotel", "two": "museum"}
        self.origins = {}

    def exercise(self, project, seed, *, all_roles=False, index=0, linked=True):
        cases = {role: examples[index] for module in (probes_01, probes_18, probes_35)
                 for role, *examples in module.cases(seed) if all_roles or role == 1}
        tasks = [dict(id=str(n), deps=[], kind="local", role=n, reviewer=self.cards[n]["reviewer"],
                      criteria="offline probe", paths=[f"sample-{n}.json"], limit=1)
                 for n in cases]
        db = self.schedule
        base = "d" * 64
        db.add(project, base, tasks)
        for task in tasks:
            role = task["role"]
            key = project, task["id"]
            author = dict(role=role, session=f"a-{project}-{role}", identity="worker")
            reviewer = dict(role=task["reviewer"], session=f"r-{project}-{role}", identity="judge")
            for actor in (author, reviewer):
                self.origins[actor["session"]] = dict(**actor, model="same", origin=actor["identity"])
            claim = db.change(key, "claim", **author)
            review = db.change(key, "submit", **author, lease=claim["lease"], base=base,
                               files={task["paths"][0]: json.dumps(cases[role])})
            artifact = review["artifact"]
            db.change(key, "review", **reviewer, artifact=artifact, passed=True, lease=review["lease"],
                      test=check_id(role, artifact) if linked else "passed")

    def report(self):
        return ledger(self.schedule, self.domains, self.origins)

    def test_all_offline_only(self):
        self.exercise("one", 7, all_roles=True)
        self.assertTrue(all(row["status"] == "pending" for row in self.report().values()))
        self.exercise("two", 9876, all_roles=True)
        report = self.report()
        self.assertEqual(len(report), 51)
        for role, row in report.items():
            self.assertEqual(row["status"], "offline-only", role)
            self.assertIsNone(row["certification"])
            self.assertEqual(len(row["checks"]), 2)
            self.assertTrue(all(check["sameModel"] for check in row["checks"]))

    def test_provenance(self):
        self.exercise("one", 7)
        self.exercise("two", 8)
        self.domains["two"] = "hotel"
        self.assertEqual(self.report()[1]["status"], "pending")
        self.domains["two"] = "museum"
        self.origins["r-two-1"]["origin"] = "worker"
        self.assertEqual(self.report()[1]["status"], "pending")
        del self.origins["r-two-1"]
        self.assertEqual(self.report()[1]["status"], "pending")
        self.cards[1]["version"] = "changed"
        self.assertFalse(self.report()[1]["checks"])

    def test_replay(self):
        self.exercise("one", 7)
        self.exercise("two", 7)
        self.assertEqual(self.report()[1]["status"], "pending")

    def test_pass_claim_is_insufficient(self):
        self.exercise("one", 7, linked=False)
        self.exercise("two", 8, index=1)
        self.assertFalse(self.report()[1]["checks"])


if __name__ == "__main__":
    unittest.main()
