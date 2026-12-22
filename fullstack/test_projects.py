import sys
from pathlib import Path
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).parent))
from projects import Projects,digest,dump,validate

class TestProjects(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path=Path(tmp.name)/'state'
        self.db=Projects(self.path)
        self.files={'lib/a.ts':'a','lock.json':'frozen'}
        self.task=dict(paths=['lib/a.ts','b.ts'],step='code',author=27,reviewer=38)
        self.db.change('a',0,'import',files=self.files,brief='fix',approved=digest(dump(self.files)))
        self.s=self.db.change('a',1,'assign',task=self.task)

    def test_conflict(self):
        for bad in [('b.ts','create','wrong','b'),('out','create',None,'b')]:
            with self.assertRaises(ValueError):
                self.db.change('a',2,'patch',base=self.s['hash'],lease=self.s['lease'],step='code',
                               edits=[('lib/a.ts','update',digest('a'),'new'),bad])
            self.assertEqual(self.db.read('a'),self.s)

    def test_resume(self):
        self.db.change('a',2,'pause',reason='operator')
        db=Projects(self.path)
        db.change('a',3,'resume')
        s=db.change('a',4,'assign',task=self.task)
        args=dict(base=s['hash'],step='code',edits=[('lib/a.ts','update',digest('a'),'new')])
        with self.assertRaises(ValueError):
            db.change('a',5,'patch',lease=self.s['lease'],**args)
        updated=db.change('a',5,'patch',lease=s['lease'],**args)
        self.assertEqual(updated['files']['lock.json'],'frozen')
        with self.assertRaises(ValueError):
            db.change('a',6,'review',reviewer=27,artifact=updated['hash'],passed=True)
        db.change('a',6,'review',reviewer=38,artifact=updated['hash'],passed=True,scope='isolated lab QA')
        db.change('a',7,'deliver',artifact=updated['hash'])
        with self.assertRaises(ValueError):
            db.change('a',7,'deliver',artifact=updated['hash'])

    def test_stale_review(self):
        db=self.db
        s=db.change('a',2,'patch',base=self.s['hash'],lease=self.s['lease'],step='code',edits=[('b.ts','create',None,'b')])
        db.change('a',3,'review',reviewer=38,artifact=s['hash'],passed=True,scope='isolated lab QA')
        db.change('a',4,'assign',task=self.task)
        db.change('a',5,'pause',reason='operator')
        db.change('a',6,'resume')
        with self.assertRaises(ValueError):
            db.change('a',7,'deliver',artifact=s['hash'])

    def test_cancel(self):
        self.db.change('a',2,'cancel')
        with self.assertRaises(ValueError):
            self.db.change('a',3,'assign',task=self.task)

    def test_source_map(self):
        from inventory import inventory,verify
        files={'app/page.tsx':'a','prisma/schema.prisma':'model Stop {',
               'prisma/migrations/one/migration.sql':'CREATE TABLE sample(id int)',
               'package-lock.json':'{}','package.json':'{"dependencies":{},"devDependencies":{}}'}
        release={'steps':[['step',27,38]],'checks':['qa/test.py']}
        record=inventory(files,release)
        self.assertEqual(record['models'],['Stop'])
        verify(files,release,record)
        with self.assertRaises(ValueError):
            verify({**files,'app/page.tsx':'other'},release,record)
        with self.assertRaises(ValueError):
            verify(files,{**release,'checks':['different']},record)

    def test_boundaries(self):
        for p in ('../x','x/../y','.env','/tmp/x','node_modules/x','x\\y','lib/a.ts/x','LIB/A.TS'):
            with self.assertRaises(ValueError):
                validate({**self.files,p:'bad'})
        with self.assertRaises(ValueError):
            self.db.change('other',0,'note')
        self.assertIsNone(self.db.read('other'))

unittest.main()
