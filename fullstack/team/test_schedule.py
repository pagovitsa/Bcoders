import json
import sys
import tempfile
import unittest
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from catalog import catalog
from schedule import Schedule,validate_plan

class Tests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path=Path(tmp.name)/'ledger'
        self.roles=catalog(here.parents[1])
        self.now=0
        self.db=Schedule(self.path,self.roles,lambda:self.now)
        self.plan=json.loads((here/'cancellation.json').read_text())
        self.base='1'*64
        self.key=('demo','plan')
        self.author=dict(identity='author',session='source',role=2)
        self.db.add('demo',self.base,self.plan)

    def test_graph(self):
        self.assertEqual({t['role'] for t in self.plan},{2,15,16,31,33,29,30,27,26,36,38,43,46,48})
        for patch in [dict(deps=['plan']),dict(deps=['absent']),dict(reviewer=2),
                      dict(paths=['../x'])]:
            with self.assertRaises(ValueError):
                validate_plan([{**self.plan[0],**patch}],self.roles)
        with self.assertRaises(ValueError):
            validate_plan([self.plan[0],dict(self.plan[0],id='other')],self.roles)

    def test_repair(self):
        db=self.db
        for passed in (False,True):
            if passed:
                self.author.update(identity='replacement',session='second')
            task=db.change(self.key,'claim',**self.author)
            args=dict(base=self.base,lease=task['lease'],files={'docs/cancellation.md':'test plan'},**self.author)
            with self.assertRaises(ValueError):
                db.change(self.key,'submit',**{**args,'files':{'extra':'x'}})
            with self.assertRaises(ValueError):
                db.change(self.key,'submit',**{**args,'role':27})
            s=db.change(self.key,'submit',**args)
            judge=dict(identity='judge',role=5,session='review',artifact=s['artifact'],lease=s['lease'],
                       test='synthetic T1',passed=passed)
            for patch in [dict(identity='author'),dict(role=1),dict(session='source'),dict(identity=None),dict(session=None),dict(artifact='x')]:
                with self.assertRaises(ValueError):
                    db.change(self.key,'review',**{**judge,**patch})
            db.change(self.key,'review',**judge)
            with self.assertRaises(ValueError):
                db.change(self.key,'review',**judge)
        self.assertEqual(db.current()[self.key]['status'],'accepted')
        self.assertEqual(db.current()[self.key]['attempt'],2)

    def test_rehearsal(self):
        # Deliberately artificial payloads exercise dispatch only, never certification.
        db=self.db
        artifacts={}
        for task in self.plan:
            k=task['id']
            key=('demo',k)
            actor=dict(identity='author-'+k,session='source-'+k,role=task['role'])
            s=db.change(key,'claim',**actor)
            self.assertEqual(s['inputs'],[artifacts[d] for d in task['deps']])
            payload={p:'synthetic-'+k for p in task['paths']}
            args=dict(base=self.base,lease=s['lease'],**actor)
            if len(payload)>1:
                with self.assertRaises(ValueError):
                    db.change(key,'submit',files={task['paths'][0]:'partial'},**args)
            result=db.change(key,'submit',files=payload,**args)
            db.change(key,'pause')
            resumed=db.change(key,'resume')
            self.assertEqual(resumed['status'],'review')
            self.assertEqual(resumed['attempt'],1)
            judge=dict(identity='qa-'+k,session='check-'+k,role=task['reviewer'],
                       test='synthetic only',artifact=result['artifact'],passed=True)
            with self.assertRaises(ValueError):
                db.change(key,'review',lease=result['lease'],**judge)
            verdict=db.change(key,'review',lease=resumed['lease'],**judge)
            artifacts[k]=verdict['artifact']
        self.assertEqual(len(set(artifacts.values())),14)
        self.assertEqual(db.current()['demo','package']['status'],'accepted')

    def test_blocked_slot(self):
        self.db.change(self.key,'claim',**self.author)
        self.db.add('second',self.base,self.plan)
        self.now=121
        self.db.change(self.key,'expire')
        db=Schedule(self.path,self.roles)
        self.assertEqual(db.current()[self.key]['status'],'uncertain')
        with self.assertRaisesRegex(ValueError,'slot'):
            db.change(('second','plan'),'claim',**self.author)
        with self.assertRaisesRegex(ValueError,'dependency'):
            db.change(('second','flow'),'claim',**self.author)
        for project in ('third','fourth'):
            db.add(project,self.base,[dict(self.plan[0],kind='local')])
            key=project,'plan'
            db.change(key,'claim',**self.author)
            self.assertEqual(db.current()[key]['status'],'assigned')

unittest.main()
