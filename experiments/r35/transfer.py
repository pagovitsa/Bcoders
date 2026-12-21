"""Second field, separate rubric. Run against the same self-contained compiler export."""
import importlib.util
import sys
import re
from pathlib import Path
from playwright.sync_api import expect

spec=importlib.util.spec_from_file_location('r35',Path(__file__).with_name('judge.py'))
j=importlib.util.module_from_spec(spec)
spec.loader.exec_module(j)
j.URLS={day:'https://r35.invalid/?day='+day for day in ['mon','tue']}
none='Καμία'
def check(p,value):
    expect(p.get_by_test_id('pick')).to_have_text(value)
def page(c,day='mon',value=none):
    p=c.new_page()
    p.goto(j.URLS[day])
    check(p,value)
    return p
def press(p,key,value):
    b=p.get_by_test_id(key)
    if b.is_visible() and b.is_enabled():
        if p.viewport_size['width']<1000: b.tap()
        else: b.click()
    check(p,value)
def basic(c):
    p=page(c)
    for k in ('alpha','beta','gamma','undo','clear'):
        expect(p.get_by_test_id(k)).to_have_role('button')
    for k,v in [('alpha','Άλφα'),('beta','Βήτα'),('beta','Βήτα'),('undo','Άλφα'),('undo','Άλφα'),('clear',none),('undo','Άλφα')]:
        press(p,k,v)
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
def keys(c):
    p=page(c)
    for k,v in [('gamma','Γάμμα'),('clear',none)]:
        b=p.get_by_test_id(k)
        for _ in range(14):
            p.keyboard.press('Tab')
            if b.evaluate('b=>document.activeElement===b'): break
        expect(b).to_be_focused()
        p.keyboard.press('Enter')
        check(p,v)
    p.reload()
    press(p,'undo','Γάμμα')
def scoped(c):
    p=page(c)
    press(p,'beta','Βήτα')
    t=page(c,'tue')
    press(t,'gamma','Γάμμα')
    p.reload()
    check(p,'Βήτα')
    press(p,'clear',none)
    t.reload()
    check(t,'Γάμμα')
def cross(c):
    a,b=page(c),page(c)
    press(a,'alpha','Άλφα')
    check(b,'Άλφα')
    press(b,'beta','Βήτα')
    press(b,'alpha','Άλφα')
    check(a,'Άλφα')
    press(a,'undo','Άλφα')
    page(c,value='Άλφα')
def fault(c):
    a,b=page(c),page(c)
    press(a,'gamma','Γάμμα')
    check(b,'Γάμμα')
    a.evaluate("""() => {
        const save=Storage.prototype.setItem
        Storage.prototype.setItem=function(...args){
            if (this!==window.localStorage) return save.apply(this,args)
            Storage.prototype.setItem=save
            window.denied=true
            throw new DOMException('synthetic quota','QuotaExceededError')
        }
    }""")
    a.get_by_test_id('alpha').click()
    a.wait_for_function('window.denied===true')
    a.reload()
    check(a,'Γάμμα')
    press(b,'beta','Βήτα')
    check(a,'Βήτα')
    press(a,'undo','Βήτα')
    page(c,value='Βήτα')
def hints(c):
    p=page(c)
    h=p.get_by_test_id('hint')
    expect(h).to_be_visible()
    assert h.evaluate("""e=>!!e.closest('[aria-live="polite"],[aria-live="assertive"],[role=status],[role=alert]')""")
    expect(h).to_have_text(re.compile('επίλε|διάλε|επιλ|πάτη|διαλέ',re.I))
    press(p,'gamma','Γάμμα')
    expect(h).to_have_text(re.compile('αναίρε|αναιρ|αναίρ',re.I))

j.CASES={'quality':dict(basic=basic,keyboard=keys,scope=scoped,cross=cross,fault=fault),'innovation':dict(hints=hints)}
j.results={g:{f'{w}_{k}':False for w in j.WIDTHS for k in cases} for g,cases in j.CASES.items()}
j.signal.signal(j.signal.SIGALRM,lambda *_:j.finish(False))
j.signal.alarm(60)
try:
    j.run()
except Exception:
    j.finish(False)
j.finish(True)
