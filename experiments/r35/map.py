"""Only relative symbols, file references and undirected relationships leave the VM."""
import json
from pathlib import Path
import re
import sys

g=json.loads(Path(sys.argv[1]).read_text())
assert not g['directed']
ids={n['id']:i for i,n in enumerate(g['nodes'])}
nodes=[]
for n in g['nodes']:
    name=n['label'] if n['file_type']!='rationale' else 'Περιγραφή ελέγχου'
    path=n['source_file']
    assert not path or re.fullmatch(r'office/(?:[a-z]+/)?[a-zA-Z0-9._-]+',path)
    location=n.get('source_location','')
    assert not location or re.fullmatch(r'L[0-9]+',location)
    nodes.append([name,path.removeprefix('office/'),location])
edges=[[ids[e['source']],ids[e['target']],e['relation'],int(e['confidence']=='EXTRACTED')] for e in g['links']]
start=[ids['office_'+s] for s in ['evolution_remember','manager_finish','evolution_prepare','development_assess','quality_build']]
payload=json.dumps([nodes,edges,start],ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
template=Path(__file__).with_name('map.html').read_text()
assert template.count('/*GRAPH*/')==1
Path(sys.argv[2]).write_text(template.replace('/*GRAPH*/',payload))
