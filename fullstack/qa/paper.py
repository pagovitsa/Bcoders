from contextlib import closing
import os
import sys
from pathlib import Path
from http.client import HTTPConnection
sys.path[:0]=[str(Path(__file__).parent),'/deps/print']
from first import Client,HOST
from pypdfium2 import PdfDocument
from PIL import Image,ImageDraw
from zxingcpp import read_barcodes

def fetch(client,code,width,status=200):
    conn=HTTPConnection(HOST,timeout=10)
    conn.request('GET',f'/api/pdf?code={code}&width={width}',headers={'Cookie':client.cookie})
    response=conn.getresponse()
    assert response.status==status,response.status
    data=response.read()
    conn.close()
    return data

a,b=[Client().login('admin-'+tenant,os.environ['SEED_PASSWORD']) for tenant in 'ab']
codes=list(dict.fromkeys(v['code'] for v in a.call('state')['vouchers'] if v['status']=='confirmed'))[:5]
assert len(codes)==5
fetch(b,codes[0],80,404)
fetch(Client(),codes[0],80,403)
fetch(a,codes[0],55,400)
def verifies(raster,expected):
    return [r.text for r in read_barcodes(raster)]==[expected]

good=bad=0
wrong={}
for width in (48,80,102):
    for code in codes:
        with closing(PdfDocument(fetch(a,code,width))) as doc:
            assert len(doc)==1
            page=doc[0]
            assert abs(page.get_width()*25.4/72-width)<0.1
            assert 'Εισιτήριο δοκιμής' in page.get_textpage().get_text_bounded()
            for dpi in (150,203,300):
                image=page.render(scale=dpi/72).to_pil().convert('L')
                for index,paper in enumerate((image,image.point(lambda x:255 if x>150 else 0))):
                    assert verifies(paper,code)
                    good+=1
                    if code==codes[0]:
                        partial=paper.copy()
                        ImageDraw.Draw(partial).rectangle((0,0,paper.width,paper.height//2),fill=255)
                        assert not verifies(partial,code)
                        wrong[width,dpi,index]=paper.copy()
                        bad+=1
                    elif code==codes[1]:
                        mixed=paper.copy()
                        box=(0,round(paper.height*.21),paper.width,round(paper.height*.77))
                        mixed.paste(wrong[width,dpi,index].crop(box),box)
                        assert verifies(mixed,codes[0]) and not verifies(mixed,code)
                        bad+=1
assert (good,bad)==(90,36)
print('FS10 PASS',good,bad,'digital only')
