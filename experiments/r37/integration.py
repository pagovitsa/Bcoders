"""Build a static Next export. No expected values copied into the app."""
from pathlib import Path
import json, re, shutil, subprocess as sp, sys, tempfile, zipfile

page="""'use client'
import Studio from './Studio'
import {useEffect} from 'react'
export default function Page(){
  useEffect(()=>{document.documentElement.dataset.ready='yes'},[])
  return <Studio/>
}
"""
project=sys.argv[1]
rows=[r for r in json.loads(Path('responses.json').read_text())
      if r['project']==project and r['compiled'] and (not sys.argv[2:] or r['id'] in sys.argv[2:])]
assert rows
with tempfile.TemporaryDirectory() as tmp:
    site=Path(tmp)/'web'
    shutil.copytree('/opt/bcoders/current/runtime/template',site)
    (site/'node_modules').symlink_to('/opt/bcoders/base/node_modules')
    (site/'next.config.mjs').write_text('export default {output:"export",trailingSlash:true,experimental:{cpus:2}}')
    app=site/'app'
    (app/'page.tsx').write_text('export default function Page(){return <h1>Bcoders · R37</h1>}')
    for row in rows:
        ident=row['id']
        assert re.fullmatch('[a-z]{5}',ident)
        route=app/ident
        route.mkdir()
        (route/'page.tsx').write_text(page)
        shutil.copyfile('submissions/'+ident+'.tsx',route/'Studio.tsx')
    sp.run(['node','node_modules/next/dist/bin/next','build','--webpack'],cwd=site,check=True,stdout=sys.stderr,timeout=140)
    with zipfile.ZipFile(sys.stdout.buffer,'w',zipfile.ZIP_DEFLATED) as z:
        for path in (site/'out').rglob('*'):
            if path.is_file():
                z.write(path,path.relative_to(site/'out').as_posix())
