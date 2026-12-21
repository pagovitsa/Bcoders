"""Use a fresh destination for each production build. No project deps fetched."""
from pathlib import Path
import hashlib, json, os, re, subprocess, sys
from base64 import b64encode
from playwright.sync_api import sync_playwright,expect

stage=sys.argv[1]
assert stage in ('first','last')
limit=14000 if stage=='first' else 17500
base=Path('/opt/bcoders/base/node_modules')
root=Path('next-'+stage).resolve()
root.mkdir()
(root/'node_modules').symlink_to(base)
(root/'package.json').write_text(json.dumps({'name':'internal','private':True,'dependencies':{k:json.loads((base/k/'package.json').read_text())['version'] for k in ('next','react','react-dom','typescript')}}))
(root/'next.config.mjs').write_text("export default {output:'export', trailingSlash:true, devIndicators:false, experimental:{cpus:2}}")
(root/'tsconfig.json').write_text(json.dumps({'compilerOptions':dict(strict=True,noEmit=True,jsx='react-jsx',target='ES2020',module='esnext',moduleResolution='bundler',skipLibCheck=True,esModuleInterop=True,isolatedModules=True,resolveJsonModule=True,lib=['dom','dom.iterable','esnext'])}))
app=root/'app'
app.mkdir()
(app/'layout.tsx').write_text("""export const metadata={title:'Εργαστήριο'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="el"><body style={{margin:0}}>{children}</body></html>}""")
shots=Path('views')/stage
shots.mkdir(parents=True,exist_ok=True)
results={}
for arm in ['EAST','LAKE','REED']:
 for product in ['harbor','mint']:
    src=Path('design')/arm/stage/(product+'.tsx')
    code=src.read_bytes()
    name=arm.lower()+'-'+product
    assert not re.search(rb'\b(fetch|XMLHttpRequest|eval|WebSocket|dangerouslySetInnerHTML|import\s*\()|https?://(?!www.w3.org/2000/svg)',code)
    route=app/name
    route.mkdir()
    (route/'page.tsx').write_bytes(code)
    results[name]={'sha256':hashlib.sha256(code).hexdigest(),'size':len(code),'budget':len(code)<=limit,'views':[]}
def build():
 p=subprocess.run([base/'.bin/next','build','--webpack'],cwd=root,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=195)
 print(p.stdout[-1350:],flush=True)
 return p.returncode
if build():raise SystemExit(1)
def handle(route):
 from urllib.parse import urlparse
 u=urlparse(route.request.url)
 if u.netloc!='trial.invalid':
    blocked.add(u.netloc)
    return route.abort()
 f=(root/'out'/u.path.lstrip('/')).resolve()
 if f.is_dir():f=f/'index.html'
 if (root/'out') not in f.parents or not f.is_file():return route.fulfill(status=404,body='')
 route.fulfill(path=f)

def test(page,product,small,log,shot):
 find=page.get_by_test_id
 def act(key,keyboard=False):
    el=find(key)
    if keyboard:
        el.focus()
        page.keyboard.press('Enter')
    elif small:el.tap()
    else:el.click()
 def digits(key,val):expect(find(key)).to_have_text(str(val),use_inner_text=True)
 def off(key):expect(find(key)).to_be_disabled()
 def gone(key):expect(find(key)).not_to_be_visible()
 def visible(key):expect(find(key)).to_be_visible()
 def audit():
    if page.evaluate('document.documentElement.scrollWidth>innerWidth+1'):log['overflow']=True
    for v in page.evaluate("async()=> (await axe.run(document,{resultTypes:['violations']})).violations.map(v=>[v.id,v.impact,v.nodes.length])"):
        if v not in log['axe']:log['axe'].append(v)
 audit()
 if product=='harbor':
    digits('count',1)
    off('minus')
    for i,val in enumerate([3,2,5]):digits('seats'+str(i),val)
    act('route1')
    act('plus',not small)
    act('plus')
    digits('count',3)
    off('hold')
    alt=find('alternative')
    log['bonus']=alt.count()==1 and alt.is_visible() and all(v in alt.inner_text() for v in ['17:20','Σύμη'])
    audit()
    page.screenshot(path=shot)
    act('route2')
    digits('count',3)
    act('plus')
    act('plus')
    digits('count',5)
    off('plus')
    act('hold',not small)
    digits('seats2',0)
    digits('seats0',3)
    digits('seats1',2)
    for k in ['hold','plus','minus','route0','route1','route2']:off(k)
    act('undo')
    digits('seats2',5)
    digits('count',5)
    act('minus')
    act('hold')
    digits('seats2',1)
 else:
    def hint(name):
        el=find('next')
        return el.count()==1 and el.is_visible() and name.lower() in el.inner_text().lower()
    digits('pending',2)
    for i in range(3):visible('plant'+str(i))
    bonus=hint('Φτέρη')
    act('today')
    gone('plant2')
    act('water0',not small)
    digits('pending',1)
    gone('plant0')
    visible('plant1')
    bonus=hint('Πόθος') and bonus
    audit()
    page.screenshot(path=shot)
    act('water1')
    digits('pending',0)
    visible('empty')
    log['bonus']=hint('αύριο') and bonus
    act('undo')
    gone('empty')
    visible('plant1')
    digits('pending',1)
    act('all')
    visible('plant0')
    if find('water0').is_visible():off('water0')
    act('water2')
    digits('pending',1)
    act('undo')
    digits('pending',1)
    act('undo')
    digits('pending',2)
    act('today')
    gone('plant2')
    visible('plant0')
    visible('plant1')
 audit()

with sync_playwright() as pw:
 expect.set_options(timeout=1800)
 browser=pw.chromium.launch(channel='chromium',chromium_sandbox=True,args=['--mute-audio','--disable-background-networking'])
 for name,data in results.items():
    for width,height in [(1440,900),(390,844)]:
        mobile=width==390
        c=browser.new_context(viewport=dict(width=width,height=height),locale='el-GR',is_mobile=mobile,has_touch=mobile,offline=True,service_workers='block',reduced_motion='reduce')
        blocked=set()
        c.route('**/*',handle)
        p=c.new_page()
        p.set_default_timeout(2600)
        log={'width':width,'flow':False,'overflow':False,'bonus':False,'errors':[],'axe':[]}
        p.on('pageerror',lambda e:log['errors'].append(str(e)[:150]))
        try:
            p.goto('https://trial.invalid/'+name+'/',wait_until='networkidle')
            p.evaluate('document.fonts.ready')
            p.screenshot(path=shots/f'{name}-{width}.png',animations='disabled')
            p.add_script_tag(path='/opt/bcoders/tools/node_modules/axe-core/axe.min.js')
            test(p,name.split('-')[1],mobile,log,shots/f'{name}-{width}-state.png')
            log['flow']=True
        except Exception as e:
            log['issue']=str(e)[:350]
        log['blocked']=sorted(blocked)
        data['views'].append(log)
        c.close()
    data['eligible']=data['budget'] and all(v['flow'] and not (v['errors'] or v['blocked'] or v['overflow'] or v['axe']) for v in data['views'])
    data['benefit']=all(v['bonus'] for v in data['views'])
    print(name,data['size'],data['eligible'],data['benefit'],[(v.get('issue','')[:50],v['axe']) for v in data['views']],flush=True)
    Path(stage+'.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
 browser.close()
