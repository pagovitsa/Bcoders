"""Rebuild the offline guide from the repository after replaying both samples."""
import re,json,base64
from pathlib import Path
from markdown_it import MarkdownIt

root=Path(__file__).resolve().parents[1]
out=root/'outputs'
out.mkdir(exist_ok=True)
md=MarkdownIt().enable('table')
menu=['Διοίκηση','Ομάδες','Αίτημα προτάσεων','Κανόνας απόφασης','Ποιότητα και design','Αποτελέσματα','Συνεχής έρευνα','Εικονικά PC','Αρχιτεκτονική','Ρόλοι και skills','Πηγές και πρακτικές','Υλοποίηση']
def prepare():
    chunks=[]
    for f in sorted((root/'docs').glob('*.md')):
        s=f.read_text(encoding="utf-8").strip()
        if f.name.startswith('01-'):
            s=s[s.index('> **Πρώτη απόφαση'):]
        chunks.append(s)
    full='\n\n'.join(chunks)
    article=md.render(full)
    article=re.sub(r'<h2>(\d\d) · ',r'<h2 id="c\1">\1 · ',article)
    assert article.count('id="c')==12
    before,roles=article.split('<h2 id="c10">')
    roles,rest=roles.split('<h2 id="c11">')
    roles=roles.replace('<table>', '<table class="role">')
    index=roles.index('<h3>')
    roles=roles[:index]+'<label for="search" class="find">Αναζήτηση ανά ρόλο, μέθοδο ή skill</label><input id="search" type="search" placeholder="π.χ. Playwright, πηγές, Manager"><output id="count" aria-live="polite"></output>'+roles[index:]
    article=before+'<h2 id="c10">'+roles+'<h2 id="c11">'+rest
    article=article.replace('<a href=', '<a rel="noreferrer" href=')
    return article

samples=[]
for sample in ['primary','stress']:
    path = root / 'experiments/greek-text' /sample
    data=json.loads((path/'observed.json').read_text(encoding="utf-8"))
    if data != json.loads((path/'results.json').read_text(encoding="utf-8")):
        raise ValueError(f"{sample}: review the replay before using new screenshots")
    for i,c in enumerate(data['cases'],1):
        png=(path / 'screens' / f'{i:02}.png').read_bytes()
        c['src']='data:image/png;base64,'+base64.b64encode(png).decode()
    samples.append(data)
nav=''.join(f'<a href="#c{i:02}"><span>{i:02}</span>{name}</a>' for i,name in enumerate(menu,1))
doc=Path(__file__).with_name('guide.html').read_text(encoding="utf-8").replace('__MENU__',nav).replace('__ARTICLE__',prepare()).replace('__DATA__',json.dumps(samples,ensure_ascii=False).replace('</','<\\/'))
(out/'Bcoders.html').write_text(doc,encoding='utf-8')
print(out/'Bcoders.html')
