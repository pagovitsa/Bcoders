import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from catalog import catalog
from exam_cases import challenge, score
import probes_01
import probes_18
import probes_35


class Exams(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cards = catalog(here.parents[1])

    def test_all_roles_two_variants(self):
        for seed in (7, 9876):
            visited = set()
            for module in (probes_01, probes_18, probes_35):
                for role, good, bad, edge in module.cases(seed):
                    prompt, hidden = challenge(self.cards, role, seed)
                    payload = json.loads(prompt.split("\n", 1)[1])
                    self.assertEqual(set(payload), {"criteria", "choices"})
                    self.assertEqual(payload["criteria"]["example"], self.cards[role]["example"])
                    choices = payload["choices"]
                    self.assertCountEqual(list(choices.values()), json.loads(json.dumps([good, bad, edge])))
                    for label, item in choices.items():
                        self.assertEqual(score(hidden, json.dumps({"pick": label})),
                                         item == json.loads(json.dumps(good)), role)
                    visited.add(role)
            self.assertEqual(visited, set(range(1, 52)))

    def test_blind_order_and_strict_response(self):
        for position, label in enumerate("ABC"):
            def rotate(items):
                items.insert(position, items.pop(0))
            with patch("exam_cases.secrets.SystemRandom.shuffle", side_effect=rotate):
                _, hidden = challenge(self.cards, 18, 123)
            self.assertTrue(score(hidden, json.dumps(dict(pick=label))))
            for answer in (None, label, '{"pick":"D"}', '{"pick":"A","pick":"B"}',
                           '{"pick":"A","reason":"yes"}', '{"pick":"A"} trailing'):
                self.assertFalse(score(hidden, answer))
            hidden["choices"]["A"] = {}
            self.assertRaises(ValueError, score, hidden, '{"pick":"A"}')

    def test_invalid_inputs(self):
        for role, seed in ((0, 1), (52, 1), (True, 1), (1, -1), (1, True)):
            self.assertRaises(ValueError, challenge, self.cards, role, seed)


if __name__ == "__main__":
    unittest.main()
