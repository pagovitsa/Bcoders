"""Synthetic handoff tests. No OpenAI connection, machine commands or real profile."""
import unittest
from unittest.mock import patch
from bcoders_l2 import activate, REVISION, HANDOFF, CONTINUE, trusted_login


class Handoff(unittest.TestCase):
    def test_only_official_browser_login(self):
        url = ("https://auth.openai.com/oauth/authorize?code_challenge_method=S256&state=sample"
               "&code_challenge=sample&redirect_uri=http%3A%2F%2Flocalhost%3A1455%2Fauth%2Fcallback")
        self.assertTrue(trusted_login(url))
        self.assertTrue(trusted_login(url.replace("localhost", "127.0.0.1")))
        for value in (url.replace("localhost", "0.0.0.0"), url.replace("localhost", "127.0.0.2"),
                      url.replace("1455", "8080"), url.replace("auth.openai.com", "auth.openai.com.example"),
                      url.replace("https:", "http:"), url.replace("S256","plain"),
                      url + "&redirect_uri=http://example.invalid", url + "#invalid"):
            self.assertFalse(trusted_login(value))

    def setUp(self):
        self.calls = []
        self.backup = "2026-12-21T06:00:00Z"
        self.return_code = 0
        self.ai = dict(auth="chatgpt", plan="pro", reasons=["CREDIT_HOLD"], remaining=65,
                       windows=[{}], paused=False, proOnly=True)
        self.doctor = dict(revision=REVISION, level="L1", profile="local-test", healthy=True,
                           paused=False, approvedAPI=0, metrics=dict(aiActive=False), ai=self.ai)
        self.pilot = dict(revision=REVISION, measurement="NOT_RUN", smoke=None, rebootVerified=False)

    def local(self, command):
        if command == "status":
            return dict(generatedAt="2026-12-21T06:05:00Z",metrics=dict(backupAt=self.backup))
        if command == "doctor":
            return dict(self.doctor, installer=HANDOFF not in self.calls)
        if command == "pilot status":
            return self.pilot
        self.calls.append(command)
        if command == HANDOFF:
            return 2
        if command == CONTINUE:
            self.pilot.update(id="test", measurement="MEASURING")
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

    def test_backup_age(self):
        for stamp in (None, "2026-12-21T05:30:00Z", "2026-12-21T06:30:00Z"):
            self.calls.clear()
            self.backup = stamp
            with self.assertRaises(ValueError):
                self.attempt("CLOSED", "PRO 0")
            self.assertNotIn(CONTINUE,self.calls)


if __name__ == "__main__":
    unittest.main()
