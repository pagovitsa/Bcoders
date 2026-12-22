"""Audit historical static reviews, never grant production permissions."""
import json
import sys
import unittest
from hashlib import sha256
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from catalog import catalog

root = here.parents[1]
projects = ["office-cc1db05e-d146-4a05-9dcf-1573473d4c47","office-979050be-36df-48b0-8b77-a51638ea93e9"]
gate = '4225b47160bb82a32951c82cc88c82bb710b5df9'


def read(name):
    return json.loads((root / 'memory/ci' / (name + '.json')).read_text())


def source(project, role):
    directory = root / 'fullstack/pair' / ('repair', 'library')[projects.index(project)]
    paths = ['lib/domain.ts'] if role == 29 else ['app/layout.tsx', 'app/page.tsx', 'app/style.css']
    previous = ''.join(f'FILE {path}\n{(directory / path).read_text()}\n' for path in paths)
    return sha256(previous.encode()).hexdigest()


class Review(unittest.TestCase):
    def test_receipts(self):
        roles = catalog(root)
        sessions = {p['session'] for name in ['screen', 'clarified']
                    for r in read('06bbf58-' + name)['rows'] for p in r['pair']}
        self.assertEqual(len(sessions), 104)
        authors = read('dual-pro')['artifacts']
        self.assertEqual({(r['project'], r['actor']) for r in authors},
                         {(p, role) for p in projects for role in [27, 29]})
        sessions.update(r['session'] for r in authors)
        self.assertEqual(len(sessions), 108)
        requests = set()
        accepted = set()
        for name, count in [('4225b47', 7), ('dcffae2', 4), ('38ee156', 4), ('d063d8c', 2)]:
            reviews = read(name + '-pair')
            self.assertEqual(len(reviews), count)
            for r in reviews:
                self.assertEqual(r['revision'], gate)
                self.assertIn(r['project'], projects)
                self.assertNotIn(r['session'], sessions)
                self.assertNotIn(r['request'], requests)
                for k in ['request', 'source', 'session']:
                    self.assertRegex(r[k], r'^[0-9a-f]{64}$')
                sessions.add(r['session'])
                requests.add(r['request'])
                if r['body']['verdict'] != 'pass':
                    continue
                author = {36: 29, 40: 27}[r['actor']]
                self.assertEqual(roles[author]['reviewer'], r['actor'])
                self.assertEqual(r['source'], source(r['project'], author))
                self.assertEqual(r['phase'], 'access' if author == 27 else 'recheck')
                accepted.add((r['project'], author))
        self.assertEqual(len(accepted), 4)


class Samples(unittest.TestCase):
    def test_isolated_campaign(self):
        import tempfile
        sys.path.insert(0, str(root / 'tools'))
        from work_samples import run, save
        roles = catalog(root)
        calls = []
        def fake(req, rev, actor, start):
            save(start, req)
            calls.append(actor)
            goal=json.loads(req['goal'])
            return dict(revision=rev,role=actor,session=str(len(calls)),
                        body=dict(quote=goal['source'][:12],verdict='hold' if goal['dossier'] else 'propose'))
        with tempfile.TemporaryDirectory() as temp:
            folder=Path(temp)
            sources={p:(root/'fullstack/pair'/p/'lib/domain.ts').read_text() for p in ['repair','library']}
            run(folder,gate,roles,sources,fake)
            run(folder,gate,roles,sources,fake)
            self.assertEqual(len(calls),204)
            (folder/'01-repair-author.json').unlink()
            with self.assertRaises(RuntimeError):
                run(folder,gate,roles,sources,fake)
            self.assertEqual(len(calls),204)


if __name__ == '__main__':
    unittest.main()
