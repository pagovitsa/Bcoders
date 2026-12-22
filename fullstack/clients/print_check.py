"""Digital spool check using production intake paths and synthetic vouchers."""
from contextlib import closing
import subprocess
import sys
sys.path.insert(0, "/deps/print")
from pypdfium2 import PdfDocument
from zxingcpp import read_barcodes

commands = {
    "node": ["/opt/bcoders/node/bin/node", "-e", """
        const {readPDF} = require('/clients/windows/policy.cjs')
        const input = require('node:fs').readFileSync(0)
        const response = new Response(input, {headers:{'content-type':'application/pdf'}})
        readPDF(response, new AbortController().signal).then(data => process.stdout.write(data))
    """],
    "java": ["java", "-cp", "/tmp/classes", "gr.bcoders.lab.PolicyTest", "spool"],
}

for width in (48, 80, 102):
    code = "LAB-VOUCHER-" + str(width)
    source = subprocess.check_output([sys.executable, "-IB", "/receipt.py", str(width), code, "3"])
    for client, command in commands.items():
        spool = subprocess.check_output(command, input=source, timeout=10)
        if spool != source:
            raise ValueError("altered print spool")
        with closing(PdfDocument(spool)) as document:
            page = document[0]
            if len(document) != 1 or abs(page.get_width()*25.4/72-width) > .1:
                raise ValueError("paper size")
            image = page.render(scale=203/72).to_pil().convert("L")
            if [r.text for r in read_barcodes(image)] != [code]:
                raise ValueError("QR mismatch")
        print("PASS digital voucher", client, width)
