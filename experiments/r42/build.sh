#!/bin/bash
set -euo pipefail
export PATH=/opt/bcoders/node/bin:/usr/bin:/bin NEXT_TELEMETRY_DISABLED=1
mkdir /tmp/gallery
cp -R /study/site/. /tmp/gallery/
cd /tmp/gallery
ln -s /opt/bcoders/base/node_modules node_modules
mkdir app/submissions
cp /study/[ABCDE][123][abc].js app/submissions/
python3 - <<'PY'
from pathlib import Path
import json,re
ids=[]
for path in sorted(Path('app/submissions').glob('*.js')):
    code=path.read_text()
    assert len(code.rstrip())<=1800, path
    assert not re.search(r'dangerouslySetInnerHTML|\beval\(|\bfetch\(|\bimport\b|\blocalStorage\b|https?://|<script|<iframe',code),path
    ids.append(path.stem)
Path('app/ids.js').write_text('export const ids='+json.dumps(ids))
Path('app/apps.js').write_text(''.join(f"import {k} from './submissions/{k}'\n" for k in ids)+'export default {'+','.join(ids)+'}')
PY
/usr/bin/time -f 'Build %e wall %U user %S sys %M RSS' node node_modules/next/dist/bin/next build --webpack >&2
tar cf - -C out .
