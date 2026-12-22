"""Exercise both CLI paths in-process. No service access or actual sleeps."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import runpy
import subprocess
import unittest
from unittest.mock import patch

READY = dict(revision="current", measurement="NOT_RUN", rebootVerified=True,
             smoke={"project": "demo"}, previous={"started": 1, "closed": 2})
LIVE = dict(READY, measurement="MEASURING", started=3, deadline=4)


class PilotWindow(unittest.TestCase):
    def invoke(self, mode, statuses):
        statuses = iter(statuses)
        self.calls = []

        def run(cmd, **kwargs):
            key = " ".join(cmd[1:])
            self.calls.append(key)
            result = next(statuses) if key == "pilot status" else {
                "pilot plan --duration 72h": dict(revision="current", level="L1", paused=False, aiPaused=False),
                "doctor": dict(installer=False, healthy=True, profile="local-pro", metrics={"aiActive": False}, approvedAPI=0),
                "pro check": dict(ai=dict(allowed=True, auth="chatgpt", plan="pro")),
            }[key]
            return subprocess.CompletedProcess(cmd, 0, stdout=json.dumps(result))

        out = StringIO()
        with patch("sys.argv", ["pilot-window.py", mode, "current", "demo"]), redirect_stdout(out), \
                patch("subprocess.run", run), patch("time.sleep"):
            try:
                runpy.run_path(str(Path(__file__).with_name("pilot-window.py")), run_name="__main__")
            except SystemExit as exc:
                if exc.code != 0:
                    raise
        return out.getvalue().strip()

    def test_invalid_before_and_after_preflight(self):
        for state in [dict(LIVE, closed=5), dict(LIVE, revision="old"), dict(LIVE, smoke=None),
                      dict(LIVE, measurement="NOT_RUN"), dict(LIVE, measurement="CLOSURE_PENDING"),
                      dict(LIVE, measurement=None), dict(LIVE, measurement="CLOSED")]:
            with self.assertRaisesRegex(SystemExit, "HOLD"):
                self.invoke("--check", [state])
            self.assertEqual(self.calls, ["pilot status"])
            with self.assertRaisesRegex(SystemExit, "HOLD"):
                self.invoke("--preflight", [READY, state])
            self.assertEqual(self.calls.count("pro check"), 1)

    def test_valid(self):
        self.assertEqual(self.invoke("--check", [READY]), "READY_FOR_PREFLIGHT")
        self.assertEqual(self.invoke("--check", [LIVE]), "MEASURING 3 4")
        self.assertEqual(self.invoke("--preflight", [READY, READY, LIVE]), "MEASURING 3 4")
        self.assertEqual(self.calls.count("pro check"), 1)


if __name__ == "__main__":
    unittest.main()
