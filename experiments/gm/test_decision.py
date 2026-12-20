"""Policy tests with synthetic reports and an offline replay of measured results."""
from dataclasses import replace
from itertools import permutations
import json
import unittest

from decision import Report, decide
from run import ROOT, replay
from baseline import search as base_search
from proposal_d import search as finalist_search


class DecisionTest(unittest.TestCase):
    def setUp(self):
        self.groups = {"gate": "guard", "extra": "innovation",
                       **{str(i): "quality" for i in range(6)}}
        self.versions = {k: "build-" + k for k in "ABCD"}
        self.reports = {k: self.make(k, n) for k, n in zip("ABCD", [1, 5, 4, 3])}

    def make(self, key, score, *, gate=True, extra=False):
        values = {str(i): i < score for i in range(6)}
        values.update(gate=gate, extra=extra)
        return Report(self.versions[key], "test", True, True, values)

    def choose(self, **args):
        return decide(self.groups, self.versions, "test", self.reports, **args)

    def transfer(self):
        pair = {k: self.reports[k] for k in "AD"}
        versions = {k: self.versions[k] for k in pair}
        return decide(self.groups, versions, "test", pair, finalist="D",
                      innovation_required=True)

    def test_simplest_in_direct_band(self):
        result = self.choose()
        self.assertEqual(result["band"], ["B", "C"])
        self.assertEqual(result["selected"], "B")

    def test_no_chain_and_order_irrelevant(self):
        self.reports["D"] = self.make("D", 3, extra=True)
        for order in permutations("ABCD"):
            self.reports = {k: self.reports[k] for k in order}
            self.assertEqual(self.choose()["selected"], "B")

    def test_innovation_requires_verification(self):
        self.reports["D"] = self.make("D", 4, extra=True)
        result = self.choose()
        self.assertEqual((result["action"], result["selected"]), ("confirm", "D"))
        self.assertTrue(result["innovation_required"])
        self.assertEqual(self.transfer()["action"], "internal_pilot")
        self.reports["D"] = self.make("D", 4)
        self.assertEqual(self.transfer()["action"], "keep_base")

    def test_mandatory_failure_excludes_top_score(self):
        self.reports["B"] = self.make("B", 6, gate=False, extra=True)
        self.assertEqual(self.choose()["selected"], "C")

    def test_regression_excludes_improvement(self):
        self.reports["B"].passed["0"] = False
        self.assertEqual(self.choose()["rejected"]["B"], ["regression", ["0"]])

    def test_missing_reviewer_or_old_artifact(self):
        original = self.reports["C"]
        for change in (dict(version="yesterday"), dict(sample="other"), dict(independent=False),
                       dict(stable=False), dict(passed={}), dict(passed=dict(original.passed, gate=1))):
            self.reports["C"] = replace(original, **change)
            self.assertEqual(self.choose()["action"], "retest")
            self.assertEqual(self.choose(retry=False)["action"], "keep_base")
        del self.reports["C"]
        self.assertEqual(self.choose()["missing"], ["C"])

    def test_baseline_without_evidence_cannot_be_retained(self):
        del self.reports["A"]
        self.assertEqual(self.choose(retry=False)["action"], "block")

    def test_threshold_and_failed_base(self):
        self.reports = {k: self.make(k, 2 if k != "A" else 1) for k in "ABCD"}
        self.assertEqual(self.choose()["action"], "keep_base")
        self.reports["A"] = self.make("A", 1, gate=False)
        self.assertEqual(self.choose()["action"], "block")

    def test_policy_denial_precedes_evaluation(self):
        self.reports.clear()
        self.assertEqual(self.choose(permitted=False)["action"], "block")

    def test_transfer_cannot_choose_runner_up(self):
        self.reports["D"] = self.make("D", 6, gate=False, extra=True)
        result = self.transfer()
        self.assertEqual(result["action"], "keep_base")
        self.assertNotIn("selected", result)

    def test_measured_results(self):
        observed = json.loads((ROOT / "observed.json").read_text(encoding="utf-8"))
        self.assertEqual(replay(), observed)

    def test_post_study_challenge_is_not_part_of_the_frozen_score(self):
        # Document the failure of the original finalist. A new method gets a new study.
        data = json.loads((ROOT / "transfer.json").read_text(encoding="utf-8"))
        products, cases = data["products"], data["cases"]
        cup = next(c for c in cases if c["q"] == "ΚΟΥΠΑ")
        self.assertEqual(base_search(cup["q"], products), [])
        extra = set(finalist_search(cup["q"], products)) - set(cup["want"])
        self.assertEqual(extra, {"X-702"})

        # Counterfactual only. Assume the query is a valid word for a box.
        self.assertEqual(base_search("κούτα", products), [])
        self.assertEqual(finalist_search("κούτα", products), cup["want"])
        cases = cases + [{"id": "box", "q": "κούτα", "group": "quality", "want": []}]
        groups = {c["id"]: c["group"] for c in cases}
        versions = {k: self.versions[k] for k in "AD"}
        reports = {}
        for key, search in (("A", base_search), ("D", finalist_search)):
            passed = {c["id"]: search(c["q"], products) == c["want"] for c in cases}
            reports[key] = Report(versions[key], "what-if", True, True, passed)
        result = decide(groups, versions, "what-if", reports, finalist="D",
                        innovation_required=True)
        self.assertEqual(result["quality"], {"A": 6, "D": 9})
        self.assertEqual(result["rejected"]["D"], ["regression", ["box"]])
        self.assertEqual(result["action"], "keep_base")


if __name__ == "__main__":
    unittest.main()
