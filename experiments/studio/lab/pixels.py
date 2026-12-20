"""Reproduce the exact pixel comparison then inspect SVG, geometry and channel differences."""
from pathlib import Path
import sys
from measure import serve, click, depth, stationary, get, sample, sync_playwright
import base64
with sync_playwright() as pw, serve(Path(sys.argv[1])) as url:
 b=pw.chromium.launch(channel="chromium",chromium_sandbox=True)
 p=b.new_page(viewport={"width":1280,"height":845},reduced_motion="reduce")
 p.goto(url,wait_until="networkidle")
 for i in [0,1,2,2]:
  click(p,f'work-{i}')
  depth(p,100)
  a=[]
  for j in [0,1,2]:
   if j: click(p,"bonus")
   stationary(p)
   s=get(p,'canvas')
   a.append((s.evaluate('e=>e.outerHTML'),s.bounding_box(),sample(p),p.evaluate("scrollY")))
  print(i,a[0][0]==a[2][0],a[0][2]==a[2][2],[(v[1],v[3]) for v in a])
  if a[0][2]!=a[2][2]:
   print(p.evaluate("""async xs=>{
    const pix=await Promise.all(xs.map(async src=>{const img=new Image();img.src='data:image/png;base64,'+src;await img.decode();
     const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
     const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,c.width,c.height).data;}))
    const [a,b]=pix;let total=0,max=0;
    for(let i=0;i<a.length;i++){ if(a[i]!=b[i]) total++;max=Math.max(max,Math.abs(a[i]-b[i]));}
    return {total,max,length:a.length}
   }""",[base64.b64encode(a[k][2]).decode() for k in [0,2]]))
 b.close()
