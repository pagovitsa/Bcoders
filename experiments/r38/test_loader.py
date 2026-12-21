"""Run from the repository root with python -B experiments/r38/test_loader.py."""
import json
import unittest
from hashlib import sha256
from pathlib import Path

from loader import prepare


# Independently transcribed from the reviewed R38.3 screen.
ALLOWED = {
    1: "studio-gm-decision",
    4: "studio-evidence-check",
    5: "studio-independent-eval",
    11: "studio-evidence-check",
    13: "studio-evidence-check",
    50: "studio-independent-eval",
}


class LoaderTests(unittest.TestCase):
    def test_packets_and_receipts_for_all_roles(self):
        task = '  Έλεγχος "Α"\nΔεύτερη γραμμή.  '
        for role in range(1, 52):
            for enabled in (True, False):
                with self.subTest(role=role, enabled=enabled):
                    if enabled and role not in ALLOWED:
                        with self.assertRaises(ValueError):
                            prepare(role, task, enabled)
                        continue
                    name = ALLOWED[role] if enabled else None
                    raw = (Path("skills") / name / "SKILL.md").read_bytes() if enabled else None
                    expected = dict(role=role, task=task, skill=raw.decode() if enabled else None)
                    encoded = json.dumps(expected, sort_keys=True, ensure_ascii=False,
                                         separators=(",", ":")).encode()
                    packet, receipt = prepare(role, task, enabled)
                    self.assertEqual(packet, expected)
                    self.assertIs(receipt["enabled"], enabled)
                    self.assertEqual(receipt, dict(
                        role=role, enabled=enabled, name=name,
                        sha256=sha256(raw).hexdigest() if enabled else None,
                        packet_sha256=sha256(encoded).hexdigest(),
                    ))

    def test_strict_flag(self):
        for flag in (0, 1, None, "false", "true", []):
            with self.subTest(flag=flag), self.assertRaises(ValueError):
                prepare(1, "task", flag)

    def test_invalid_roles_in_both_conditions(self):
        for enabled in (False, True):
            for role in (True, False, 1.0, "1", None, 0, -1, 52):
                with self.subTest(role=role, enabled=enabled), self.assertRaises(ValueError):
                    prepare(role, "task", enabled)

    def test_task_type_and_utf8_byte_limit(self):
        limit = "α" * 2048
        for enabled in (False, True):
            packet, _ = prepare(1, limit, enabled)
            self.assertEqual(packet["task"], limit)
            for task in (None, 42, b"task", "", " \t\n\u2003", limit + "a"):
                with self.subTest(task=task, enabled=enabled), self.assertRaises(ValueError):
                    prepare(1, task, enabled)


if __name__ == "__main__":
    unittest.main()
