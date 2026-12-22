"""Kill real child processes across durable ledger transitions, using synthetic data only."""
import multiprocessing as mp
import os
import signal
import sys
import tempfile
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from projects import Projects
from export_release import export
import zipfile

def crash(path, version, action, args):
    Projects(path).change('demo',version,action,**args)
    os.kill(os.getpid(),signal.SIGKILL)

def run():
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'state'
        def step(action,**args):
            state=Projects(path).read('demo')
            version=state['version'] if state else 0
            process=mp.get_context('spawn').Process(target=crash,args=(path,version,action,args))
            process.start()
            process.join(10)
            if process.is_alive():
                process.kill()
                process.join()
            assert process.exitcode==-signal.SIGKILL
            state=Projects(path).read('demo')
            assert state['version']==version+1 and state['event']==action
            return state
        step('create',files={'a.ts':'a'},brief='demo')
        task=dict(paths=['b.ts'],step='code',author=27,reviewer=38)
        old=step('assign',task=task)
        step('pause',reason='lost worker')
        step('resume')
        s=step('assign',task=task)
        patch=dict(step='code',base=s['hash'],edits=[('b.ts','create',None,'b')])
        try:
            Projects(path).change('demo',s['version'],'patch',lease=old['lease'],**patch)
        except ValueError as exc:
            assert str(exc)=='stale lease'
        else:
            raise AssertionError('stale worker')
        s=step('patch',lease=s['lease'],**patch)
        step('review',reviewer=38,passed=True,artifact=s['hash'],scope='isolated lab QA')
        delivered=step('deliver',artifact=s['hash'])
        db=Projects(path)
        for version in (delivered['version']-1,delivered['version']):
            try:
                db.change('demo',version,'deliver',artifact=s['hash'])
            except ValueError:
                continue
            raise AssertionError('duplicate')
        assert db.read('demo')==delivered
        assert db.db.execute("SELECT COUNT(*) FROM history WHERE json_extract(state,'$.event')='deliver'").fetchone()==(1,)
        args=('demo',delivered['version'],s['hash'],tmp)
        output=export(db,*args)
        assert export(Projects(path),*args)==output
        assert list(Path(tmp).glob('*.zip'))==[output]
        with zipfile.ZipFile(output) as package:
            assert package.read('b.ts')==b'b'
        output.write_bytes(b'changed')
        try:
            export(db,*args)
        except ValueError as exc:
            assert str(exc)=='existing artifact'
        else:
            raise AssertionError('overwritten')
        assert output.read_bytes()==b'changed'
        print('PASS deterministic export and rejection of altered destination')
        print('PASS 8 forced exits, stale worker refused, one durable delivery')

if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Assertions required')
    run()
