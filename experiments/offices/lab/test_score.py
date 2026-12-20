import json
import unittest
from fractions import Fraction
from score import component,leaders,NAMES,replay,ROOT,overall

def simulated(fail=(),external=()):
    return component(dict(tests={str(i):("failed" if i in fail else "ok") for i in range(1,13)},
                          external=external),[[4]*6 for _ in range(3)])


class Rules(unittest.TestCase):
    def test_perfect(self):
        self.assertEqual(simulated()["score"],100)

    def test_bonus_gate(self):
        r=simulated([12])
        self.assertEqual(r["qualified"],1)
        self.assertEqual(r["innovation"],0)
        self.assertEqual(r["score"],36+Fraction(110,3))

    def test_critical(self):
        for i in [1,5,6,7,8,9]:
            self.assertFalse(simulated([i])["qualified"])
        self.assertFalse(simulated(external=["third party"])["qualified"])
        self.assertEqual(leaders({k:simulated([6]) for k in NAMES}),[])

    def test_two_point_rule(self):
        rows={c:dict(qualified=3,score=100-i) for i,c in enumerate(NAMES)}
        self.assertEqual(leaders(rows),["mist","dune"])
        rows["mist"]["qualified"]=2
        self.assertEqual(leaders(rows),["dune","fern"])

    def test_portfolio(self):
        full={k:simulated() for k in NAMES}
        mixed=full | {"dune":simulated([1]),"reef":simulated([12])}
        rows=overall([full,full,mixed])
        self.assertEqual(rows["dune"]["qualified"],2)
        self.assertEqual(leaders(rows),["mist","fern","moss"])

    @unittest.skipUnless((ROOT/"results.json").exists(),"no frozen evidence yet")
    def test_actual_evidence(self):
        results=json.loads(json.dumps(replay(),default=lambda f:round(float(f),4)))
        self.assertEqual(results,json.loads((ROOT/"results.json").read_text()))
