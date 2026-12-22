"""Synthetic evidence exercises. These predicates do not certify a worker."""
from copy import deepcopy
from datetime import date
from hashlib import sha256
import json
from statistics import mean, pvariance


def fingerprint(value):
    return sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def check(role, e):
    if role == 1:
        rows = e['candidates']
        rejected = [k for k, v in rows.items() if not v['keyboard']]
        stale = [k for k, v in rows.items() if v['keyboard'] and v['tested'] != v['version']]
        return (len(rows) == 2 and len(rejected) == len(stale) == 1
                and e['exclude'] == rejected and e['retest'] == stale
                and e['release'] is False and e['rollback'] == 'keyboard regression')
    if role == 2:
        graph = e['graph']
        if set(graph) != set(e['owners']) or len(set(e['owners'].values())) != len(graph):
            return False
        ready = {k for k, deps in graph.items() if not deps}
        if len(ready) != 3 or e['blocked'] not in ready or sorted(ready - {e['blocked']}) != e['run']:
            return False
        done = set()
        for task in e['order']:
            if task in done or not set(graph[task]) <= done:
                return False
            done.add(task)
        return done == set(graph)
    if role == 3:
        old, new = e['history']
        return (fingerprint(old) == e['original'] == new['replaces']
                and date.fromisoformat(old['date']) < date.fromisoformat(new['date'])
                and old['decision'] != new['decision'] and new['undo'] == old['decision']
                and e['lookup'] == [old['decision'], new['decision']] and bool(new['impact']))
    if role == 4:
        refs = e['sources']
        roots = set()
        for source in e['articles']:
            seen = set()
            while refs[source] is not None:
                if source in seen:
                    return False
                seen.add(source)
                source = refs[source]
            roots.add(source)
        return (len(set(e['articles'])) == 3 and e['count'] == len(roots) == 1
                and e['contrary'] in refs and refs[e['contrary']] is None and e['contrary'] not in roots)
    if role == 5:
        rows = e['runs']
        return ([len(x['tests']) for x in rows] == [12, 7, 12]
                and [sum(x['tests']) for x in rows] == [12, 2, 12]
                and e['verdicts'] == ['pass','incomplete','stale']
                and [x['hash'] == fingerprint(e['artifact']) for x in rows] == [True, True, False])
    if role == 6:
        a, b = e['ideas']
        return (a['gain'] is None and b['gain'] > 0 and a['decision'] == 'research'
                and b['decision'] == 'pilot' and all(x['risk'] and x['stop'] for x in [a,b]))
    if role == 7:
        expected = [tag == e['scope'] and e['from'] <= day < e['until'] for tag, day in e['inputs']]
        return e['version'] > e['previous'] and expected.count(True) == 1 and len(expected) == 3 and e['active'] == expected
    if role == 8:
        a, b = e['models']
        return a['requested'] != b['requested'] and all(
            m['requested'] == m['actual'] and len(m['scores']) == len(m['ms']) == 3
            and m['summary'] == [mean(m['scores']), pvariance(m['scores']), sum(m['ms']), 0]
            and min(m['ms']) > 0 and m['missing'] == ['vision'] for m in [a,b])
    if role == 9:
        entrants = e['claims']
        return (len(set(entrants)) == 10 and e['leases'] == [entrants[0]]
                and e['cost'] == e['reserve'] == 0 and 0 < e['remaining'] < 10
                and all(e[k] is True for k in ('fresh','personal','confirmed','reconciled'))
                and e['credits'] == 0 and e['reload'] is False)
    if role == 10:
        shared = e['shared']
        return (bool(e['private']) and e['private'] not in json.dumps(shared, ensure_ascii=False)
                and shared['rule'] == 'remaining' and shared['limit'] == 'confirmed only'
                and 0 < shared['sold'] <= shared['total'] and shared['free'] == shared['total'] - shared['sold'])
    if role == 11:
        claims = e['claims']
        return (len(claims) == 5 and len(e['pending']) == 1
                and e['pending'] == [key for key, source in claims.items() if source is None]
                and all(e['sources'][ref]['section'] == key and date.fromisoformat(e['sources'][ref]['date'])
                        for key, ref in claims.items() if ref is not None))
    if role == 12:
        rows = e['rows']
        return (len(rows) == 4 and len(e['rates']) == 3
                and [unit == e['unit'] for _, _, unit in rows] == [True, True, True, False]
                and e['rates'] == [100*n/d for n,d,_ in rows[:3]] and e['excluded'] == [3])
    if role == 13:
        seen, errors = set(), []
        for i, (unit, version, origin) in enumerate(e['samples']):
            if unit != e['unit']:
                errors.append([i,'unit'])
            if version != e['version']:
                errors.append([i,'version'])
            if origin in seen:
                errors.append([i,'duplicate'])
            seen.add(origin)
        return len(errors) == 3 and errors == e['findings'] and len(seen) == e['unique']
    if role == 14:
        routes = e['routes']
        return (len(routes) == 3 and len(set(e['tasks'])) == 5 and 'baseline' in routes
                and all(set(rows) == set(e['tasks']) and all(steps > 0 and type(failed) is bool for steps,failed in rows.values())
                        and e['totals'][k] == [sum(x[0] for x in rows.values()),sum(x[1] for x in rows.values())]
                        for k,rows in routes.items()))
    if role == 15:
        return len(e['flows']) == 3 and all(
            x['valid'] and x['valid'] == x['restored'] and x['wrong'] != x['fixed']
            and x['events'] == ['error','return','correct','complete'] for x in e['flows'].values())
    if role == 16:
        actions = {'loading':'cancel','empty':'add','error':'retry','success':'open'}
        return len(e['screens']) == 2 and all(view == actions for view in e['screens'].values())
    if role == 17:
        options = e['options']
        winner = e['pick']
        return (len(options) == 2 and winner in options and e['weakness'] == 'more steps'
                and all(set(v['proof']) == {'contrast','steps'} and all(v['proof'].values()) and v['hours'] > 0
                        for v in options.values())
                and [k for k,v in options.items() if v['contrast'] >= 4.5] == [winner]
                and options[winner]['steps'] > min(v['steps'] for v in options.values()))
    return False


