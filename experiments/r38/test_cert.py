"""Run from the repository root with python -B experiments/r38/test_cert.py."""
import unittest

from cert import decide


class CertificationTests(unittest.TestCase):
    def setUp(self):
        self.first = dict(project="alpha", version="v2", worker="author", reviewer="judge",
                          unseen=True, gain=True, regression=False)
        self.second = dict(self.first, project="beta")
        self.rows = [self.first, self.second]

    def test_two_or_more_distinct_projects(self):
        for rows in (self.rows, self.rows[::-1], self.rows + [dict(self.first, project="gamma")]):
            with self.subTest(rows=rows):
                self.assertEqual(decide("v2", rows), "eligible")

    def test_insufficient_duplicate_or_malformed_evidence(self):
        duplicate = dict(self.first, reviewer="other")
        for rows in (None, {}, [], [self.first], [self.first, duplicate],
                     self.rows + [duplicate], self.rows + [None], self.rows + [[]]):
            with self.subTest(rows=rows):
                self.assertEqual(decide("v2", rows), "hold")

    def test_version_must_be_valid_even_when_rows_match(self):
        for version in ("", "  ", 2, None):
            with self.subTest(version=version):
                rows = [dict(row, version=version) for row in self.rows]
                self.assertEqual(decide(version, rows), "hold")

    def test_every_field_is_required(self):
        for key in self.second:
            row = self.second.copy()
            del row[key]
            with self.subTest(missing=key):
                self.assertEqual(decide("v2", [self.first, row]), "hold")

    def test_invalid_additional_evidence_blocks_eligibility(self):
        for key, values in (
            ("project", ("", " ", None, 3)),
            ("version", ("v1", "", None, 2)),
            ("worker", ("judge", "", " ", None, 1)),
            ("reviewer", ("author", "", " ", None, 1)),
            ("unseen", (False, 1, "true", None)),
            ("gain", (False, 1, "true", None)),
            ("regression", (0, 1, "false", None)),
        ):
            for value in values:
                row = dict(self.first, project="gamma")
                row[key] = value
                with self.subTest(key=key, value=value):
                    self.assertEqual(decide("v2", self.rows + [row], "stable-v1"), "hold")

    def test_rollback_requires_valid_regression_and_known_baseline(self):
        failed = dict(self.second, regression=True)
        rows = [self.first, failed]
        self.assertEqual(decide("v2", rows, "stable-v1"), "rollback")
        self.assertEqual(decide("v2", self.rows, "stable-v1"), "eligible")
        for baseline in (None, "", "stable-v2", True):
            with self.subTest(baseline=baseline):
                self.assertEqual(decide("v2", rows, baseline), "hold")
        for change in (dict(version="v1"), dict(reviewer="author"), dict(project="alpha")):
            with self.subTest(change=change):
                invalid = dict(failed, **change)
                self.assertEqual(decide("v2", [invalid, self.first], "stable-v1"), "hold")


if __name__ == "__main__":
    unittest.main()
