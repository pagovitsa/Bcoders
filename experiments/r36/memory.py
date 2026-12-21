"""Same authorized candidates for all readers. No access to answers or submissions."""
from pathlib import Path
import base64
import hashlib
import json
import re
import subprocess
import sys
import time
import numpy as np

database,mode=sys.argv[1:]
assert re.fullmatch('lab_r36[0-9]{10}',database) and mode in ('seed','restart','reverse')
pg='/opt/bcoders/pg/usr/lib'
shell=['sudo','-n','-u','bc-core','env','-i','LD_LIBRARY_PATH='+pg+'/x86_64-linux-gnu',
       pg+'/postgresql/16/bin/psql','-XAtqw','-v','ON_ERROR_STOP=1','-h','/run/bc-db','-p','55427','-d',database]
db=subprocess.Popen(shell,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
def query(statement):
    db.stdin.write(statement+';\n')
    db.stdin.flush()
    reply=db.stdout.readline()
    assert reply,'broken PostgreSQL transport'
    return json.loads(reply)

def literal(s):
    return "convert_from(decode('"+base64.b64encode(s.encode()).decode()+"','base64'),'UTF8')"

corpus=json.loads(Path('source.json').read_text())
calls=json.loads(Path('calls.json').read_text())
links={tuple(p) for p in calls['pairs']}
assert all(len(p)==2 and p[0]<=p[1] for p in links)
def seed():
    # Identical-text canaries would rank highly without database-level scoping.
    records=[]
    for project,pack in corpus.items():
        for r in pack['cards']:
            records.append(dict(r,project=project,edition=35,start_at=0,end_at=100,revoked=False,withdrawn=False))
        template=records[-1]
        for i,change in enumerate([dict(project='foreign'),dict(edition=34),dict(start_at=51),
                                   dict(end_at=50),dict(revoked=True),dict(withdrawn=True)]):
            decoy=dict(template,id='canary'+str(i),text=pack['questions'][0]['text']+' forbidden')
            records.append(decoy|change)
    if mode=='reverse': records.reverse()
    values=literal(json.dumps(records))
    return query(f"""BEGIN;
      CREATE TABLE IF NOT EXISTS notes(
        project text, id text, edition int, start_at int, end_at int, revoked boolean, withdrawn boolean,
        topic text NOT NULL, symbol text NOT NULL, body text NOT NULL,
        PRIMARY KEY(project,edition,id,body), CHECK(start_at<end_at));
      DELETE FROM notes;
      INSERT INTO notes SELECT project,id,edition,start_at,end_at,revoked,withdrawn,topic,symbol,text
        FROM jsonb_to_recordset({values}::jsonb) t(project text,id text,edition int,start_at int,
          end_at int,revoked boolean,withdrawn boolean,topic text,symbol text,text text);
      CREATE OR REPLACE VIEW eligible AS SELECT project,id,topic,symbol,body FROM notes
        WHERE edition=35 AND start_at<=50 AND end_at>50 AND NOT revoked AND NOT withdrawn;
      CREATE OR REPLACE FUNCTION lexical(p text,q text) RETURNS json LANGUAGE sql STABLE AS $$
       WITH terms AS (
         SELECT to_tsquery('english',string_agg(quote_literal(t),' | ')) AS request
         FROM unnest(tsvector_to_array(to_tsvector('english',q))) t
       )
       SELECT coalesce(json_agg(json_build_array(id,topic,symbol,body,
           coalesce(ts_rank_cd(to_tsvector('english',body),request),0)) ORDER BY id),'[]')
       FROM eligible CROSS JOIN terms WHERE project=p
      $$;
      COMMIT;
      SELECT count(*) FROM notes""")

if mode!='restart': assert seed()==54
assert query("SELECT lexical('unknown','preview')")==[]
def fetch(project,text):
    return query('SELECT lexical('+literal(project)+','+literal(text)+')')

def tokens(text):
    return re.findall('[a-z0-9]+',text.lower())

class Semantic:
    def __init__(self,docs):
        self.vocab=sorted(set(tokens(' '.join(docs))))
        m=np.stack([self.vector(d) for d in docs])
        self.weights=np.log((len(docs)+1)/(1+(m>0).sum(axis=0)))+1
        z=m*self.weights
        z/=np.maximum(1e-10,np.linalg.norm(z,axis=1,keepdims=True))
        self.axes=np.linalg.svd(z,full_matrices=False)[2][:6].T
        self.docs=z@self.axes
        self.docs/=np.maximum(1e-10,np.linalg.norm(self.docs,axis=1,keepdims=True))
    def vector(self,text):
        words=tokens(text)
        return np.array([words.count(w) for w in self.vocab],dtype=float)
    def search(self,text):
        z=(self.vector(text)*self.weights)@self.axes
        return np.maximum(0,(self.docs@z)/max(1e-10,np.linalg.norm(z))).round(10)

# Scoped snapshots. If an ID or body changes, a stale projection must not be used.
cache={}
def rank(arm,project,q):
    if arm=='A': return []
    rows=fetch(project,q['text'])
    if not rows:return []
    top=max(r[-1] for r in rows) or 1
    if arm=='E':
        scope=tuple((r[0],r[3]) for r in rows)
        if project not in cache or cache[project][0]!=scope:
            cache[project]=(scope,Semantic([r[3] for r in rows]))
        similarity=cache[project][1].search(q['text'])
    ranking=[]
    for i,(ident,topic,symbol,body,weight) in enumerate(rows):
        score=weight/top
        if arm in ('C','E','minusS'):
            score+=int(topic==q['topic'])
        if arm in ('D','E','minusS'):
            edge=tuple(sorted([symbol,q['symbol']]))
            score+=1 if edge[0]==edge[1] else 0.6 if edge in links else 0
        if arm=='E': score+=float(similarity[i])
        if score>0: ranking.append((-score,hashlib.sha256(body.encode()).hexdigest(),ident))
    return [r[2] for r in sorted(ranking)[:3]]

arms=['A','B','C','D','E','minusS']
results={}
timings={arm:[] for arm in arms}
cold={}
for project,pack in corpus.items():
    expected={c['id']:c['text'] for c in pack['cards']}
    rows=fetch(project,'')
    assert {r[0]:r[3] for r in rows}==expected and len(rows)==12
    # Insertion order and literal-looking text cannot alter the authorized population.
    assert not fetch(project+"' OR true --",'test')
    for i,q in enumerate(pack['questions']):
        for label,request in [('full',q)]+([('bare',dict(q,topic='',symbol=''))] if i<6 else []):
            key=project+str(i)+'-'+label
            result=results[key]={}
            for run in range(7 if mode=='seed' else 1):
                order=(run+i)%len(arms)
                for arm in arms[order:]+arms[:order]:
                    t=time.perf_counter_ns()
                    found=rank(arm,project,request)
                    elapsed=time.perf_counter_ns()-t
                    assert len(found)<=3 and len(set(found))==len(found) and set(found)<=expected.keys()
                    assert len('\n'.join(expected[k] for k in found).encode())<=720
                    if run:
                        assert result[arm]==found
                        if label=='full': timings[arm].append(elapsed)
                    else:
                        result[arm]=found
                        if i==0 and label=='full':cold.setdefault(arm,[]).append(elapsed)
    # Revoke the whole project, then roll back. The in-memory LSA index cannot bypass SQL.
    assert query("BEGIN; UPDATE notes SET revoked=true WHERE project="+literal(project)+";SELECT 1")
    assert all(not rank(a,project,pack['questions'][0]) for a in arms)
    assert query('ROLLBACK; SELECT 1')
    assert len(fetch(project,''))==12
db.stdin.close()
assert db.wait()==0
if mode=='seed':
    Path('timing.json').write_text(json.dumps({a:dict(warm=len(t),p50_us=round(float(np.median(t))/1000,2),
      p95_us=round(float(np.percentile(t,95))/1000,2),first_us=[round(ns/1000,2) for ns in cold[a]]) for a,t in timings.items()},indent=2)+'\n')
Path('ranking-'+mode+'.json').write_text(json.dumps(results,sort_keys=True,indent=2)+'\n')
print(mode,len(results), 'scoped requests x 6, canaries and revocation passed')
