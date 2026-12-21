#!/bin/bash
set -euo pipefail
export NEXT_TELEMETRY_DISABLED=1
root=$PWD
out=$(mktemp -d)
trap 'rm -rf -- "$out"' EXIT
cp -R template "$out/app"
mkdir -p "$out/app/app/studio" "$out/scripts"
cp dashboard/Studio.tsx "$out/app/app/studio/"
touch "$out/app/app/studio/style.css"
cp portable.mjs "$out/scripts/"
ln -s "$HOME/work/bcoders/r02/base/node_modules" "$out/app/node_modules"
ln -s "$HOME/work/bcoders/r02/tools/node_modules" "$out/scripts/node_modules"
cd "$out/app"
sed -i 's/PROJECT_TITLE/Bcoders/g' app/layout.tsx
node node_modules/typescript/bin/tsc --noEmit --noUncheckedIndexedAccess --exactOptionalPropertyTypes
node node_modules/next/dist/bin/next build --webpack
node ../scripts/portable.mjs "Bcoders · Πίνακας ιδιοκτήτη"
cp index.html "$root/dashboard/"
