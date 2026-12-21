"""Total corpus grows. One small and one increasingly busy workspace per level."""
from lab import seed, query, fetch, arms, rank, save, corpus, normalize
from ranking import cache
from statistics import median
from time import perf_counter_ns
from math import ceil

seed()
runs=[]
for n in (1000,10000,100000):
    busy={1000:100,10000:300,100000:900}[n]
    # Keep documents short. Reuse 90 source rows and bound LSA vocabulary.
    query(f"""DELETE FROM notes WHERE project LIKE 's%';
      WITH data AS (SELECT row_number() over(order by project,code) k,* FROM notes)
      INSERT INTO notes(project,code,generation,audience,topic,symbol,body,terms)
      SELECT CASE WHEN j<=100 THEN 'steady' WHEN j<=100+{busy} THEN 'surge'
                  ELSE 's'||j/100 END, 'q'||j,1,audience,topic,symbol,body,terms
      FROM generate_series(1,{n}-90) j JOIN data ON k=1+(j-1)%90;
      ANALYZE notes; SELECT 1""")
    assert query('SELECT count(*) FROM notes')==n
    for p,count in [('steady',100),('surge',busy)]:
        queries=[normalize(q) for q in corpus['01']['questions']]
        times={a:[] for a in arms}
        builds={a:[] for a in arms}
        for i in range(35):
            q=queries[i%len(queries)]
            for a in arms[i%5:]+arms[:i%5]:
                if i<5:cache.clear()
                start=perf_counter_ns()
                rows=fetch(p,'author',q)
                result=rank(a,p,'author',q,rows)
                dt=(perf_counter_ns()-start)/1e6
                assert len(rows)==count
                (builds if i<5 else times)[a].append(round(dt,4))
        for a,v in times.items():
            runs.append(dict(globalRows=n,scope=count,group=p,arm=a,
                  rebuild=builds[a],samples=v,median=round(median(v),4),
                  p95=sorted(v)[ceil(.95*len(v))-1]))
        print(n,p,count,[(a,round(median(v),2)) for a,v in times.items()])
save('scale',runs)
