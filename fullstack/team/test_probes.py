"""Checks evidence filters against generated examples, not human or model performance."""
import json
import secrets
import sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from catalog import catalog
import probes_01,probes_18,probes_35

def run():
    cards=catalog(here.parents[1])
    seen=set()
    seed=secrets.randbelow(900000)+10000
    print('Synthetic evidence seed',seed,flush=True)
    for module,first in [(probes_01,1),(probes_18,18),(probes_35,35)]:
        def collect(n):
            entries=list(module.cases(n))
            assert len(entries)==17
            samples={r:(good,bad,edge) for r,good,bad,edge in entries}
            assert set(samples)==set(range(first,first+17))
            return samples
        baseline=collect(7)
        fresh=collect(seed)
        for role,examples in baseline.items():
            assert cards[role]['certification'] is None
            assert fresh[role][0]!=examples[0],role
            for sample in (examples,fresh[role]):
                for i,item in enumerate(sample):
                    assert isinstance(item,dict)
                    copy=json.loads(json.dumps(item,allow_nan=False))
                    assert module.validate(role,copy) is (i==0),(role,i)
            seen.add(role)
    assert seen==set(cards)
    print('PASS 51 synthetic evidence filters, 306 checks, no live certifications')

if __name__=='__main__':
    if not __debug__: raise RuntimeError('Assertions required')
    run()
