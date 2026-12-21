"""Split public memory inputs, submitted work and sealed answers. Only synthetic material."""
import json
from pathlib import Path
from collections import Counter
import hashlib

projects = ['desk','press','board']
calls = json.loads(Path('calls.json').read_text())
known = set(calls['ids'])
challenge = json.loads(Path('challenge.json').read_text())
index = {}
truth = {}
for key in projects:
    data = json.loads(Path(key+'.json').read_text())
    cards = data['cards']
    ids = {c['id'] for c in cards}
    assert len(cards)==len(ids)==12
    assert len(data['queries'])==6 and len(challenge[key])==4
    assert Counter(t['group'] for t in data['tests'])==dict(core=4,local=8,extra=3)
    assert len({json.dumps(t['x'],sort_keys=True) for t in data['tests']})==15
    for card in cards:
        assert set(card)=={'id','text','topic','symbol'}
        assert card['symbol'] in known and len(card['text'].encode())<=230, card
    questions=[]
    for i,raw in enumerate(data['queries']+challenge[key]):
        q=dict(raw)
        gold=q.pop('gold')
        assert q['symbol'] in known|{''} and set(q)=={'topic','symbol','text'},q
        assert set(gold)<=ids and 1<=len(set(gold))==len(gold)<=3
        if not i: assert len(gold)==3
        truth[key+str(i)] = gold
        questions.append(q)
    index[key]=dict(cards=cards,questions=questions)
Path('source.json').write_text(json.dumps(index,sort_keys=True)+'\n')
Path('truth.json').write_text(json.dumps(truth,sort_keys=True)+'\n')
print('Synthetic source',hashlib.sha256(Path('source.json').read_bytes()).hexdigest())
