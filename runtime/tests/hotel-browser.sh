#!/bin/bash
# Run as bc-core from the disposable copy created by ops/private-lab.sh.
set -euo pipefail
[[ $(id -un) == bc-core && -f /run/p1-lab && ! -S /run/bc-pro.sock ]]
root=$PWD
build=$(mktemp -d)
trap 'rm -rf -- "$build"' EXIT
export NEXT_TELEMETRY_DISABLED=1
axe="$TOOL_NODE_MODULES/axe-core/axe.min.js"
mkdir "$build/scripts"
cp portable.mjs "$build/scripts/"
ln -s "$TOOL_NODE_MODULES" "$build/scripts/node_modules"
for app in dashboard booking; do
  cp -R "$root/template" "$build/$app"
  cd "$build/$app"
  mkdir app/studio
  cp "$root/$app/Studio.tsx" app/studio/
  touch app/studio/style.css
  ln -s /opt/bcoders/base/node_modules node_modules
  node node_modules/typescript/bin/tsc --noEmit --noUncheckedIndexedAccess --exactOptionalPropertyTypes
  if [[ $app == dashboard ]]; then
    node ../scripts/portable.mjs Bcoders
    python3 -B "$root/dashboard/test_ui.py" index.html "$axe"
  else
    sed -i 's/PROJECT_TITLE/Avláki/' app/layout.tsx
    node node_modules/next/dist/bin/next build --webpack
    python3 -B "$root/booking/browser.py" out "$axe"
  fi
done
echo 'PASS RV02 RV10 browsers'
