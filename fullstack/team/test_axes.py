import sys
import tempfile
import unittest
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from axes import plan, ready, wave
from catalog import catalog
from schedule import Schedule


class AxesTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / 'ledger'
        self.roles = catalog(here.parents[1])
        self.now = 0
        self.db = Schedule(self.path, self.roles, lambda: self.now)
        self.addCleanup(self.db.db.close)
        self.base = '1' * 64
        self.db.add('campaign', self.base, plan(self.roles))

    def test_privacy_hold_only_blocks_descendants(self):
        key = ('campaign', 'c-hotel-full-privacy')
        before = {item.key for item in ready(self.db, 'campaign')}
        self.db.change(key, 'pause')
        choices = ready(self.db, 'campaign')
        self.assertEqual({item.key for item in choices}, before - {key})
        self.assertEqual({item.axis for item in choices}, set('ABCDEF'))
        self.assertIn(('campaign', 'c-cancellation'), before)
        for task, role in [('c-hotel-full-repair', 30), ('c-hotel-full-retest', 38),
                           ('f-acceptance', 49)]:
            with self.assertRaisesRegex(ValueError, 'dependency'):
                self.db.change(('campaign', task), 'claim', role=role, identity='worker', session='s')
        pick = wave(self.db, 'campaign', 'B')
        self.assertEqual([item.axis for item in pick], ['B', 'C', 'D'])
        self.assertEqual(self.db.current()[key]['status'], 'paused')

    def test_global_slot_across_ledgers_and_local_continuation(self):
        self.db.add('other', self.base, plan(self.roles))
        peer = Schedule(self.path, self.roles, lambda: self.now)
        self.addCleanup(peer.db.close)
        self.assertEqual(sum(i.kind == 'pro' for i in wave(peer, 'other')), 1)
        key = ('campaign', 'a-gm')
        self.db.change(key, 'claim', role=1, identity='gm', session='gm-call')
        for state in ('assigned', 'uncertain'):
            self.assertEqual(peer.current()[key]['status'], state)
            self.assertEqual({i.kind for i in ready(peer, 'other')}, {'local'})
            with self.assertRaisesRegex(ValueError, 'slot'):
                peer.change(('other', 'b-exam-01'), 'claim', role=1, identity='exam', session='x')
            local = wave(peer, 'other')[0]
            peer.change(local.key, 'claim', role=local.role, identity='local', session=state)
            if state == 'assigned':
                self.now = 121
                self.db.change(key, 'expire')

    def test_all_exams_have_independent_review_handoffs(self):
        exams = [i for i in ready(self.db, 'campaign') if i.axis == 'B']
        self.assertEqual(len(exams), 51)
        self.assertEqual({i.role for i in exams}, set(self.roles))
        for item in exams:
            author = dict(role=item.role, identity='author', session=item.key[1])
            task = self.db.change(item.key, 'claim', **author)
            self.db.change(item.key, 'submit', **author, lease=task['lease'], base=self.base,
                           files={task['spec']['paths'][0]: 'synthetic sample'})
        checks = [i for i in ready(self.db, 'campaign') if i.axis == 'B']
        self.assertEqual(len(checks), 51)
        states = self.db.current()
        for item in checks:
            state = states[item.key]
            author = state['spec']['role']
            self.assertEqual(item.event, 'review')
            self.assertNotEqual(item.role, author)
            self.assertEqual(item.role, self.roles[author]['reviewer'])
            self.assertIsNone(self.roles[author]['certification'])
        first = checks[0]
        state = states[first.key]
        with self.assertRaisesRegex(ValueError, 'review'):
            self.db.change(first.key, 'review', lease=state['lease'], role=first.role,
                           identity='author', session='other', artifact=state['artifact'],
                           test='synthetic', passed=True)
        self.roles[first.role]['version'] = 'changed'
        self.assertNotIn(first, ready(self.db, 'campaign'))


if __name__ == '__main__':
    unittest.main()
