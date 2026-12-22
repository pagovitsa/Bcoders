import json,re,urllib.request
from html.parser import HTMLParser

class Rows(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows={}
        self.cell=False
    def handle_starttag(self,tag,attrs):
        if tag=='tr' and 'data-case' in dict(attrs):
            self.cells=[]
            self.rows[dict(attrs)['data-case']]=self.cells
        if tag=='td':
            self.cell=True
            self.cells.append('')
    def handle_data(self,data):
        if self.cell:
            self.cells[-1]+=data
    def handle_endtag(self,tag):
        if tag=='td':
            self.cell=False

rules=json.load(open('results.json'))
for bits in [f'{i:05b}' for i in range(32)]+['bad','0000']:
    page=Rows()
    page.feed(urllib.request.urlopen('http://127.0.0.1:31940/?facts='+bits,timeout=10).read().decode())
    assert page.rows.keys()==rules.keys()
    for k,row in rules.items():
        expected=[]
        for arm in 'pie':
            ok=any(re.fullmatch(p.replace('-','[01]'),bits) for p in row[arm]['patterns'])
            expected.append(('Περνά' if ok else 'Αναμονή')+' · '+str(row[arm]['correct'])+'/32')
        assert page.rows[k]==expected,(bits,k,page.rows[k])
print('Next.js 34 HTTP responses x 54 rows x 3 conditions verified')
