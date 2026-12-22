"""Audit sanitized receipts without assigning any production capability."""
import json
import sys
import unittest
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from catalog import catalog


class Campaign(unittest.TestCase):
    def test_receipt_links(self):
        root=here.parents[1]
        roles=catalog(root)
        sessions=set()
        inputs=set()
        for name, ids, held in [('screen',list(range(1,52)),[9]),('clarified',[9],[])]:
            data=json.loads((root/'memory/ci'/('06bbf58-'+name+'.json')).read_text())
            self.assertEqual(data['revision'],'06bbf58b37fd51a3a58086cccec687ae0def5f53')
            self.assertEqual(data['certified'],[])
            self.assertEqual([x['role'] for x in data['rows']],ids)
            self.assertEqual(data['pending'],held)
            self.assertEqual(data['pairs'],len(ids))
            self.assertEqual(data['sessions'],2*len(ids))
            self.assertEqual(data['matches'],len(ids)-len(held))
            for row in data['rows']:
                self.assertNotIn(row['caseHash'],inputs)
                inputs.add(row['caseHash'])
                author,judge=row['pair']
                self.assertEqual(author['role'],row['role'])
                self.assertEqual(judge['role'],roles[row['role']]['reviewer'])
                self.assertEqual(author['verdict'],'propose')
                self.assertEqual(judge['reviewed'],author['receipt'])
                self.assertIsNone(author['reviewed'])
                for r in row['pair']:
                    for key in ('session','packetHash','receipt'):
                        self.assertRegex(r[key],r'^[0-9a-f]{64}$')
                    self.assertNotIn(r['session'],sessions)
                    sessions.add(r['session'])
                    self.assertTrue(r['matched'])
                expected=row['role'] not in held
                self.assertEqual(row['screen'],expected)
                self.assertEqual(judge['verdict'],'pass' if expected else 'hold')
        self.assertEqual(len(sessions),104)


if __name__=='__main__':
    unittest.main()
