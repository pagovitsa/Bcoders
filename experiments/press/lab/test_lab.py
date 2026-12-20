"""Regression tests for the predeclared selection rules and frozen results."""
import unittest
from score import decision, replay, data


def row(tests, design, idea, eligible=True):
    return dict(tests=tests, design=design, idea=idea, eligible=eligible)


class DecisionTests(unittest.TestCase):
    def test_critical_failure_and_no_winner(self):
        rejected = row(15, 16, 8, False)
        self.assertEqual(decision({"x":rejected})["outcome"], "none")
        self.assertEqual(decision({"x":rejected,"y":row(12,9,3)})["outcome"], "y")

    def test_distance_is_from_best(self):
        teams = {"a":row(16, 14, 5), "b":row(15, 15, 4), "c":row(14, 16, 8)}
        self.assertEqual(decision(teams)["tests"], ["a","b"])
        self.assertEqual(decision(teams)["outcome"], "tie")
        teams["b"]["idea"] = 7
        self.assertEqual(decision(teams)["outcome"], "b")

    def test_visual_band_precedes_innovation(self):
        scores = {"a":row(16, 11, 8), "b":row(15, 13, 2)}
        self.assertEqual(decision(scores)["outcome"], "b")
        scores["a"]["design"] = 12
        self.assertEqual(decision(scores)["outcome"], "a")

    def test_evidence(self):
        self.assertEqual(replay(), data("results.json"))


if __name__ == "__main__":
    unittest.main()
