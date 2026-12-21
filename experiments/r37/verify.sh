#!/usr/bin/env bash
# Run in a new disposable LF copy of this folder on the Bcoders HQ VM.
set -euo pipefail
test "$(hostname)" = bcoders-hq
test -z "$(git rev-parse --show-toplevel 2>/dev/null || true)"
test -f PROTOCOL.md && test -f lab.py && test -f ranking.json
export PATH=/opt/bcoders/node/bin:/usr/bin:/bin OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
umask 022
py="$HOME/work/bcoders/office/r35/graph-lab/bin/python"
test -x "$py"
mkdir reproduction
cp -r *.py *.sql *.html *.js cases calls.json submissions Bcoders-Roles.csv reproduction/
cd reproduction
python3 prepare.py
for file in source apps oracle;do cmp "$file.json" "../$file.json";done
database_trial(){
(
lab="lab_r37$(printf %010d "$BASHPID")"
[[ "$lab" =~ ^lab_r37[0-9]{10}$ ]]
sudo -n -u bc-pg /usr/bin/env -i PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu psql -XAtqw -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d postgres -c "CREATE DATABASE $lab OWNER \"bc-core\""
cleanup(){ sudo -n -u bc-pg /usr/bin/env -i PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu psql -XAtqw -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d postgres -c "DROP DATABASE $lab"; }
trap cleanup EXIT

taskset -c 1 "$py" -B "$1.py" "$lab" "${@:2}"
)
}
database_trial lab seed
cmp ranking.json ../ranking.json
database_trial guards
cmp guards.json ../guards.json
database_trial handoff
cmp handoff.json ../handoff.json
python3 pack.py
diff -qr ../packets packets
for file in roster mapping;do cmp "$file.json" "../$file.json";done
python3 directory.py
cmp Bcoders.html ../Bcoders.html
env PYTHONPATH=/opt/bcoders/python PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers python3 -B view.py
echo 'Verified ranking, isolation, recovery, contexts, diagram'

python3 - <<'PY'
import re,json
from pathlib import Path
src=list(Path('submissions').glob('*.tsx'))
for path in src:
 t=path.read_text()
 assert re.match("^[\\s;]*['\"]use client['\"]",t),path
 assert not re.search(r'dangerouslySet|useEffect|@ts-|fetch\(|localStorage|window\.|sessionStorage|document\.|setTimeout|setInterval|\bimport\(|\beval\(|\bprocess\.|\brequire\(',t),path
 assert set(re.findall(r"from\s*['\"]([^'\"]+)['\"]",t))=={'react'},path
print(len(src),'checked',max(p.stat().st_size for p in src),'bytes max')
PY
sudo systemd-run --pipe --collect --wait --quiet -p DynamicUser=yes -p PrivateNetwork=true -p PrivateTmp=true -p ProtectHome=true -p NoNewPrivileges=true -p ProtectSystem=strict -p MemoryMax=1G -p TasksMax=50 -p CPUQuota=100% -p AllowedCPUs=1 -p RuntimeMaxSec=200 -p BindReadOnlyPaths="$PWD:/study" -p WorkingDirectory=/study -E PATH=/opt/bcoders/node/bin:/usr/bin:/bin -E LANG=C.UTF-8 /usr/bin/python3 -IB run.py > responses.json
cmp responses.json ../responses.json
python3 judge.py responses.json > scores.json
cmp scores.json ../scores.json
if [[ "${1:-}" = --full ]];then
mkdir builds
for n in 10 09 08 07 06 05 04 03 02 01;do
build(){ sudo systemd-run --pipe --collect --wait --quiet -p DynamicUser=yes -p PrivateNetwork=true -p PrivateTmp=true -p ProtectHome=true -p NoNewPrivileges=true -p ProtectSystem=strict -p MemoryMax=3G -p TasksMax=180 -p CPUQuota=100% -p AllowedCPUs=1 -p RuntimeMaxSec=200 -p BindReadOnlyPaths="$PWD:/study" -p WorkingDirectory=/study -E PATH=/opt/bcoders/node/bin:/usr/bin:/bin -E LANG=C.UTF-8 -E HOME=/tmp -E NEXT_TELEMETRY_DISABLED=1 /usr/bin/python3 -IB integration.py "$@"; }
if ! build "$n" > builds/"$n".zip 2>builds/"$n".log; then
    mv "builds/$n.zip" "builds/$n.failed"
    for id in $(python3 -c 'import json,sys; print(*(r["id"] for r in json.load(open("roster.json")) if r["project"]==sys.argv[1]))' "$n"); do
        build "$n" "$id" >"builds/$id.zip" 2>"builds/$id.log" || mv "builds/$id.zip" "builds/$id.failed"
    done
fi
env PYTHONPATH=/opt/bcoders/python PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers python3 -B browser.py "$n" > browser-"$n".json
python3 -c 'import json,sys;r=json.load(open(sys.argv[1]));assert len(r)==5;print(sys.argv[1],sum(row["ui"] for row in r),sum(row["extra"] for row in r),[s[:80] for row in r for s in row["errors"] if "infrastructure" in s])' "browser-$n.json"
done
python3 - <<'PY'
import json
from pathlib import Path
reports=[r for i in range(1,11) for r in json.load(open(f'browser-{i:02}.json'))]
assert all('infrastructure' not in e for r in reports for e in r['errors'])
Path('browser.json').write_text(json.dumps(reports,ensure_ascii=False,indent=1)+'\n')
PY
python3 summary.py
python3 report.py
env PYTHONPATH=/opt/bcoders/python PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers python3 -B test_report.py
cmp results.json ../results.json
python3 recount.py
fi
echo 'PASS'
