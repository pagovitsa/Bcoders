"""Supplementary D048 checks. Run offline on extracted versions of one arm."""
from lab import Lab
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from pathlib import Path
import json,http.client,subprocess
from contextlib import closing
def check(lab):
    result={'duels':0,'concurrent_replays':0,'conflicts':0,'recovery':0}
    def call(op,job,key,rev,w=0):
        return lab.post('/api/'+op,dict(id=job,key=key,rev=rev),w)[0]
    def race(action,A,B):
        gate=Barrier(2,timeout=10)
        def run(worker):
            gate.wait()
            return call(action,*(A,B)[worker],worker)
        with ThreadPoolExecutor(max_workers=2) as pool:
            codes=list(pool.map(run,[0,1]))
        result['duels']+=1
        return codes
    lab.reset(3)
    for i in [1,2]:
        assert lab.post('/api/jobs',{'device':f'Station {i}','qty':5})==(201,{'id':i})
    revisions=[0,0]
    for cycle in range(20):
        same=cycle%2==0
        requests=[(1,'a'+str(cycle),revisions[0]),(2,('a' if same else 'b')+str(cycle),revisions[1])]
        codes=race('finish',*requests)
        assert sorted(codes)==[200,409],codes
        winner=codes.index(200)
        result['conflicts']+=1
        revisions[winner]+=1
        assert lab.get()['available']==lab.get(1)['available']==0
        assert call('finish',*requests[winner],1-winner)==200
        assert call('undo',winner+1,'stale'+str(cycle),revisions[winner]-1)==409
        undo=winner+1,'c'+str(cycle),revisions[winner]
        assert race('undo',undo,undo)==[200,200]
        result['concurrent_replays']+=1
        revisions[winner]+=1
        if same:assert call('finish',*requests[1-winner])==409
        assert call('finish',*requests[winner])==200
        if cycle%5==4:
            lab.up(3)
            result['recovery']+=1
        state=lab.get(1)
        assert state['available']==5 and [r['rev'] for r in state['jobs']]==revisions
        assert all(r['state']=='open' for r in state['jobs'])
    with closing(http.client.HTTPConnection('127.0.0.1',int(lab.urls[0].split(':')[-1]),timeout=6)) as c:
        c.request('POST','/api/finish',json.dumps({'id':1,'key':'missing_ack','rev':revisions[0]}),{'Content-Type':'application/json'})
        # Confirm the commit using the peer without reading the first HTTP response.
        for _ in range(100):
            if lab.get(1)['available']==0:break
        else:raise AssertionError('commit unseen')
    lab.up(3)
    assert call('finish',1,'missing_ack',revisions[0],1)==200
    assert lab.get()['available']==0 and lab.get()['jobs'][0]['rev']==revisions[0]+1
    assert lab.sql('PRAGMA integrity_check')==[('ok',)]
    result.update(replay_after_unread_response=True,integrity=True)
    return result
lab=Lab('.')
try:print(json.dumps(check(lab)))
finally:lab.close()
