"""Compare the network tie with each app's suggested reception shift."""
from measure import serve,ready,click,get,metrics,Path,sync_playwright,json
import sys
base=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
 for code in ['mist','dune','fern','reef','moss']:
  with serve(base/code/"flow/out") as url:
   p=b.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
   p.set_default_timeout(6000)
   ready(p,url)
   click(p,"venue-0")
   click(p,"range-2")
   click(p,"bonus")
   metrics(p,6,2)
   out=dict(saturday=get(p,"day-5").get_attribute("data-value"),sunday=get(p,"day-6").get_attribute("data-value"),peak=get(p,"peak").inner_text(),panel=get(p,"benefit").inner_text(),tie=[line for line in p.locator("body").inner_text().splitlines() if any(token in line.lower() for token in ("ισοπ","ίδιο","ίδια","ίσες","κοινού","ισόβα","επίσης","αμφότ","ισοβ"))])
   print(code,out['peak'],str(out['tie'])[:120],out['panel'][:480].replace("\n"," "))
   (base/"review"/code/"flow"/"tie.json").write_text(json.dumps(out,ensure_ascii=False,indent=2))
   p.close()
 b.close()
