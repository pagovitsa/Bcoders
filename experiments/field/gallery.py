"""Build the portable viewer. Pass directory with the twelve app subfolders."""
from pathlib import Path
import json
import sys

root = Path(__file__).parent
def read(name):
    return json.loads((root/(name+'.json')).read_text())

study=read('r14/results')
sites={}
packets={}
for row in study['apps']:
    key=row['id']
    sites[key]=(Path(sys.argv[1])/key/'index.html').read_text()
    packets[key]=read('r14/packets/'+key)
data=dict(study=study, sites=sites, packets=packets,
          panels=[read(f'r14/votes/{i}') for i in range(3)],
          race=read('r16/results'), pilot=read('r19/results'))
compiled=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
template=(root/'gallery.html').read_text()
assert template.count('__DATA__')==1
Path('Bcoders-R14-R19.html').write_text(template.replace('__DATA__',compiled))
