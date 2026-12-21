"""Build a self-contained offline viewer from evidence already scored by the separate judge."""
from pathlib import Path
import base64,json

def read(n):return json.loads(Path(n+'.json').read_text())
data=read('results')
data['apps']=read('apps')
data['oracle']=read('oracle')
rows={row['id']:row for cells in data['matrix'].values() for row in cells.values()}
for r in read('responses'):
    row=rows[r['id']]
    row['output']=r['output']
    row['notes']=read('packets/'+r['id'])['notes']
    image=Path('shots',r['id']+'.png')
    row['shot']=base64.b64encode(image.read_bytes()).decode() if image.is_file() else ''
script='const data='+json.dumps(data,ensure_ascii=False).replace('<','\\u003c')+'\n'+Path('report.js').read_text()
Path('R37.html').write_text(Path('report.html').read_text().replace('/*SCRIPT*/',script))
