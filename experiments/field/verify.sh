#!/usr/bin/env bash
# Run in the Ubuntu guest. $1 points to a Python with Playwright, $2 to built apps.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
browser=$(realpath -s "$1")
apps=$(realpath "$2")
export PYTHONDONTWRITEBYTECODE=1
for d in r14 r15; do
  "$browser" "$here/$d/score.py" | diff -q --strip-trailing-cr "$here/$d/results.json" -
  echo "$d results OK"
done
"$browser" "$here/r14/selfcheck.py"
for s in r16/run r17/run r18/run audit14/check audit15/check audit16/check audit17/check audit18/check r19/run audit19/check r19fix/run recheck19/check;do
  dir=$(dirname "$s")
  sudo -n unshare -n -- runuser -u "$(id -un)" -- python3 -ISB "$here/$s.py" | diff -q --strip-trailing-cr "$here/$dir/results.json" -
  echo "$s replay OK"
done
python3 -ISB "$here/r18/ties.py" | diff -q --strip-trailing-cr "$here/r18/ties.json" -
"$browser" "$here/light14/check.py" "$apps" | diff -q --strip-trailing-cr "$here/light14/results.json" -
python3 "$here/gallery.py" "$apps"
"$browser" "$here/check_gallery.py"
