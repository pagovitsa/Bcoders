"""PostgreSQL lab. Only generated database names are allowed."""
import base64, json, re, subprocess, sys
from pathlib import Path
from ranking import arms, normalize, rank
from prepare import save

database=sys.argv[1]
assert re.fullmatch('lab_r37[0-9]{10}',database)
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
def seed():
    records=[dict(project=p,code=r['id'],topic=r['topic'],symbol=r['symbol'],body=r['text'],
                  words=normalize(r['text'])) for p,c in corpus.items() for r in c['notes']]
    query(Path('schema.sql').read_text()+'\nSELECT 1')
    data=literal(json.dumps(records))
    query(f"""INSERT INTO notes(project,code,generation,audience,topic,symbol,body,terms)
           SELECT project,code,1,'author',topic,symbol,body,to_tsvector('simple',words)
           FROM jsonb_to_recordset({data}::jsonb) t(project text,code text,topic text,symbol text,body text,words text);
           SELECT 1""")

def fetch(p,who,q):
    return query(f"SELECT retrieve({literal(p)},{literal(who)},{literal(q)})")

def collect(reverse=False):
    results={}
    for p in sorted(corpus,reverse=reverse):
        qs=corpus[p]['questions']
        for i in sorted(range(len(qs)),reverse=reverse):
            q=normalize(qs[i])
            rows=fetch(p,'author',q)
            assert len(rows)==9
            results[f'{p}-{i}']={a:rank(a,p,'author',q,rows) for a in sorted(arms,reverse=reverse)}
    return results

if __name__=='__main__':
    if sys.argv[2]=='seed':
        seed()
        save('ranking',collect())
    else:
        assert collect(True)==json.loads(Path('ranking.json').read_text())
        print('reverse OK')
