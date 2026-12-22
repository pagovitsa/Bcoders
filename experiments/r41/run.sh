#!/bin/bash
set -euo pipefail
export PATH=/opt/bcoders/node/bin:/usr/bin:/bin NEXT_TELEMETRY_DISABLED=1
mkdir /tmp/site
cd /tmp/site
mkdir app
cp /study/{layout.js,style.css} app/
cp "/study/$1.js" app/page.js
cp "/study/${1:2:1}.py" checks.py
cp /study/browser.py .
echo '{"name":"r41","private":true}' >package.json
ln -s /opt/bcoders/base/node_modules node_modules
next=node_modules/next/dist/bin/next
/usr/bin/time -o perf -f "%e %U %S %M" node "$next" build --webpack >log 2>&1 || { tail -18 log >&2; exit 1; }
node "$next" start -H 127.0.0.1 -p 31941 >serve.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
curl -fs --retry 10 --retry-connrefused --retry-delay 1 http://127.0.0.1:31941/ >/dev/null
python3 -B browser.py
