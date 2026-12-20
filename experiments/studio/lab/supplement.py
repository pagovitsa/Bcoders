"""Descriptive checks added after independent reading of the test code. No points."""
from base64 import b64encode
from pathlib import Path
import sys
import json
from measure import serve,active,click,depth,get,total,row,seats,expect,sample,sync_playwright
from assemble import TITLES


def delta(page,a,b):
    # Compare decoded pixels even if PNG compression differs.
    return page.evaluate("""async xs=>{
      const pixels=await Promise.all(xs.map(async src=>{
        const img=new Image();img.src='data:image/png;base64,'+src;await img.decode();
        const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        return ctx.getImageData(0,0,c.width,c.height).data;
      }));
      const [a,b]=pixels;
      if(a.length!==b.length)return {resized:true};
      let changed=0,large=0,max=0;
      for(let i=0;i<a.length;i+=4){
        const d=Math.max(...[0,1,2,3].map(k=>Math.abs(a[i+k]-b[i+k])));
        if(d>0)changed++; if(d>=12)large++; max=Math.max(max,d);
      }
      return {pixels:a.length/4,changed,large,max};
    }""",[b64encode(x).decode() for x in [a,b]])


def toggle(p):
    click(p,"bonus")
    active(p,"bonus")
    text=get(p,"benefit").inner_text().strip()
    click(p,"bonus")
    active(p,"bonus",False)
    return text[:550]


def check_app(p,project):
    out={}
    out["default"]=toggle(p)
    if project=="book":
        click(p,"size-3")
        click(p,"reserve")
        seats(p,0,1)
        click(p,"slot-3")
        click(p,"size-2")
        out["changed"]=toggle(p)
        active(p,"slot-3")
        active(p,"size-2")
        expect(get(p,"reservation")).to_have_count(1)
        click(p,"reserve")
        row(p,0,0,3,6615).get_by_test_id("cancel").click()
        p.reload(wait_until="networkidle")
        row(p,0,3,2,4900)
        expect(get(p,"reservation")).to_have_count(1)
        seats(p,0,4)
        seats(p,3,3)
        out["preserved_other_group"]=True
    if project=="shop":
        click(p,"v-0-1")
        click(p,"add-0")
        click(p,"table")
        out["changed"]=toggle(p)
        total(p,1,10700)
        active(p,"v-0-1")
        expect(get(p,"item-1")).to_be_hidden()
        out["cart_filter_finish_preserved"]=True
    if project=="art":
        entries=[]
        for i in [0,1,2]:
            click(p,f"work-{i}")
            active(p,"motion",False)
            shots=[]
            for n in [0,100,0]:
                depth(p,n)
                p.wait_for_timeout(600)
                shots.append(sample(p))
            canvas=get(p,"canvas")
            original=canvas.evaluate("e=>e.outerHTML")
            out[f"work_{i}_at_zero"]=toggle(p)
            active(p,f"work-{i}")
            expect(get(p,"depth")).to_have_value("0")
            p.wait_for_timeout(600)
            entries.append(dict(
                depth_delta=delta(p,shots[0],shots[1]),restore=delta(p,shots[0],shots[2]),
                after_toggle=delta(p,shots[2],sample(p)),
                same_markup=canvas.evaluate("e=>e.outerHTML")==original))
        out["comparisons"]=entries
    return out


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
        for directory in sys.argv[1:]:
            path=Path(directory)
            for project in TITLES:
                with serve(path/project/"out") as url:
                    page=browser.new_page(viewport={"width":1280,"height":845},reduced_motion="reduce")
                    page.set_default_timeout(10000)
                    page.goto(url,wait_until="networkidle")
                    try:
                        result=check_app(page,project)
                    except Exception as e:
                        result={"issue":str(e)[:320]}
                    dest=path.parent/"review"/path.name/project/"supplement.json"
                    dest.write_text(json.dumps(result,indent=2,ensure_ascii=False))
                    print(path,project,result.get("issue","ok"),flush=True)
                    page.close()
        browser.close()
