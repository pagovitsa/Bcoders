"""Package the final evidence with the 30 portable HTML builds."""
import json
from pathlib import Path
import sys
import hashlib

root=Path(__file__).parent

def read(name):
    return json.loads((root/(name+'.json')).read_text())

study=read('r20/results')
sites={}
packets={}
advice={}
for row in study['rows']:
    k=row['id']
    page=Path(sys.argv[1])/k/'index.html'
    assert page.stat().st_size==row['resources']['htmlBytes']
    assert hashlib.sha256(page.read_bytes()).hexdigest()==read('r20/digests')[k]
    sites[k]=page.read_text()
    packets[k]=read('r20/packets/'+k)
    advice[k]=(root/'r20/advice'/(k+'.md')).read_text()
facts=read('notes')
data=dict(study=study,sites=sites,packets=packets,advice=advice,
          verdict=facts['verdict'],reports=facts['reports'])
compiled=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
template=(root/'gallery.html').read_text()
assert template.count('__DATA__')==1
Path('Bcoders-R20-R26.html').write_text(template.replace('__DATA__',compiled))
