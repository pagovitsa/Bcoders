"""Additional same-flow keyboard diagnostics using existing static builds."""
from pathlib import Path
import json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
cases={}
def serve(route):
 u=urlparse(route.request.url)
 path=(root/u.path.lstrip('/')).resolve()
 if path.is_dir():path/='index.html'
 if u.netloc!='trial.invalid' or root not in path.parents or not path.is_file():return route.abort()
 route.fulfill(path=path)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chromium',chromium_sandbox=True,args=['--mute-audio'])
 c=b.new_context(viewport={'width':1440,'height':900},offline=True,locale='el-GR',service_workers='block',reduced_motion='reduce')
 c.route('**/*',serve)
 for stage in ['first','last']:
  root=(Path('next-'+stage)/'out').resolve()
  for name in json.loads(Path(stage+'.json').read_text()):
   p=c.new_page()
   p.set_default_timeout(2500)
   p.goto(f'https://trial.invalid/{name}/',wait_until='networkidle')
   out={}
   def press(key):
    button=p.get_by_test_id(key)
    button.focus()
    p.keyboard.press('Enter')
   def getfocus():
    p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
    focus=p.locator(':focus')
    if not focus.count() or not focus.is_enabled() or not focus.is_visible():return None
    return focus.evaluate("el=>el.matches('button,a[href],input,select,[tabindex]') ? (el.dataset.testid||el.tagName) : null")
   if name.endswith('mint'):
    press('today')
    press('water0')
    expect(p.get_by_test_id('pending')).to_have_text('1')
    out['afterAction']=getfocus()
    press('undo')
    expect(p.get_by_test_id('pending')).to_have_text('2')
   else:
    press('hold')
    expect(p.get_by_test_id('seats0')).to_have_text('2')
    out['afterAction']=getfocus()
    press('undo')
    expect(p.get_by_test_id('seats0')).to_have_text('3')
   out['afterUndo']=getfocus()
   print(stage,name,out)
   cases[stage+'/'+name]=out
   p.close()
 b.close()
Path('focus.json').write_text(json.dumps(cases,indent=2)+'\n')
