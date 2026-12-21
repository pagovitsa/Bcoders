"""Exercise version, visibility, stale-cache and reviewed transfer in a fresh lab."""
from lab import seed, query, fetch, literal, arms, rank, save

seed()
evidence=[]
def check(name,p='x',who='author',expected=()):
    rows=fetch(p,who,'needle')
    actual=sorted((r[0],r[3],r[5]) for r in rows)
    assert actual==sorted(expected),(name,actual)
    for arm in arms:
        picked=rank(arm,p,who,'needle',rows)
        assert sorted(picked['ids'])==sorted(r[0] for r in actual)
    evidence.append(dict(test=name,scope=p,role=who,visible=actual))
def insert(code,body,gen=1,p='x',who='author',start=0,end=100,state='current'):
    query(f"""INSERT INTO notes VALUES('{p}','{code}',{gen},'{who}','t','s','{body}',
          to_tsvector('simple','needle {body}'),{start},{end},'{state}'); SELECT 1""")
def transfer(name,p='y',who='author',expected=None):
    value=query(f"SELECT portable({literal(p)},{literal(who)})")
    assert value==([] if expected is None else [expected]),name
    evidence.append(dict(test=name,scope=p,role=who,transfer=value))

insert('a','raw')
insert('a','foreign',p='y')
insert('note','private',who='review')
insert('draft','future',start=51)
insert('expired','expired',end=50)
check('project/expiry/future/private',expected=[('a','raw',1)])
check('same code other project',p='y',expected=[('a','foreign',1)])
check('reviewer',who='review',expected=[('note','private',1)])
check('designer',who='design')
check('unrecognized identity',who='visitor')
query("INSERT INTO patterns VALUES('generic','Compare versions before selecting a rule'); SELECT 1")
query("INSERT INTO transfer VALUES('x','y','a',1,'author','generic',false,false); SELECT 1")
transfer('unverified')
query('UPDATE transfer SET verified=true; SELECT 1')
transfer('approved summary only',expected='Compare versions before selecting a rule')
query("UPDATE transfer SET summary='raw'; SELECT 1")
transfer('approved raw copy refused')
query("UPDATE transfer SET summary='generic'; SELECT 1")
transfer('wrong destination',p='z')
transfer('wrong recipient',who='design')
query('UPDATE transfer SET revoked=true; SELECT 1')
transfer('revoked grant')
query('UPDATE transfer SET revoked=false; SELECT 1')
insert('a','current',2)
check('superseded after cache',expected=[('a','current',2)])
transfer('old grant after supersession')
insert('a','disputed',2)
check('same generation conflict')
insert('a','resolved',3)
check('conflict repaired',expected=[('a','resolved',3)])
insert('a','denied',4,state='revoked')
check('revoked newest')
insert('a','late',5,end=50)
check('expired newest')
insert('a','restricted',6,who='review')
check('audience change cannot revive old text')
check('reviewer after change',who='review',expected=[('a','restricted',6),('note','private',1)])
insert('shared','safe',who='all')
check('shared note',expected=[('shared','safe',1)])
check('unknown user cannot read shared',who='visitor')
for arm in arms:
    assert rank(arm,'x','author','',fetch('x','author',''))['ids']==[]
save('guards',evidence+[dict(test='empty query abstains',arms=list(arms))])
print('guard scenarios',len(evidence)+1)
