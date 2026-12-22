#!/bin/bash
# Unprivileged lab only. Pass the staged runtime, including roles.json and revision.
set -euo pipefail
rt=$(realpath "$1")
cd "$(dirname "$0")"
pin=$(<"$rt/revision")
[[ $pin =~ ^[0-9a-f]{40}$ ]]
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/current/runtime"
target=$tmp/current/runtime
cp -R "$rt"/{*.mjs,*.toml,*.json,pro,db,catalog.sql,revision,worker.py} "$target/"
bash check-pair.sh "$target" "$pin"
bash stage.sh "$target" "$tmp/office"
(
 cd "$tmp/office"
 /opt/bcoders/node/bin/node --input-type=module -e '
  import {manifest,release,qualified} from "./evidence.mjs"
  if(!qualified()||manifest()!==release)throw Error("office manifest")
  console.log("Paired manifest",release)'
)
printf '%s\n' 394e6595ba19d3377d36365f5fba7480d71d5765 > "$target/revision"
if bash check-pair.sh "$target" "$pin"; then exit 1; fi
cp "$rt/revision" "$target/"
echo '// mixed' >> "$target/permit.mjs"
if bash check-pair.sh "$target" "$pin" > /dev/null 2>&1; then exit 1; fi
echo 'Pair · OK'
