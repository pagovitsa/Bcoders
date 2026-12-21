from unittest import TestCase
from score import leaders,mark,MAP,HIDDEN,TESTS


def grade(fail=""):
    checks={k:"miss" if k==fail else "ok" for k in TESTS+HIDDEN+["idea"]}
    return mark(dict(tests=checks,errors=[],external=[]),[[0]*6,[4]*6,[4]*6])


class Jury(TestCase):
    def test_bounds_and_median(self):
        self.assertEqual(grade()["score"],100)
        self.assertEqual(grade("idea")["score"],76)

    def test_blocker(self):
        for fail in HIDDEN:
            self.assertFalse(grade(fail)["passed"])
            self.assertEqual(grade(fail)["score"],96)

    def test_margin_and_eligibility(self):
        t={c:dict(score=s,eligible=c!="E") for c,s in zip("ABCDE",[96,94,94.25,92,100])}
        self.assertEqual(leaders(t),["A","C"])
        for c in t:t[c]["eligible"]=False
        self.assertFalse(leaders(t))

    def test_balanced_keys(self):
        for rounds in MAP.values():
            for ids in rounds:self.assertEqual(sorted(ids),list("ABCD"))
