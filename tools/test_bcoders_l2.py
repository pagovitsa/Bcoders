"""Synthetic login checks. No external service or real profile."""
import unittest
from unittest.mock import patch
from bcoders_l2 import activate, connect, HANDOFF

REVISION = "a" * 40


class Handoff(unittest.TestCase):
    def setUp(self):
        self.calls = []
        self.doctor = dict(revision=REVISION, level="L1", profile="local-test", healthy=True,
                           paused=False, installer=True, approvedAPI=0, metrics=dict(aiActive=False),
                           ai=dict(paused=False, proOnly=True))
        self.ai = dict(auth="chatgpt", plan="pro", reasons=[], allowed=True)
        self.login_code = 0

    def local(self, command):
        if command == "doctor":
            return self.doctor
        self.calls.append(command)
        if command == HANDOFF:
            self.doctor["installer"] = False
            return 2
        if command == "pro check":
            return {"ai": self.ai}
        if command == "pro login":
            self.ai = dict(auth="chatgpt", plan="pro", reasons=[], allowed=True)
            return self.login_code
        self.fail(command)

    def attempt(self):
        with patch("builtins.print"):
            activate(self.local, REVISION)

    def test_bad_destination(self):
        for alias in ("-oProxyCommand=x", "a b", ""):
            with self.assertRaises(ValueError):
                connect(alias)

    def test_device_login_does_not_authorize_work(self):
        self.ai = dict(allowed=False, reasons=["AUTH_REQUIRED"])
        self.attempt()
        self.assertEqual(self.calls, [HANDOFF, "pro check", "pro login", "pro check"])

    def test_no_installer(self):
        self.doctor["installer"] = False
        self.ai = dict(allowed=False, reasons=["AUTH_REQUIRED"])
        self.attempt()
        self.assertEqual(self.calls, ["pro check", "pro login", "pro check"])

    def test_login_failure(self):
        self.login_code = 1
        self.ai = dict(allowed=False, reasons=["AUTH_REQUIRED"])
        with self.assertRaises(ValueError):
            self.attempt()
        self.assertEqual(self.calls, [HANDOFF, "pro check", "pro login"])

    def test_holds(self):
        for field, value in (("plan", "other"), ("allowed", False), ("reasons", ["ACCOUNT_CHANGED"]), ("auth", None)):
            self.calls.clear()
            with patch.dict(self.ai, {field: value}), self.assertRaises(ValueError):
                self.attempt()
            self.assertNotIn("pro login", self.calls)

    def test_paused(self):
        self.doctor["paused"] = True
        with self.assertRaises(ValueError):
            self.attempt()
        self.assertEqual(self.calls, [])

    def test_existing_session(self):
        self.attempt()
        self.assertEqual(self.calls, [HANDOFF, "pro check"])

    def test_revision(self):
        self.doctor["revision"] = "b" * 40
        with self.assertRaises(ValueError):
            self.attempt()
        self.assertEqual(self.calls, [])


if __name__ == "__main__":
    unittest.main()