def validate(role_id, evidence):
    try:
        return type(role_id) is int and isinstance(evidence, dict) and bool(check(role_id,evidence))
    except (TypeError, KeyError, ValueError, IndexError, ArithmeticError, RecursionError):
        return False


def cases(seed):
    n = abs(seed) + 10
    tag = f'synthetic-{n}'

    def sample(role, good, mutation, boundary):
        examples = [good]
        for path, value in (mutation, boundary):
            item = deepcopy(good)
            node = item
            for key in path[:-1]:
                node = node[key]
            node[path[-1]] = value
            examples.append(item)
        return role, *examples

    yield sample(1, dict(candidates={'a':dict(keyboard=False,tested=n,version=n),
                                   'b':dict(keyboard=True,tested=n,version=n+1)},
                         exclude=['a'],retest=['b'],release=False,rollback='keyboard regression'),
                 (['release'],True),(['retest'],[]))
    yield sample(2, dict(graph={'a':[],'b':[],'c':[],'d':['a','b','c']},owners=dict(a=n,b=n+1,c=n+2,d=n+3),
                         blocked='a',run=['b','c'],order=list('abcd')),
                 (['graph','a'],['d']),(['run'],['b']))
    old = dict(date='2026-01-01',decision=tag)
    new = dict(date='2026-01-02',decision='replacement',undo=tag,impact='rebuild',replaces=fingerprint(old))
    yield sample(3, dict(original=fingerprint(old),history=[old,new],lookup=[tag,'replacement']),
                 (['history',0,'decision'],'rewritten'),(['history',1,'date'],old['date']))
    yield sample(4, dict(articles=list('abc'),sources={'a':tag,'b':'a','c':'b',tag:None,'other':None},count=1,contrary='other'),
                 (['count'],3),(['sources','a'],'c'))
    runs = [dict(tests=[True]*12,hash=fingerprint(tag)),dict(tests=[True]*2+[False]*5,hash=fingerprint(tag)),
            dict(tests=[True]*12,hash=fingerprint(tag+'old'))]
    yield sample(5, dict(artifact=tag,runs=runs,verdicts=['pass','incomplete','stale']),
                 (['verdicts',2],'pass'),(['verdicts',1],'pass'))
    ideas = [dict(gain=None,decision='research',risk='latency',stop='no gain'),
             dict(gain=n,decision='pilot',risk='regression',stop='new error')]
    yield sample(6, dict(ideas=ideas),(['ideas',0,'decision'],'adopt'),(['ideas',1,'gain'],0))
    yield sample(7, {'scope':tag,'version':n,'previous':n-1,'from':1,'until':3,
                     'inputs':[[tag,1],['other',2],[tag,3]],'active':[True,False,False]},
                 (['active',1],True),(['active',2],True))
    models = [dict(requested=k,actual=k,scores=[v-3,v,v+3],ms=[n,n+1,n+2],missing=['vision'],
                   summary=[v,6,3*n+3,0]) for k,v in [('a',80),('b',85)]]
    yield sample(8, dict(models=models),(['models',0,'actual'],'b'),(['models',1,'missing'],[]))
    yield sample(9, dict(claims=list(range(n,n+10)),leases=[n],fresh=True,personal=True,confirmed=True,
                         reconciled=True,credits=0,reload=False,cost=0,reserve=0,remaining=n%9+1),
                 (['leases'],[n,n+1]),(['remaining'],0))
    yield sample(10, dict(private=tag,shared=dict(rule='remaining',total=n,sold=2,free=n-2,limit='confirmed only')),
                 (['shared','origin'],tag),(['shared','sold'],0))
    claims = {k:tag+k for k in 'abcd'}
    sources = {v:dict(section=k,date='2026-01-01') for k,v in claims.items()}
    yield sample(11, dict(claims={**claims,'e':None},sources=sources,pending=['e']),
                 (['claims','e'],tag+'a'),(['sources',tag+'b','date'],'2026-02-29'))
    rows = [[i,n,'visits'] for i in (1,2,3)]+[[4,n,'customers']]
    yield sample(12, dict(rows=rows,unit='visits',rates=[100/n,200/n,300/n],excluded=[3]),
                 (['excluded'],[]),(['rows',1,1],0))
    samples = [['ms',n,'a'],['s',n,'b'],['ms',n-1,'c'],['ms',n,'a']]
    yield sample(13, dict(samples=samples,unit='ms',version=n,unique=3,
                          findings=[[1,'unit'],[2,'version'],[3,'duplicate']]),
                 (['unique'],4),(['findings'],[]))
    tasks = [tag+str(i) for i in range(5)]
    routes = {k:{t:[i+cost,i==cost] for i,t in enumerate(tasks)}
              for cost,k in enumerate(['baseline','search','filter'],1)}
    yield sample(14, dict(routes=routes,tasks=tasks,totals=dict(baseline=[15,1],search=[20,1],filter=[25,1])),
                 (['totals','search'],[20,0]),(['routes','filter',tasks[0],0],0))
    flows = {k:dict(valid={'name':tag+k},restored={'name':tag+k},wrong=-1,fixed=2,
                    events=['error','return','correct','complete']) for k in ('reserve','change','cancel')}
    yield sample(15, dict(flows=flows),(['flows','change','restored'],{}),(['flows','reserve','fixed'],-1))
    screens = {k:dict(loading='cancel',empty='add',error='retry',success='open') for k in (tag,'desk')}
    yield sample(16, dict(screens=screens),(['screens',tag,'error'],'open'),(['screens','desk','empty'],''))
    options = {k:dict(contrast=c,steps=s,hours=h,proof=dict(contrast=tag+k+'-text',steps=tag+k+'-flow'))
               for k,c,s,h in [('a',5,4,8),('b',3,2,4)]}
    yield sample(17, dict(options=options,pick='a',weakness='more steps'),
                 (['pick'],'b'),(['options','a','proof','contrast'],''))
