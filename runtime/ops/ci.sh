#!/bin/bash
# Execute from a clean Git archive, as non-root guest operator.
set -euo pipefail
[[ $EUID != 0 && $# == 3 && $1 =~ ^[0-9a-f]{40}$ && $2 =~ ^[0-9a-f]{40}$ ]]
out=$(realpath -m "$3")
[[ $out != "$PWD"/* && ! -e $out && $(<runtime/revision) == "$1" ]]
mkdir -m700 "$out"
printf '%s %s\n' "$1" "$2" >"$out/revision"
date -u +%FT%TZ >"$out/start"
run(){ bash runtime/ops/private-lab.sh "$@" >"$out/$1.log" 2>&1; }
sudo -n systemd-run --quiet --pipe --collect --wait -p DynamicUser=yes -p PrivateNetwork=yes -p PrivateTmp=yes -p ProtectHome=yes -p ProtectSystem=strict -p TemporaryFileSystem="/run /var/lib /opt" -p BindReadOnlyPaths="$PWD/runtime/ops:/test" -p WorkingDirectory=/tmp -p RuntimeMaxSec=45 bash /test/test-merge.sh >"$out/merge.log" 2>&1
grep -qx PASS "$out/merge.log"
run unit pair operator counter lease-lab lease-lab pilot pilot pilot probe-lab evolution-lab rv09-lab transition8-lab intake &
a=$!
run queue backup time outage connection revision hotel-goal learn &
b=$!
run hotel &
c=$!
run lab &
d=$!
rc=0
wait "$a" || rc=1
run qa isolation capacity &
qa=$!
wait "$b" || rc=1
wait "$c" || rc=1
run eight-demo &
e=$!
run hotel-browser skills8 &
browser=$!
wait "$d" || rc=1
wait "$qa" || rc=1
wait "$browser" || rc=1
if ((rc)); then wait "$e" || true; exit 1; fi
# Separate namespaces, outputs and databases. Both suites use the read-only offline cache.
(cd fullstack && bash ci.sh "${BC_LAB_DEPS:?missing lab dependencies}" "$out/fullstack") > "$out/stack.log" 2>&1 &
stack=$!
(cd fullstack && bash eight/lab.sh "$BC_LAB_DEPS/cache" "$out/garden") > "$out/garden.log" 2>&1 &
garden=$!
wait "$e" || rc=1
wait "$stack" || rc=1
wait "$garden" || rc=1
((rc == 0)) || exit 1
bash fullstack/team/check.sh >"$out/team.log" 2>&1
grep -q '^PASS 51 versioned roles' "$out/team.log"
grep -Fxq 'PASS 51 synthetic evidence filters, 306 checks, no live certifications' "$out/team.log"
for check in pause_survives_reopen_and_rotation direct_exam_claim_is_not_available old_review_preserved_but_repair_frozen_and_uncertain_still_busy; do
 grep -Eq "^test_$check .* \.\.\. ok$" "$out/team.log"
done
grep -Fq '✔ D045 holds both campaigns at the execution gate before permit access' "$out/unit.log"
grep -Fq '✔ D047 single-screen A uses the first GM decision without bypassing review or QA' "$out/unit.log"
grep -qx OK "$out/team.log"
grep -qx PASS "$out/stack.log"
grep -qx 'PASS garden verified packages' "$out/garden.log"
grep -qx 'PASS fullstack intake UI' "$out/unit.log"
cd "$out"
python3 -IB "$OLDPWD/runtime/ops/ci-report.py"
date -u +%FT%TZ >end
