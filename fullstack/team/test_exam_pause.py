"""The operator cannot schedule either mass campaign while the pilot is active."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
import role_exam
import work_samples


class MassExamPause(unittest.TestCase):
    def test_individual_review_is_unaffected(self):
        for office in ('roleEvidence', 'projectReview', 'projectPatch'):
            role_exam.require_mass_exams(office)

    def test_operator_and_dispatch_stop_before_reading_any_permit_or_campaign(self):
        with patch.object(Path, 'read_text', side_effect=AssertionError('unexpected read')):
            for entry in (role_exam.main, work_samples.main):
                with self.subTest(entry=entry.__module__), self.assertRaisesRegex(RuntimeError, 'mass exams paused'):
                    entry()
            for office in ('roleExam', 'workSample'):
                with self.subTest(office=office), self.assertRaisesRegex(RuntimeError, 'mass exams paused'):
                    role_exam.invoke({'office': office}, 'synthetic', 1, None)


if __name__ == '__main__':
    unittest.main()
