#!/bin/bash
set -euo pipefail
export PATH=/opt/bcoders/node/bin:/usr/bin:/bin NEXT_TELEMETRY_DISABLED=1
cd "$(dirname "$0")"
cp ../engine.mjs ../results.json ../p{1,2,3}.json .
ln -s /opt/bcoders/base/node_modules node_modules
next=node_modules/next/dist/bin/next
node "$next" build --webpack >build.log || { tail -30 build.log; exit 1; }
node "$next" start -H 127.0.0.1 -p 31940 >serve.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
curl -fsS --retry 12 --retry-connrefused --retry-delay 1 http://127.0.0.1:31940/ >/dev/null
python3 -B check.py
