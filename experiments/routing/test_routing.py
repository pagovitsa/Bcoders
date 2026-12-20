"""Regression checks against the archived evidence. No model or network calls."""
import json
import unittest

from dispatch import ceiling
from packet import ARMS, BOARDS, tasks, visible
from review import load
from score import idea_count, replay, score, summary


class RoutingStudy(unittest.TestCase):
    def test_equal_rosters_and_visible_reports(self):
        data = load("submissions.json")
        roster = dict(tasks())
        self.assertEqual(len(set(roster.values())), 27)
        self.assertEqual(set(data), set(roster))
        for key, row in data.items():
            cards = visible(*roster[key])
            self.assertLessEqual(len(row["pairs"]), 3)
            self.assertLessEqual(len(row["idea"].split()), 60)
            for x, y, witness in row["pairs"]:
                self.assertTrue({x, y} <= set(cards))
                self.assertLessEqual(len(witness.split()), 30)

    def test_all_three_blind_plans_can_cover_the_key(self):
        for i in range(1, 4):
            plans = load(f"gm{i}.json")
            for name, spec in BOARDS.items():
                scopes = [set(route[:4] + extra)
                          for route, extra in zip(spec["routes"], plans[name])]
                self.assertEqual([len(s) for s in scopes], [6, 6, 6])
                self.assertEqual(ceiling(spec, scopes), (3, 7))

    def test_two_agreeing_judges_and_duplicate_chain(self):
        # A~B and B~C must not collapse three ideas into one without A~C.
        panel = [{i: ("111", f) for i, f in zip(ARMS, row)}
                 for row in ("xxy", "xxx", "yxx")]
        self.assertEqual(idea_count(ARMS, panel, 2)[0], 2)
        panel[0]["A"] = ("110", "x")
        panel[1]["A"] = ("011", "x")
        self.assertEqual(idea_count(ARMS, panel, 2)[1], ["B", "C"])

    def test_critical_gate_beats_innovation(self):
        rows = score()
        for row in rows.values():
            row["C"].update(Q=100, I=100)
        self.assertEqual(summary(rows)[1], "inconclusive")
        rows["shop"]["C"]["critical"] = 3
        self.assertEqual(summary(rows)[1], "C")

    def test_archived_scores_and_rechecks(self):
        actual = replay()
        self.assertEqual(json.loads(json.dumps(actual)), load("results.json"))
        self.assertEqual(actual["selected"], "inconclusive")
        self.assertEqual(actual["omit"], {"folio": "A", "dates": "B", "shop": "inconclusive"})
        for n in (2, 3):
            totals, decision = summary(score(f"recheck{n}.json"))
            self.assertEqual(decision, "B")
            self.assertEqual([totals[a]["TP"] for a in ARMS], [17, 21, 18])


if __name__ == "__main__":
    unittest.main()
