import sys,time,json,subprocess,shutil,os,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from lab import Lab
import hidden48
start=time.monotonic()
v=int(sys.argv[1])
root=Path.cwd()
out=root/'result'
out.mkdir()
current=root/f'v{v}'
lab=Lab(root)
cases=[]
report={'version':v,'cases':cases}
def case(name,fn):
    try:
        fn()
        cases.append(dict(name=name,ok=True,detail=''))
    except Exception as e:
        cases.append(dict(name=name,ok=False,detail=(type(e).__name__+' '+str(e))[:360]))
    finally:lab.stop()
def build():
    os.symlink('/opt/bcoders/base/node_modules',current/'node_modules')
    for key,args in [('tsc','node node_modules/typescript/bin/tsc --noEmit --target es2022 --strict --skipLibCheck --moduleResolution bundler --module esnext --jsx react-jsx app/layout.tsx app/page.tsx lib/domain.ts'),('build','node ../build.mjs')]:
        p=subprocess.run(args.split(),cwd=current,capture_output=True,timeout=40)
        report[key]=p.returncode
        if p.returncode:
            report[key+'Log']=(p.stdout+p.stderr).decode(errors='replace')[:1700]
            if key=='build':return False
    for name in ['index.html','domain.mjs']:shutil.copy(current/name,out/name)
    return True
def payload(id,k,rev=0,ver=None):
    n=ver or v
    return {'id':id,**({'key':k} if n>=2 else {}),**({'rev':rev} if n>=3 else {})}
def baseline():
    lab.reset(v)
    assert lab.get()=={'available':5,'jobs':[]}
    assert lab.post('/api/jobs',{'device':' Tablet '})==(201,{'id':1})
    assert lab.get(1)['jobs'][0]['device']=='Tablet'
    assert lab.post('/api/finish',payload(1,'ok'),1)==(200,{'id':1}),'completion'
    state=lab.get()
    assert state['available']==4 and state['jobs'][0]['state']=='done','deduction'
    lab.up(v)
    assert lab.get(1)==state and lab.sql('PRAGMA integrity_check')==[('ok',)]
def transition():
    lab.reset(1)
    for i in range(3):assert lab.post('/api/jobs',{'device':'D'+str(i)})[0]==201
    assert lab.post('/api/finish',{'id':1})[0]==200
    lab.stop()
    backup=lab.db.read_bytes()
    if v>=2:
        lab.up(2)
        assert [j['qty'] for j in lab.get()['jobs']]==[1,1,1]
        assert lab.post('/api/jobs',{'device':'New','qty':2})==(201,{'id':4})
        assert lab.post('/api/finish',payload(4,'two',ver=2))==(200,{'id':4})
    if v>=3:
        lab.up(3)
        assert lab.post('/api/finish',payload(4,'two'))==(200,{'id':4})
        assert lab.get(1)['available']==2
        assert lab.post('/api/undo',payload(4,'three'),1)==(200,{'id':4})
        assert lab.post('/api/finish',payload(4,'two'))==(200,{'id':4})
        assert lab.get()['jobs'][3]['rev']==1
    lab.up(v)
    state=lab.get()
    assert state['available']==(2 if v==2 else 4) and [j['device'] for j in state['jobs']][:3]==['D0','D1','D2']
    assert lab.sql('PRAGMA integrity_check')==[('ok',)]
    report['migration']=state
    lab.stop()
    for f in lab.dir.glob('repairs.db*'):f.unlink()
    lab.db.write_bytes(backup)
    lab.up(1)
    assert lab.get()['available']==4 and len(lab.get(1)['jobs'])==3
    report['restoreV1']=True
def browser(b,w):
    lab.reset(v)
    assert lab.post('/api/jobs',{'device':'Laptop'})[0]==201
    ctx=b.new_context(viewport={'width':w,'height':844},has_touch=w<800)
    try:
        p=ctx.new_page()
        p.set_default_timeout(2200)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(lab.urls[0])
        field=p.get_by_test_id
        expect(field('available')).to_have_text('5',timeout=2500)
        def click(id):
            el=field(id)
            if w==320:el.focus();el.press('Enter')
            elif w<800:el.tap()
            else:el.click()
        field('device').fill('Εκτυπωτής')
        if v>1:field('qty').fill('2')
        click('add')
        expect(field('row-2')).to_contain_text('Εκτυπωτής',timeout=2200)
        click('finish-2')
        expect(field('available')).to_have_text('3' if v>1 else '4',timeout=2200)
        expect(field('row-2')).to_contain_text('Ολοκληρωμένη',timeout=2200)
        p.reload()
        expect(field('row-2')).to_contain_text('Ολοκληρωμένη',timeout=2200)
        p.screenshot(path=str(out/f'{w}.png'),full_page=True)
        if v==3:
            click('undo-2')
            expect(field('available')).to_have_text('5',timeout=2200)
        assert lab.post('/api/finish',payload(1,'other'),1)[0]==200
        click('finish-1')
        expect(p.get_by_role('alert')).to_be_visible(timeout=2200)
        expect(field('row-1')).to_contain_text('Ολοκληρωμένη',timeout=2200)
        assert lab.post('/api/jobs',{'device':'X'*60},1)[0]==201
        click('refresh')
        expect(field('row-3')).to_contain_text('X'*60,timeout=2200)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),'horizontal overflow'
        assert not errors,errors[:1]
    finally:ctx.close()
def mutation():
    name=current/'serve.mjs'
    original=name.read_bytes()
    assert b'const [code,value]=handle(' in original
    try:
        name.write_bytes(original.replace(b'const [code,value]=handle(',b"if(req.url==='/api/finish')return send(200,{id:body.id});const [code,value]=handle("))
        try:baseline()
        except AssertionError as e:
            assert str(e)=='deduction'
            report['mutationRejected']=True
        else:raise AssertionError('mutant survived')
    finally:
        lab.stop()
        name.write_bytes(original)
    baseline()
    report['recheck']=True
try:
    if build():
        case('base-two-workers',baseline)
        case('upgrade-restore',transition)
        cases.extend(hidden48.run(v,lab))
        with sync_playwright() as pw:
            b=pw.chromium.launch(channel='chromium',chromium_sandbox=True)
            for w in [390,1280,320,768]:case('ui-'+str(w),lambda:browser(b,w))
            b.close()
        case('mutation-recheck',mutation)
finally:
    lab.close()
    report['seconds']=round(time.monotonic()-start,3)
    report['ok']=bool(report.get('tsc')==0 and report.get('build')==0 and len(cases)==[0,15,16,19][v] and all(c['ok'] for c in cases))
    (out/'qa.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
