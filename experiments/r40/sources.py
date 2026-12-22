"""Fetch only public Markdown via HTTPS. Never install or execute fetched material."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import json,re,urllib.request

root=Path(__file__).parent
urls={row['url'] for i in '123' for row in json.loads((root/f'ext{i}.json').read_text()).values()}

def verify(url):
    raw=re.sub(r'^https://github.com/([^/]+/[^/]+)/blob/',r'https://raw.githubusercontent.com/\1/',url)
    if not re.fullmatch(r'https://raw\.githubusercontent\.com/[\w./-]+/SKILL\.md',raw) or '..' in raw:
        raise ValueError(url)
    with urllib.request.urlopen(raw,timeout=12) as response:
        body=response.read(500001)
    if len(body)>500000 or b'name:' not in body or b'description:' not in body:
        raise ValueError(url)
    return url,dict(sha256=sha256(body).hexdigest(),bytes=len(body))

with ThreadPoolExecutor(3) as pool:
    records=dict(pool.map(verify,sorted(urls)))
(root/'sources.json').write_text(json.dumps(records,indent=2)+'\n')
print(len(records),'source fingerprints')
