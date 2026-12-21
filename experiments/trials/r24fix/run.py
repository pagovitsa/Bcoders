"""Run original recovery matrix plus reviewer identity regressions."""
from contextlib import closing
from pathlib import Path
import runpy
import json
import sqlite3
import tempfile

here = Path(__file__).parent
base = runpy.run_path(str(here.parent / 'r24/run.py'))
fixed = runpy.run_path(str(here / 'v2.py'))
a, b = base['A'], base['B']
roster = [(*r[:3], actor, role) for r in (a,b)
          for actor,role in [('maker','writer'), ('j1','judge'), ('j2','judge')]]


def init(folder, case):
    base['seed'](folder,case)
    fixed['install'](folder,roster)


def matrix():
    original = json.loads((here.parent/'r24/results.json').read_text())
    # Use the same caller and assertions as R24. Original engine remains on disk.
    trial = base['trial']
    trial.__globals__['seed'] = init
    base['engine']['advance'] = fixed['deliver']
    for case, expected in original['cases'].items():
        with tempfile.TemporaryDirectory() as tmp:
            assert trial(Path(tmp), case) == expected
    return len(original['cases'])


def experiment(name, author, judge, late):
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)
        init(folder,'clean')
        if late:
            assert base['wave'](folder,'after_pending') == ['killed']
        with closing(sqlite3.connect(folder / 'queue.db')) as q, q:
            q.execute("UPDATE jobs SET author=? WHERE project='north'",(author,))
            q.execute("UPDATE votes SET reviewer=? WHERE project='north' AND reviewer='j2'",(judge,))
        expected = 'review_hold' if judge==author else 'roster_hold'
        for i in range(2):
            assert fixed['deliver'](folder,a,author,lambda:9)==expected, name
        assert fixed['deliver'](folder,b,'maker',lambda:9) in ('confirmed','written')
        state=base['snapshot'](folder)
        assert state['p2']==state['archive']==[b]
        assert state['pending']==([a,b] if late else [b])
        return expected


def main():
    variants={'empty':('maker',''),'space':('maker',' '),'alias':('maker','j1 '),
              'self alias':('maker','maker '),'writer':('','j2'),'unknown':('maker','j3'),
              'case':('maker','J2'),'author alias':('maker ','j2'),'self':('maker','maker')}
    summary={'cases':matrix()}
    for late in [False,True]:
        summary['after_pending' if late else 'before_pending']={
            key:experiment(key,*args,late) for key,args in variants.items()}
    print(json.dumps(summary,indent=2))


if __name__=='__main__':
    main()
