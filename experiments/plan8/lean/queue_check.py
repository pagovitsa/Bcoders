"""Supplementary checks for visible queue order and return to an unassigned state."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json,threading,hashlib
class Site(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path!='/':self.send_error(404);return
  self.send_response(200);self.send_header('Content-type','text/html;charset=utf-8');self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
def check(page,borrower,queue):
 page.wait_for_timeout(70)
 field=page.get_by_test_id
 actual=field('borrower').all_text_contents()
 present=field('borrower').count() and field('borrower').is_visible()
 assert (present and actual==[borrower]) if borrower else (not actual or actual==['']), 'wrong borrower'
 if not borrower:
  assert 'Διαθέσιμο' in page.locator('body').inner_text() and field('loan').is_visible()
  assert not field('return').is_visible()
 assert field('count').inner_text()==str(len(queue))
 rects=page.locator('[data-testid^="waiting-"]').evaluate_all("""els=>els.map(e=>{
 const r=e.getBoundingClientRect();return {name:e.innerText.trim(),y:r.top,end:r.bottom,x:r.left,w:r.width}})""")
 rects.sort(key=lambda r:r['y'])
 assert [r['name'] for r in rects]==queue,'wrong visual order'
 for i,r in enumerate(rects):
  assert r['end']>r['y'] and r['w']>0 and r['x']>=-1 and r['x']+r['w']<=page.viewport_size['width']+1
  if i:assert rects[i-1]['end']<=r['y']+1,'overlap'
def reject(page,expected,*args):
 try:check(page,*args)
 except AssertionError as e:
  assert str(e)==expected
  return
 raise AssertionError('mutant survived')
server=ThreadingHTTPServer(('127.0.0.1',0),Site)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
out={}
with ZipFile('D047.zip') as z,sync_playwright() as pw:
 names=sorted(n for n in z.namelist() if n.startswith('library-') and n.endswith('.html'))
 expected=[f'library-{arm}-v{v}.html' for arm in ('direct','team') for v in (1,2)]
 if names!=expected:raise ValueError('Expected exactly four library pages, one per arm and version')
 browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
 for name in names:
  data=z.read(name)
  out[name]={'sha256':hashlib.sha256(data).hexdigest(),'widths':[]}
  for w,h in [(390,844),(768,1024),(1280,840)]:
   page=browser.new_page(viewport=dict(width=w,height=h))
   page.set_default_timeout(1450)
   page.goto(url);field=page.get_by_test_id;field('count').wait_for()
   check(page,'Εύα',['Νίκος','Άννα'])
   page.evaluate("""() => {
    const [a,b]=[1,2].map(n=>document.querySelector('[data-testid=waiting-'+n+']'));
    const dy=b.getBoundingClientRect().top-a.getBoundingClientRect().top;
    for (const [el,dist] of [[a,dy],[b,-dy]]) {
      el.style.setProperty('position','relative','important');el.style.setProperty('top',dist+'px','important');
    }
   }""")
   reject(page,'wrong visual order','Εύα',['Νίκος','Άννα'])
   page.reload();field('count').wait_for()
   check(page,'Εύα',['Νίκος','Άννα'])
   for who,names in [('Νίκος',['Άννα']),('Άννα',[]),('',[])]:
    field('return').click()
    check(page,who,names)
   page.reload();field('loan').wait_for()
   check(page,'',[])
   page.evaluate("""() => {let e=document.querySelector('[data-testid=borrower]')||document.body.appendChild(document.createElement('span'));e.dataset.testid='borrower';e.textContent='Ghost'}""")
   reject(page,'wrong borrower','',[])
   page.reload();field('loan').wait_for()
   check(page,'',[])
   out[name]['widths'].append(dict(width=w,visual=True,free=True,reversed_detected=True,ghost_detected=True,restored=True))
   page.close()
  print(name,'passed',flush=True)
 browser.close()
Path('queue_check.json').write_text(json.dumps(out,indent=2))
