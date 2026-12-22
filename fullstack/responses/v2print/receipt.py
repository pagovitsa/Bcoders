import sys
sys.path.insert(0,'/deps/print')
import qrcode
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

width, code, seats = sys.argv[1:]
w = int(width)*mm
pdfmetrics.registerFont(TTFont('Greek','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
page = Canvas(sys.stdout.buffer,pagesize=(w,80*mm))
page.setFont('Greek',10)
page.drawCentredString(w/2,70*mm,'Εισιτήριο δοκιμής')
page.drawCentredString(w/2,63*mm,'Θέσεις '+seats)
page.drawImage(ImageReader(qrcode.make(code).get_image().convert('RGB')),w/2-19*mm,20*mm,38*mm,38*mm)
page.setFont('Greek',min(8,(w-10*mm)/pdfmetrics.stringWidth(code,'Greek',1)))
page.drawCentredString(w/2,10*mm,code)
page.save()
