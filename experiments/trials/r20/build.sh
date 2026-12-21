#!/usr/bin/env bash
# Run in a new directory, with prepared pinned dependencies. No downloads.
set -euo pipefail
m="$(cd "$(dirname "$0")" && pwd)"
base="$(realpath "$m/../../offices/base")"
deps=$(realpath "$1")
tooling=$(realpath "$2")
browser=$(realpath -s "$3")
shift 3
export CI=1 NEXT_TELEMETRY_DISABLED=1
mkdir -p scripts apps evidence
export PYTHONDONTWRITEBYTECODE=1
cp "$m/../../offices/lab/portable.mjs" scripts/
if [ ! -e scripts/node_modules ];then ln -s "$tooling" scripts/node_modules;fi
for id in "$@"; do
  dir="$PWD/apps/$id"
  log="$PWD/evidence/$id"
  test ! -e "$dir"
  mkdir -p "$log"
  cp -r "$base" "$dir"
  ln -s "$deps" "$dir/node_modules"
  mkdir "$dir/app/studio"
  sed -i 's/PROJECT_TITLE/Εργαστήριο αποφάσεων/' "$dir/app/layout.tsx"
  cp "$m/apps/$id.tsx" "$dir/app/studio/Studio.tsx"
  echo '*{box-sizing:border-box}body{margin:0}' > "$dir/app/studio/style.css"
  kind=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["task"])' "$m/packets/$id.json")
  echo "building $id $kind"
  (
   cd "$dir"
   /usr/bin/time -f '%e %U %S %M' -o "$log/build.txt" npm run build >"$log/next.log" 2>&1 || { tail -32 "$log/next.log";exit 1; }
   node ../../scripts/portable.mjs 'Εργαστήριο αποφάσεων'
  )
  /usr/bin/time -f '%e %U %S %M' -o "$log/browser.txt" "$browser" "$m/exam/verify.py" "$dir" "$log" "$kind"
  python3 - "$log" "$dir" <<'PY'
import json,sys,hashlib
from pathlib import Path
out,app=map(Path,sys.argv[1:])
report=json.loads((out/'report.json').read_text())
resource={}
for key in ('build','browser'):
    nums=(out/(key+'.txt')).read_text().strip().split()
    resource[key]=dict(zip(['elapsedSec','userSec','systemSec','peakKiB'],map(float,nums),strict=True))
src=(app/'app/studio/Studio.tsx').read_text()
assert len(src)<=10500
resource['chars']=len(src)
resource['sourceSha256']=hashlib.sha256(src.encode()).hexdigest()
resource['htmlBytes']=(app/'index.html').stat().st_size
(out/'resources.json').write_text(json.dumps(resource,indent=2)+'\n')
for variant,v in report.items():
 print(out.name,variant, [v[k] for k in ['valid','invalid','reset','access','layout','extra','primary_failure','stale']],v['errors'])
PY
done
