#!/usr/bin/env bash
# Run from a fresh output directory with a Python browser environment and the saved apps.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
browser=$(realpath -s "$1")
apps=$(realpath "$2")
export PYTHONDONTWRITEBYTECODE=1
"$browser" "$here/calibrate.py"
"$browser" "$here/r20/exam/selfcheck.py"
python3 -ISB "$here/r20/score.py" | cmp - "$here/r20/results.json"
"$browser" "$here/r22/score.py" | cmp - "$here/r22/results.json"
replay() {
    local script="$1" expected="$2"
    shift 2
    sudo -n unshare -n -- runuser -u "$(id -un)" -- python3 -ISB "$here/$script.py" "$@" | cmp - "$here/$expected.json"
    echo "$script $* OK"
}
replay r23/run r23/results
replay r23/run r23/followup --followup
replay r23/run r23/new --new
for name in r24/run audit24/check r24fix/run;do
    replay "$name" "${name%/*}/results"
done
replay r26/score r26/decision --first
replay r26/score r26/results
pilot=$(mktemp -d)
echo "Fast R25 outputs: $pilot"
python3 -ISB "$here/r25/run.py" "$pilot/fast" --fast
python3 -ISB "$here/r25/verify.py" "$pilot/fast" --negative > "$pilot/report.json"
python3 -ISB - "$here" "$pilot" <<'PY'
import sys,json
from pathlib import Path
src,tmp=map(Path,sys.argv[1:])
report=json.loads((tmp/'report.json').read_text())
for name in ['pilot','repeat','results']:
    saved=json.loads((src/'r25'/f'{name}.json').read_text())
    for item in ['arrivals','wait_slots','rejected_controls','runner_sha256','protocol_sha256']:
        assert saved[item]==report[item],(name,item)
print("R25 wait distributions match. A real-time record cannot be recreated in fast mode.")
PY
python3 -ISB "$here/audit25/check.py" "$pilot/fast" > "$pilot/audit.json"
python3 -ISB "$here/inputs.py"
"$browser" "$here/r20/beech.py" "$apps"
corrected=$(realpath "${3:-$apps/../corrected/coral}")
"$browser" "$here/coral/check.py" "$apps/coral" "$corrected" | cmp - "$here/coral/results.json"
for name in audit20 paired20 audit21 audit22 audit23 recheck24 recheck3 confirm4 audit26; do
    replay "$name/check" "$name/results"
done
replay r24fix/check3 r24fix/v3
replay r24fix/check4 r24fix/v4
replay r24fix/check5 r24fix/v5
"$browser" "$here/conform21/check.py"
if [[ "${FULL:-0}" == 1 ]]; then
    "$browser" "$here/r20/retest.py" "$apps"
fi
python3 -ISB "$here/gallery.py" "$apps"
"$browser" "$here/check_gallery.py"
echo 'Verified saved reports, fast queue, independent audits and viewer.'
