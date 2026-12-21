"""Run from the repository root with python -B experiments/r38/test_coverage_gate.py."""
import unittest
from hashlib import sha256

from coverage_gate import inspect_packet


class CoverageGateTests(unittest.TestCase):
    def setUp(self):
        self.first = dict(project="studio", version=1, rule="scope",
                          body="Μόνο εσωτερικά.\n", state="current")
        self.second = dict(self.first, rule="review", body="Independent review.")
        self.rows = [self.first, self.second]
        self.required = {row["rule"]: sha256(row["body"].encode("utf-8")).hexdigest()
                         for row in self.rows}

    def test_exact_coverage_in_any_order(self):
        for rows in (self.rows, self.rows[::-1]):
            self.assertIs(inspect_packet("studio", 1, self.required, rows), True)
        self.assertIs(inspect_packet("studio", 1, {"scope": self.required["scope"]},
                                     [self.first]), True)

    def test_invalid_scope_even_when_rows_agree(self):
        for key, values in (("project", ("", " \t\n", None, 42)),
                            ("version", (0, -1, True, 1.0, "1", None))):
            for value in values:
                scope = {"project": "studio", "version": 1, key: value}
                rows = [dict(row, **scope) for row in self.rows]
                with self.subTest(key=key, value=value):
                    self.assertIs(inspect_packet(**scope, required=self.required, rows=rows), False)

    def test_missing_extra_or_duplicate_rules(self):
        extra = dict(self.first, rule="unknown")
        for rows in ([], [self.first], [self.first, self.first], self.rows + [self.first],
                     self.rows + [extra], [self.first, extra]):
            with self.subTest(rows=rows):
                self.assertIs(inspect_packet("studio", 1, self.required, rows), False)

    def test_invalid_second_row(self):
        for key, values in (
            ("project", ("other", None)),
            ("version", (2, True, 1.0, "1")),
            ("state", ("superseded", "CURRENT", None)),
            ("rule", (None, [], {})),
            ("body", (None, 42, b"Independent review.", "\ud800", self.first["body"])),
        ):
            for value in values:
                with self.subTest(key=key, value=value):
                    rows = [self.first, dict(self.second, **{key: value})]
                    self.assertIs(inspect_packet("studio", 1, self.required, rows), False)

    def test_every_field_is_required(self):
        for key in self.second:
            row = self.second.copy()
            del row[key]
            with self.subTest(missing=key):
                self.assertIs(inspect_packet("studio", 1, self.required, [self.first, row]), False)

    def test_byte_exact_binding_to_rule(self):
        for body in ("Μόνο εσωτερικά.", "Μόνο εσωτερικά.\r\n", "Μόνο εξωτερικά.\n"):
            with self.subTest(body=body):
                rows = [dict(self.first, body=body), self.second]
                self.assertIs(inspect_packet("studio", 1, self.required, rows), False)
        swapped = {"scope": self.required["review"], "review": self.required["scope"]}
        self.assertIs(inspect_packet("studio", 1, swapped, self.rows), False)

    def test_invalid_requirements(self):
        self.assertIs(inspect_packet("studio", 1, {}, []), False)
        for required in (None, list(self.required), list(self.required.items())):
            with self.subTest(required=required):
                self.assertIs(inspect_packet("studio", 1, required, self.rows), False)
        digest = self.required["scope"]
        for value in (None, [], digest[:12], digest.upper(), digest + "\n"):
            with self.subTest(digest=value):
                self.assertIs(inspect_packet("studio", 1, {"scope": value}, [self.first]), False)
        for rule in (None, 42):
            with self.subTest(rule=rule):
                self.assertIs(inspect_packet("studio", 1, {rule: digest},
                                             [dict(self.first, rule=rule)]), False)

    def test_malformed_rows(self):
        for rows in (None, {}, tuple(self.rows), [self.first, None], [self.first, []]):
            with self.subTest(rows=rows):
                self.assertIs(inspect_packet("studio", 1, self.required, rows), False)


if __name__ == "__main__":
    unittest.main()
