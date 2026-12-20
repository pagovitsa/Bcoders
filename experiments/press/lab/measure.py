"""Run in the guest. The Next static output is served strictly on loopback."""
import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from threading import Thread
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(directory):
    handler = partial(Quiet, directory=str(directory))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


def compact(text):
    return "".join(text.split())


def require(value, message):
    if not value:
        raise AssertionError(message)


def raster(page, xml):
    return page.evaluate("""async svg=>{
      const img = new Image();
      const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
      try {
        img.src = url;
        await img.decode();
        const c = document.createElement('canvas');
        c.width=360; c.height=480;
        c.getContext('2d').drawImage(img, 0,0,360,480);
        return c.toDataURL();
      } finally { URL.revokeObjectURL(url) }
    }""", xml)


def preview(page):
    return page.get_by_test_id("poster").evaluate("""el=>{
      const copy=el.cloneNode(true);
      copy.removeAttribute('xmlns');
      copy.setAttribute('width',720);copy.setAttribute('height',960);
      return new XMLSerializer().serializeToString(copy)
    }""")


def artwork(page):
    return raster(page, preview(page))


def download(page):
    with page.expect_download(timeout=12000) as pending:
        page.get_by_test_id("export").click()
    item = pending.value
    require(item.suggested_filename.lower().endswith(".svg"), "extension")
    return item.path().read_text(encoding="utf-8-sig")


def details(page, name, value):
    page.get_by_test_id(name).fill(value)
    page.get_by_test_id(name).blur()


def textcheck(page, *words):
    text = page.get_by_test_id("poster").evaluate(
        "s=>[...s.querySelectorAll('text')].map(e=>e.textContent).join(' ')")
    for term in words:
        require(compact(term) in compact(text), f"missing visible text {term!r}")


def choose(page, kind, i):
    page.get_by_test_id(f"{kind}-{i}").click()
    for j in range(3):
        expect(page.get_by_test_id(f"{kind}-{j}")).to_have_attribute("aria-pressed", str(i == j).lower())

def start(page, url):
    page.goto(url, wait_until="networkidle")
    expect(page.get_by_test_id("poster")).to_be_visible()


def scan(page, axe):
    page.add_script_tag(path=str(axe))
    result = page.evaluate("""async()=> (await axe.run()).violations
      .filter(v=>['serious','critical'].includes(v.impact))
      .map(v=>[v.id,v.nodes.slice(0,4).map(n=>n.target.join(','))])""")
    return result


def sheet(page, dest):
    page.mouse.move(0, 0)
    page.screenshot(path=str(dest), animations="disabled")


