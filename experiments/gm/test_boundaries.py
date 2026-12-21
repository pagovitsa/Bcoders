"""R28 regression cases for the frozen GM-01 decision rule, offline only."""
import unittest
from decision import Report, decide


class Boundaries(unittest.TestCase):
    def setUp(self):
        self.groups = {"gate": "guard", "extra": "innovation", "one": "quality", "two": "quality"}
        self.versions = {k: "release-" + k for k in "ABCD"}

    def compare(self, base=True, challenger=True, finalist=None):
        evidence = {}
        for k, version in self.versions.items():
            gate = base if k == "A" else challenger
            passed = dict(gate=gate, extra=False, one=k == "B", two=k == "B")
            evidence[k] = Report(version, "sample", True, True, passed)
        return decide(self.groups, self.versions, "sample", evidence, finalist=finalist)

    def test_guard_does_not_depend_on_baseline_passing_it(self):
        result = self.compare(base=False, challenger=False)
        self.assertEqual(result["action"], "block")
        self.assertEqual(result["rejected"]["B"], ["guard", ["gate"]])

    def test_exact_gain_is_eligible(self):
        self.assertEqual(self.compare()["selected"], "B")

    def test_two_names_are_not_a_finalist(self):
        with self.assertRaisesRegex(ValueError, "Invalid finalist"):
            self.compare(finalist="BC")


if __name__ == "__main__":
    unittest.main()
