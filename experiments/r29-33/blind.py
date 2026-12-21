"""Neutral, shuffled browser views and sealed judging key for the three coders."""
import base64, json, hashlib, random
from pathlib import Path
from playwright.sync_api import sync_playwright
dst=Path('blind')
dst.mkdir(exist_ok=True)
key={}
names=[f'{stage}/{arm}-{app}' for app in ('harbor','mint') for stage in ['first','last'] for arm in ['east','lake','reed']]
def uri(path):
 return 'data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chromium',chromium_sandbox=True,args=['--mute-audio'])
 p=b.new_page(viewport={'width':1146,'height':542},offline=True)
 for name in names:
    desktop=uri(Path('views')/(name+'-1440.png'))
    small=uri(Path('views')/(name+'-390.png'))
    p.set_content(f'<body style="display:flex;background:#ddd;gap:12px;margin:0"><img width="866" height="542" src="{desktop}"><img width="250" height="541" src="{small}">')
    p.screenshot(path=dst/(name.replace('/','_')+'.jpg'),quality=92)
    if name==names[0]:
        p.locator('body').evaluate("(el)=>el.style.filter='blur(8px)'")
        p.screenshot(path=dst/'control.jpg',quality=92)
 b.close()
names.extend([names[4],'control'])
order=random.Random(63191)
order.shuffle(names)
for code in ['north','south','west']:
 folder=dst/code
 folder.mkdir(exist_ok=True)
 if code=='south':names.reverse()
 if code=='west':order.shuffle(names)
 key[code]={}
 for i,item in enumerate(names,1):
    label=chr(64+i)
    (folder/(label+'.jpg')).write_bytes((dst/(item.replace('/','_')+'.jpg')).read_bytes())
    key[code][label]=item
 lookup={x:k for k,x in key[code].items()}
 tests=[]
 for app in ['harbor','mint']:
    variants=[lookup['last/'+a+'-'+app] for a in ('east','lake','reed')]
    tests.extend([(variants[0],variants[1]),(variants[1],variants[2]),(variants[2],variants[0])])
 twins=[k for k,v in key[code].items() if v in list(key[code].values()) and list(key[code].values()).count(v)>1]
 # If a duplicate uses a different label it must receive the same judgement.
 tests.extend([tuple(twins),(lookup['first/east-harbor'],lookup['control'])])
 if code=='south':tests=[(b,a) for a,b in tests]
 if code=='west':tests=[(b,a) if i%2 else (a,b) for i,(a,b) in enumerate(tests)]
 order.shuffle(tests)
 (folder/'pairs.json').write_text(json.dumps(tests))
Path('blind-map.json').write_text(json.dumps(key,indent=2)+'\n')
print(hashlib.sha256(Path('blind-map.json').read_bytes()).hexdigest())
