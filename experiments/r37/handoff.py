"""Crash after durable DB write. A new process must rebuild cache and fence the previous owner."""
import json, os, sys, subprocess
from pathlib import Path
from lab import query, literal, database, seed, fetch, rank, arms, normalize, corpus, save

def record(key,answer,lease,worker):
    # Serialize claims with final write, and distinguish retries from stale ownership.
    return query(f"""WITH owner AS (
        SELECT * FROM ownership WHERE batch='trial' AND lease={lease} AND worker='{worker}' FOR UPDATE
      ), made AS (
        INSERT INTO receipts SELECT batch,{literal(key)},lease,worker,{literal(json.dumps(answer))}::jsonb
        FROM owner ON CONFLICT DO NOTHING RETURNING 1
      ) SELECT json_build_array((SELECT count(*) FROM owner),(SELECT count(*) FROM made))""")

def run(lease,worker):
    done=set(query("SELECT coalesce(json_agg(request_key),'[]') FROM receipts"))
    for p,item in corpus.items():
        for i,text in enumerate(item['questions']):
            key=f'{p}-{i}'
            if key in done:continue
            q=normalize(text)
            rows=fetch(p,'author',q)
            result={a:rank(a,p,'author',q,rows) for a in arms}
            assert record(key,result,lease,worker)==[1,1]
            if lease==1 and key=='04-0':
                os._exit(73)

if len(sys.argv)>2:
    if sys.argv[2]=='alpha':run(1,'alpha')
    if sys.argv[2]=='beta':run(2,'beta')
else:
    seed()
    query("INSERT INTO ownership VALUES('trial',1,'alpha');SELECT 1")
    argv=[sys.executable,'-B',sys.argv[0],database]
    crash=subprocess.run(argv+['alpha'],timeout=60)
    assert crash.returncode==73
    assert query("SELECT count(*) FROM receipts")==19
    query("UPDATE ownership SET lease=2,worker='beta';SELECT 1")
    stale=record('04-1',{},1,'alpha')
    wrong=record('04-1',{},2,'alpha')
    assert stale==wrong==[0,0]
    subprocess.run(argv+['beta'],timeout=60,check=True)
    dupe=record('01-0',{},2,'beta')
    assert dupe==[1,0]
    saved=query("SELECT json_object_agg(request_key,answer) FROM receipts")
    counts=query("SELECT json_object_agg(worker,n) FROM (SELECT worker,count(*) n FROM receipts GROUP BY worker) a")
    assert counts=={'alpha':19,'beta':41} and saved==json.loads(Path('ranking.json').read_text())
    save('handoff',dict(crash=crash.returncode,counts=counts,staleWrites=stale[1],wrongOwnerWrites=wrong[1],
                        duplicateWrites=dupe[1],equalDecisions=len(saved)*len(arms)))
    print('handoff',counts)
