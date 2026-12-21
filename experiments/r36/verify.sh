#!/usr/bin/env bash
# Run only from a new disposable LF copy of this directory in the Bcoders HQ VM.
set -euo pipefail
export PATH=/opt/bcoders/node/bin:/usr/bin:/bin OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
test "$(hostname)" = bcoders-hq
test -f PROTOCOL.md && test -f memory.py
test ! -e source.json && test ! -e integration.zip
test -z "$(git rev-parse --show-toplevel 2>/dev/null || true)"
py="$HOME/work/bcoders/office/r35/graph-lab/bin/python"
test -x "$py"
test "$("$py" -I -c 'import numpy as np;print(np.__version__)')" = '2.5.5'
umask 022
# Keep the original ranking and clock samples intact. Each sandbox sees read-only inputs.
python3 -IB audit_retrieval.py
python3 -IB recount.py
python3 -IB oracle.py | cmp - extra.json
python3 -IB prepare.py
mkdir verification
cp calls.json source.json truth.json memory.py stress.py verification/
cd verification
(
lab="lab_r36$(date +%s)"
[[ "$lab" =~ ^lab_r36[0-9]{10}$ ]]
sudo -n -u bc-pg /usr/bin/env -i PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu psql -XAtqw -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d postgres -c "CREATE DATABASE $lab OWNER \"bc-core\""
cleanup(){ sudo -n -u bc-pg /usr/bin/env -i PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu psql -XAtqw -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d postgres -c "DROP DATABASE $lab"; }
trap cleanup EXIT

for phase in seed restart reverse;do taskset -c 1 "$py" -I memory.py "$lab" "$phase"; done
cmp ranking-seed.json ranking-restart.json
cmp ranking-seed.json ranking-reverse.json
cmp ranking-seed.json ../ranking-seed.json
taskset -c 1 "$py" -I stress.py "$lab" | cmp - ../stress.json
)
cd ..
sudo systemd-run --pipe --collect --wait --quiet -p DynamicUser=yes -p PrivateNetwork=true -p PrivateTmp=true -p ProtectHome=true -p NoNewPrivileges=true -p ProtectSystem=strict -p MemoryMax=1G -p TasksMax=50 -p CPUQuota=100% -p AllowedCPUs=1 -p RuntimeMaxSec=200 -p BindReadOnlyPaths="$PWD:/study" -p WorkingDirectory=/study -E PATH=/opt/bcoders/node/bin:/usr/bin:/bin -E LANG=C.UTF-8 /usr/bin/python3 -IB run.py > independent.json
python3 -IB recount.py independent.json
python3 -IB judge.py responses.json | cmp - scores.json
python3 -IB outcomes.py | cmp - results.json
sudo systemd-run --pipe --collect --wait --quiet -p DynamicUser=yes -p PrivateNetwork=true -p PrivateTmp=true -p ProtectHome=true -p NoNewPrivileges=true -p ProtectSystem=strict -p MemoryMax=3G -p TasksMax=180 -p CPUQuota=100% -p AllowedCPUs=1 -p RuntimeMaxSec=200 -p BindReadOnlyPaths="$PWD:/study" -p WorkingDirectory=/study -E PATH=/opt/bcoders/node/bin:/usr/bin:/bin -E LANG=C.UTF-8 -E HOME=/tmp -E NEXT_TELEMETRY_DISABLED=1 /usr/bin/python3 -IB integration.py > integration.zip
env PYTHONPATH=/opt/bcoders/python PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers python3 -B browser.py | cmp - browser.json
echo 'PASS retrieval, order, restart, perturbations, submissions, Next.js and browser'
