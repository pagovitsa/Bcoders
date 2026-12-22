import sys
import tempfile
import json
from pathlib import Path
import unittest
here = Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from catalog import catalog
from exams import packet,prepare,record
sys.path.insert(0,str(here.parents[1]/'tools'))
from role_exam import campaign,save


class Exams(unittest.TestCase):
    def test_scoped(self):
        root=here.parents[1]
        roles=catalog(root)
        roster=json.loads((root/'office/pro/exam-roster.json').read_text())
        rows=prepare(roles,roster)
        for row in rows:
            case=row['case']
            req=packet(row)
            if case['role'] == 41:
                wire=json.loads(json.loads(req['goal'])['input'].split('\n')[1])
                for item in wire['choices'].values():
                    for sample in item['rows']:
                        sample[0]=wire['series'][sample[0]]
                self.assertEqual(wire['choices'], row['hidden']['choices'])
            self.assertNotIn('seed',json.loads(req['goal']))
            body=dict(verdict='propose',answer='{"pick":"A"}',reason='synthetic only')
            mock=dict(role=case['role'],session='a'*64,revision='rev',body=body)
            first=record(row,req,mock,'rev',set())
            self.assertFalse(first['screen'])
            review=packet(row,first)
            judge=dict(mock,role=case['reviewer'],session='b'*64,body=dict(body,verdict='hold'))
            out=record(row,review,judge,'rev',{first['session']},first)
            self.assertFalse(out['certified'] or out['screen'])
            with self.assertRaises(ValueError):
                record(row,review,judge,'rev',{'b'*64},first)
            with self.assertRaises(ValueError):
                record(row,review,judge,'rev',set(),dict(first,body=dict(body,reason='changed')))
            with self.assertRaises(ValueError):
                packet(row,dict(first,caseHash='wrong'))
        with tempfile.TemporaryDirectory() as work:
            calls=[]
            def run(req,rev,actor,marker):
                save(marker,req)
                calls.append(actor)
                return dict(role=actor,session=f'{len(calls):064x}',revision=rev,
                            body=dict(body,verdict='propose' if len(calls)%2 else 'hold'))
            campaign(Path(work),'rev',rows,run)
            campaign(Path(work),'rev',rows,run)
            self.assertEqual(len(calls),102)
            (Path(work)/'01-reviewer.json').unlink()
            with self.assertRaisesRegex(RuntimeError,'reconciliation'):
                campaign(Path(work),'rev',rows,run)
            self.assertEqual(len(calls),102)
        with self.assertRaises(ValueError):
            prepare(roles,{})


if __name__=='__main__':
    unittest.main()
