import json
import sys
import tempfile
import unittest
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from accept8 import verify, digest, VIEWS, ROUTE, COMMON, CASES


class TechnicalAcceptance(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.inputs = {'suiteHash': 'suite'}
        self.prepare('repairs')

    def prepare(self, project):
        directory, required, maintenance = CASES[project]
        self.project = project
        self.qa = self.folder / directory
        self.qa.mkdir()
        pictures = {}
        for size in VIEWS:
            path = self.qa / (size+'.png')
            path.write_text(size)
            pictures[path.name] = digest(path)
        self.rows, versions = [], []
        for v in (1, 2):
            path = self.folder / f'{project}-v{v}.zip'
            source = f'app {v}'.encode()
            with ZipFile(path, 'w') as archive:
                archive.writestr('index.html', 'pilot')
                archive.writestr('app/studio/Studio.tsx', source)
            first = self.rows[0] if self.rows else {}
            common = dict(version=v, digest=digest(path), sourceHash=sha256(source).hexdigest())
            checks = COMMON | required | ({maintenance} if v == 2 else set())
            versions.append(dict(common, views=sorted(VIEWS), checks=sorted(checks),
                                 variantSourceHash=sha256(source+b' variant').hexdigest()))
            attempts = [dict(stage=s, role=r, thread=f's{v}{s}' if s != 'quality' else None,
                             attempt=f'a{v}{s}') for s, r in ROUTE]
            self.rows.append(dict(common, id=str(v), project=project, origin='SIMULATED_AI',
                                  intent='create' if v == 1 else 'revise', base=first.get('id'),
                                  baseDigest=first.get('digest'), command=str(v),
                                  briefHash=sha256(str(v).encode()).hexdigest(), criteriaHash=str(v),
                                  wrongDigestRejected=v == 2, baseRecovered=v == 2,
                                  plan=dict(mode='A',coordination='gm',teams=[dict(lead=26,workers=[])]),
                                  attempts=attempts, qa=15, review=4, checks=['test'],
                                  approvals=[dict(service='bc-office-qa', checks=15),
                                             dict(service='bc-review', checks=4)]))
        self.ledger = {row['id']: deepcopy(row) for row in self.rows}
        self.proof = dict(self.inputs, project=project, schema=1, passed=True, browser='synthetic',
                          screenshots=pictures, versions=versions, rollback=self.rows[0]['digest'])

    def verify(self):
        (self.qa / 'summary.json').write_text(json.dumps(self.proof))
        return verify(self.folder, self.project, self.rows, self.ledger, self.inputs)

    def test_create_and_revise(self):
        self.assertEqual(self.verify(), [row['digest'] for row in self.rows])
        self.proof['versions'][0]['checks'].remove('second-reload-mutation-rejected')
        self.assertRaisesRegex(ValueError, 'coverage', self.verify)
        self.prepare('library')
        self.assertEqual(self.verify(), [row['digest'] for row in self.rows])
        self.proof['versions'][1]['checks'].remove('cancel')
        self.assertRaisesRegex(ValueError, 'coverage', self.verify)

    def test_direct_requires_empty_advisory_plan_and_separate_review(self):
        for row in (self.rows[1], self.ledger['2']):
            del row['attempts'][1:3]
        self.assertRaisesRegex(ValueError, 'separate duties', self.verify)
        for row in (self.rows[1], self.ledger['2']):
            row['plan']['teams'] = []
        self.assertEqual(self.verify(), [row['digest'] for row in self.rows])
        for row in (self.rows[1], self.ledger['2']):
            row['attempts'][2]['role'] = 27
        self.assertRaisesRegex(ValueError, 'separate duties', self.verify)

    def test_self_review_even_if_export_matches_ledger(self):
        for row in (self.rows[1], self.ledger['2']):
            row['attempts'][4]['role'] = 27
        self.assertRaisesRegex(ValueError, 'separate duties', self.verify)

    def test_reused_author_session(self):
        for row in (self.rows[1], self.ledger['2']):
            row['attempts'][3]['thread'] = self.rows[0]['attempts'][3]['thread']
        self.assertRaisesRegex(ValueError, 'reused', self.verify)

    def test_revoked_or_mismatched_receipt(self):
        self.ledger['1']['criteriaHash'] = 'stale'
        self.assertRaisesRegex(ValueError, 'lab mismatch', self.verify)
        del self.ledger['1']
        self.assertRaisesRegex(ValueError, 'missing receipt', self.verify)

    def test_incomplete_qa_and_revision(self):
        self.proof['versions'][0]['checks'].remove('mutation-rejected')
        self.assertRaisesRegex(ValueError, 'coverage', self.verify)
        self.rows[1]['baseDigest'] = 'wrong'
        self.assertRaisesRegex(ValueError, 'rollback', self.verify)

    def test_package_was_replaced(self):
        (self.folder / 'repairs-v1.zip').write_bytes(b'changed')
        self.assertRaisesRegex(ValueError, 'package digest', self.verify)


if __name__ == '__main__':
    unittest.main()
