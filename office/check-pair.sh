#!/bin/bash
# Called before copying any file. The installer separately pins git HEAD and checks all tracked files.
set -euo pipefail
rt=$(realpath "$1")
pin=$2
[[ $pin =~ ^[0-9a-f]{40}$ && $(<"$rt/revision") == "$pin" ]]
cd "$(dirname "$0")/../runtime"
for file in *.mjs catalog.sql db/*.sql pro/*.mjs pro/config.toml package-lock.json; do
  cmp "$file" "$rt/$file"
done
(cd "$rt" && /opt/bcoders/node/bin/node --input-type=module -e 'import {scripts} from "./schema.mjs"; scripts()')