def run(browser, url, out, axe, final):
    out.mkdir(exist_ok=True, parents=True)
    records, counts, errors = {}, [], []
    def test(number, fn, width=1440, setup=None):
        context = browser.new_context(viewport={"width":width,"height":960 if width>768 else 844},
                                      locale="el-GR", reduced_motion="reduce")
        page = context.new_page()
        page.set_default_timeout(12000)
        if setup:
            page.add_init_script(setup)
        issues = []
        page.on("pageerror", lambda exc:issues.append(str(exc)[:300]))
        page.on("console", lambda m:issues.append(m.text[:300]) if m.type=="error" else None)
        page.on("request", lambda r:counts.append(r.url) if re.match("^https?://",r.url) and not r.url.startswith(url) else None)
        try:
            start(page, url)
            fn(page)
            if number==1:
                require(not issues, str(issues))
            records.setdefault(number,"ok")
        except Exception as e:
            reason = str(e).strip()[:420] or type(e).__name__
            records[number] = reason
        finally:
            if issues:
                errors.append([number,issues[:2]])
            context.close()

    def initial(p):
        sheet(p,out/"wide.png")
        (out/"default.svg").write_text(preview(p),encoding="utf-8")
        p.get_by_test_id("bonus").click()
        sheet(p,out/"extra.png")
        (out/"bonus.svg").write_text(preview(p))
        expect(p.get_by_test_id("undo")).to_be_enabled()

    def defaults(p):
        expect(p.get_by_test_id("title")).to_have_value("Ηχώ")
        expect(p.get_by_test_id("venue")).to_have_value("Τεχνόπολη")
        expect(p.get_by_test_id("intensity")).to_have_value("5")
        expect(p.get_by_test_id("poster")).to_have_attribute("viewBox","0 0 720 960")
        for field in ("title","venue"):
            expect(p.get_by_test_id(field)).to_have_attribute("maxlength","36")
        for name in ("art","palette"):
            expect(p.get_by_test_id(name+"-0")).to_have_attribute("aria-pressed","true")
        for key in ("undo","redo"):
            expect(p.get_by_test_id(key)).to_be_disabled()
        textcheck(p,"Ηχώ","Τεχνόπολη","18.07.2027")

    title = 'Φως & <Ήχος> «β»' if final else 'Μπλε & Κίτρινο'
    venue = 'Άνω Σύρος · Αίθουσα Ω' if final else 'Πλατεία Β'
    def live(p):
        details(p,"title",title)
        details(p,"venue",venue)
        textcheck(p,title,venue)
        require(not p.get_by_test_id("poster").locator("script,foreignObject").count(),"unsafe markup")

    def design(p):
        arts=set()
        for i in [1,2,0]:
            choose(p,"art",i)
            for j in [2,1,0]:
                choose(p,"palette",j)
                arts.add(artwork(p))
                if i==1 and j==2:
                    sheet(p,out/"variant.png")
        require(len(arts)==9,f"{len(arts)} unique rasters")

    def intensity(p):
        current=artwork(p)
        slider=p.get_by_test_id("intensity")
        slider.press("End")
        expect(slider).to_have_value("9")
        more=artwork(p)
        slider.press("Home")
        expect(slider).to_have_value("1")
        require(len({current,more,artwork(p)})==3,"no visual change")
        textcheck(p,"Ηχώ","Τεχνόπολη")

    def blanks(p):
        for field in ("title","venue"):
            for value in ("","   "):
                details(p,field,value)
                expect(p.get_by_test_id("export")).to_be_disabled()
                details(p,field,"Τέχνη")
                expect(p.get_by_test_id("export")).to_be_enabled()

    def bonus(p):
        start_image=artwork(p)
        p.get_by_test_id("bonus").click()
        textcheck(p,"Ηχώ","Τεχνόπολη")
        expect(p.get_by_test_id("intensity")).to_have_value("5")
        for key in ("art","palette"):
            expect(p.get_by_test_id(key+"-0")).to_have_attribute("aria-pressed","true")
        changed=artwork(p)
        require(changed!=start_image and changed==raster(p,download(p)), "creative tool or exported image")
        p.get_by_test_id("undo").click()
        require(start_image==artwork(p),"creative tool undo")

    def history(p):
        stack=[artwork(p)]
        for selector in ("art-1","palette-1","bonus","art-2","palette-2","art-0","palette-0","bonus"):
            p.get_by_test_id(selector).click()
            stack.append(artwork(p))
        for index in reversed(range(8)):
            p.get_by_test_id("undo").click()
            require(stack[index]==artwork(p),f"undo {index} mismatch")
        for index in range(1,9):
            p.get_by_test_id("redo").click()
            require(stack[index]==artwork(p),f"redo {index} mismatch")
        p.get_by_test_id("undo").click()
        details(p,"title",title)
        expect(p.get_by_test_id("redo")).to_be_disabled()
        p.get_by_test_id("undo").click()
        textcheck(p,"Ηχώ")
        p.get_by_test_id("intensity").press("End")
        p.get_by_test_id("intensity").blur()
        p.get_by_test_id("undo").click()
        expect(p.get_by_test_id("intensity")).to_have_value("5")

    def custom(p):
        live(p)
        choose(p,"palette",2)
        choose(p,"art",1)
        p.get_by_test_id("intensity").press("End")
        p.get_by_test_id("bonus").click()
        return artwork(p)

    def reset(p):
        first=artwork(p)
        edited=custom(p)
        p.get_by_test_id("reset").click()
        require(first==artwork(p),"reset")
        p.get_by_test_id("undo").click()
        require(edited==artwork(p),"undo reset")

    def storage(p):
        edited=custom(p)
        p.wait_for_function("() => localStorage.length>0")
        p.reload(wait_until="networkidle")
        textcheck(p,title,venue)
        require(artwork(p)==edited,"restored artwork differs")
        expect(p.get_by_test_id("intensity")).to_have_value("9")
        expect(p.get_by_test_id("art-1")).to_have_attribute("aria-pressed","true")
        expect(p.get_by_test_id("palette-2")).to_have_attribute("aria-pressed","true")

    def corrupt(p):
        details(p,"title",title)
        p.wait_for_function("() => localStorage.length>0")
        if final:
            p.evaluate("""()=>Object.keys(localStorage).forEach(k=>localStorage.setItem(k,
                JSON.stringify({title:"Χ",venue:"Υ",art:88,palette:-2,intensity:11,bonus:false})))""")
            p.reload(wait_until="networkidle")
            no_storage(p)
        p.evaluate("()=>Object.keys(localStorage).forEach(k=>localStorage.setItem(k,'{bad'))")
        p.reload(wait_until="networkidle")
        no_storage(p)

    def no_storage(p):
        details(p,"title","Ήλιος")
        textcheck(p,"Ήλιος")
        require(bool(raster(p,download(p))),"download failed")

    def export(p):
        edited=custom(p)
        p.evaluate("""()=>{
          const create=URL.createObjectURL.bind(URL);
          URL.createObjectURL=blob=>{window.lastExportType=blob.type;return create(blob)};
          document.addEventListener('click', e=>{
            const href=e.target.closest('a')?.href;
            if(href?.startsWith('data:'))window.lastExportType=href.slice(5).split(/[,;]/)[0];
          },true);
        }""")
        xml=download(p)
        mime=p.evaluate("window.lastExportType")
        require(mime and mime.split(";")[0]=="image/svg+xml",f"export MIME {mime}")
        root=ET.fromstring(xml)
        require(root.tag=='{http://www.w3.org/2000/svg}svg',"SVG namespace")
        require(root.get("viewBox")=="0 0 720 960","viewBox")
        require(root.get("width") in ("720","720px") and root.get("height") in ("960","960px"),"SVG size")
        for el in root.iter():
            require(el.tag.split("}")[-1].lower() not in ("image","foreignobject","script","iframe"),el.tag)
            for name,value in el.items():
                key=name.split("}")[-1].lower()
                require(not key.startswith("on") and (key!="href" or value.startswith("#")),"active content")
                require(not re.search(r"url\(\s*['\"]?(?:https?:|//|data:)",value,re.I),"external ref")
        require(edited==raster(p,xml),"standalone differs")
        for word in (title, venue,"18.07.2027"):
            require(compact(word) in compact("".join(root.itertext())),word)
        (out/"example.svg").write_text(xml,encoding="utf-8")

    def mobile(p):
        for w in [390,320,768,1440]:
            p.set_viewport_size({"width":w,"height":844})
            if w==390:
                sheet(p,out/"phone.png")
            require(p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),f"overflow {w}")
            if w==320:
                choose(p,"palette",2)
                details(p,"title","Κύμα")
                textcheck(p,"Κύμα")
                require(artwork(p)==raster(p,download(p)),"mobile export differs")

    def long_names(p):
        words=["Ω"*36,"Μ"*36] if final else ["Ω"*30,"Μ"*30]
        for field,word in zip(("title","venue"),words):
            details(p,field,word)
        for i in range(3):
            choose(p,"art",i)
            textcheck(p,*words)
            over=p.get_by_test_id("poster").evaluate("""svg=>{
              const r=svg.getBoundingClientRect();
              return [...svg.querySelectorAll("text")].filter(t=> {
                const b=t.getBoundingClientRect();
                return b.width && (b.left<r.left-1 || b.right>r.right+1 || b.top<r.top-1 || b.bottom>r.bottom+1)
              }).map(t=>t.textContent.slice(0,24))
            }""")
            require(not over,f"outside viewBox in art-{i}: {over}")

    def keyboard(p):
        ids=["title","venue","intensity","bonus","export"]+[f"{s}-{i}" for i in range(3) for s in ("art","palette")]
        if not p.get_by_test_id("reset").is_disabled():
            ids.append("reset")
        seen=set()
        for _ in range(45):
            p.keyboard.press("Tab")
            key=p.evaluate("document.activeElement?.dataset.testid")
            if key in ids:
                expect(p.get_by_test_id(key)).to_have_accessible_name(re.compile(r"\S"))
                seen.add(key)
            if set(ids)==seen:
                break
        require(set(ids)==seen,f"tab missing {set(ids)-seen}")
        target=p.get_by_test_id("art-1")
        target.focus()
        p.keyboard.press("Enter")
        expect(target).to_have_attribute("aria-pressed","true")

    def access(p):
        findings=scan(p,axe)
        require(not findings,str(findings))

    for i,func in enumerate([initial,defaults,live,design,intensity,blanks,bonus,history,reset,
                             storage,corrupt,export,mobile,long_names,keyboard,access],1):
        test(i,func)
    test(11,no_storage,setup="Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled')}})")
    test(16,access,width=390)
    report=dict(tests=records, errors=errors, external=sorted(set(counts)))
    (out/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print(out, sum(v=="ok" for v in records.values()),{k:v[:150] for k,v in records.items() if v!="ok"},flush=True)


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("site",type=Path)
    cli.add_argument("results",type=Path)
    cli.add_argument("axe",type=Path)
    cli.add_argument("--final",action="store_true")
    args=cli.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        if args.site.is_file():
            run(browser,args.site.resolve().as_uri(),args.results,args.axe,args.final)
        else:
            with serve(args.site) as address:
                run(browser,address,args.results,args.axe,args.final)
        browser.close()
