import unittest
from score import component,leaders,overall


def result(fail=None,marks=None):
    report=dict(tests={str(i):"fail" if i==fail else "ok" for i in range(1,11)},external=[])
    return component(report,marks or [[4]*6]*3)


class Score(unittest.TestCase):
    def test_bounds(self):
        self.assertEqual(result()["score"],100)
        self.assertEqual(result(marks=[[0]*6]*3)["score"],40)

    def test_insight(self):
        self.assertEqual(result(10)["score"],72)
        self.assertTrue(result(10)["qualified"])

    def test_loss(self):
        self.assertFalse(result(7)["qualified"])
        self.assertEqual(leaders({"a":result(7),"b":result(10)},["a","b"]),["b"])

    def test_tie(self):
        rows={c:dict(qualified=True,score=s) for c,s in zip("abc",[96,94,94.25])}
        self.assertEqual(leaders(rows,rows),["a","c"])

    def test_median(self):
        self.assertEqual(result(marks=[[0]*6,[4]*6,[4]*6])["score"],100)

    def test_failing_portfolio(self):
        from score import NAMES
        outputs=overall([{c:result(fail) for c in NAMES} for fail in (None,1,None)])
        self.assertFalse(leaders(outputs))
        self.assertEqual(outputs["elm"]["eligible"],2)
        self.assertEqual(outputs["elm"]["quality"]+outputs["elm"]["innovation"],outputs["elm"]["score"])
