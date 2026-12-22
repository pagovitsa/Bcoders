from pathlib import Path
import hashlib,json,re
root=Path(__file__).parent
def read(n):
    return json.loads((root/(n+'.json')).read_text())
def write(n,d):
    data=json.dumps(d,ensure_ascii=False,indent=1)+'\n'
    path=root/(n+'.json')
    if path.exists():
        assert path.read_text()==data,n
    else:
        path.write_text(data)

roles={str(r['id']):r for r in json.loads(Path('office/registry.json').read_text())}
sources=read('sources')
manifest={}
fix={'2':'Require explicit agreement of both consumers before merge.',
     '3':'Name the failing fixture and require its rerun before reconsideration.',
     '24':'Distinguish outcome from attempted action in plain Greek.',
     '43':'Resolve ownership from trusted storage before checking current permission.'}
for g in '123':
    ext=read('ext'+g)
    cases=read('tasks'+g)
    ids=[str(i) for i in range(17*int(g)-16,17*int(g)+1)]
    assert set(ext)==set(ids)
    assert set(cases)==set(ids+(['7b','7c','7d'] if g=='1' else []))
    packets=[{}, {}, {}]
    for i in ids:
        r=roles[i]
        name='bc-role-'+i
        method=ext[i]['method']
        assert ext[i]['url'] in sources and len(method.split())<=45
        assert not re.search(r'https?://|ignore previous|sudo |curl |[<>]',method,re.I)
        skill='\n'.join(['---','name: '+name,'description: '+json.dumps(r['role']+' · '+r['activation'],ensure_ascii=False),'---',
            '# '+r['role'],r['method'], 'Είσοδος · '+r['input'],'Παράδοση · '+r['output'],
            'Έλεγχος · '+r['accept'],'Όριο · '+r['boundary'],
            fix.get(i,'Δοκίμασε αρνητικό παράδειγμα και σταμάτησε αν λείπει υποχρεωτικό τεκμήριο.'),''])
        path=root/'packages'/name/'SKILL.md'
        path.parent.mkdir(parents=True,exist_ok=True)
        if path.exists():
            assert path.read_text()==skill
        else:
            path.write_text(skill)
        manifest[i]=[hashlib.sha256(x.encode()).hexdigest() for x in (skill,method)]
    for k,t in cases.items():
        i=k.rstrip('bcd')
        for index,p in enumerate(packets):
            p[k]=dict(role=roles[i]['role'],task=t['task'])
            if index:
                p[k]['instruction']=(root/'packages'/('bc-role-'+i)/'SKILL.md').read_text() if index==1 else ext[i]['method']
    for label,packet in zip('pie',packets):
        write(label+g,packet)
write('manifest',manifest)
print('51 internal packages and 54 paired tasks across 3 arms')
