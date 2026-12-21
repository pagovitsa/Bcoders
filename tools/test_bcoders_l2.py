"""Synthetic handoff tests. No OpenAI connection, machine commands or real profile."""
import unittest
from unittest.mock import patch
from bcoders_l2 import activate, REVISION, HANDOFF, CONTINUE


class Handoff(unittest.TestCase):
    def setUp(self):
        self.calls = []
        self.return_code = 0
        self.ai = dict(auth="chatgpt", plan="pro", reasons=["CREDIT_HOLD"], remaining=65,
                       windows=[{}], paused=False, proOnly=True)
        self.doctor = dict(revision=REVISION, level="L1", profile="local-test", healthy=True,
                           paused=False, approvedAPI=0, metrics=dict(aiActive=False), ai=self.ai)
        self.pilot = dict(revision=REVISION, measurement="NOT_RUN", smoke=None, rebootVerified=False)

    def local(self, command):
        if command == "doctor":
            return dict(self.doctor, installer=HANDOFF not in self.calls)
        if command == "pilot status":
            return self.pilot
        self.calls.append(command)
        if command == HANDOFF:
            return 2
        if command == CONTINUE:
            self.pilot["id"] = "test"
            self.pilot["started"] = self.pilot["deadline"] = "fixture"
        return self.return_code

    def attempt(self, *answers):
        it = iter(answers)
        with patch("builtins.print"):
            activate(self.local, lambda _: next(it))

    def test_device_login_does_not_authorize_work(self):
        self.attempt("")
        self.assertEqual(self.calls, ["device"])

    def test_declined_billing(self):
        self.attempt("CLOSED","")
        self.assertEqual(self.calls, ["device", HANDOFF])

    def test_login_failure(self):
        self.return_code = 1
        with self.assertRaises(ValueError):
            self.attempt("CLOSED","PRO 0")
        self.assertEqual(self.calls, ["device"])

    def test_holds(self):
        for field, value in (("plan","other"), ("remaining",19), ("windows",[]),
                             ("reasons",["QUOTA_UNKNOWN"]), ("auth",None), ("paused",True)):
            self.calls.clear()
            with patch.dict(self.ai, {field:value}), self.assertRaises(ValueError):
                self.attempt("CLOSED","PRO 0")
            self.assertNotIn(CONTINUE, self.calls)

    def test_no_duplicate(self):
        self.pilot["smoke"] = {"project":"exists"}
        with self.assertRaises(ValueError):
            self.attempt("CLOSED","PRO 0")
        self.assertEqual(self.calls, [])

    def test_handoff(self):
        self.attempt("CLOSED","PRO 0")
        self.assertEqual(self.calls, ["device", HANDOFF, CONTINUE])


if __name__ == "__main__":
    unittest.main()
