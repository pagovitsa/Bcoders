#!/bin/bash
# Called from the fullstack directory in a fresh archive as the guest operator.
set -euo pipefail
[[ $EUID != 0 && $# == 2 && ! -e $2 ]]
deps=$(realpath -e "$1")
mkdir -m700 "$2"
out=$(realpath "$2")
[[ $out != "$PWD"/* ]]
for suite in transfer maintenance stock;do
 log=$out/$suite.log
 bash lab.sh "$deps/cache" "$suite" >"$log" 2>&1
 grep -qx PASS "$log"
 grep -q '^Ran [1-9]' "$log"
 grep -q '^PASS patch contract' "$log"
 grep -Fxq 'PASS isolated patch permission and replay rejection without CLI' "$log"
 grep -q '^LAB RELEASE ' "$log"
 [[ $(grep -c "^PASS GM synthetic QA $suite " "$log") == 2 ]]
 grep -q '^PASS 8 forced exits' "$log"
done
for n in {01..09};do
 grep -q "^PASS FS$n " "$out/transfer.log"
 grep -qx "START mutant$n" "$out/transfer.log"
done
grep -q '^PASS cancellation response body discarded' "$out/transfer.log"
grep -q '^PASS case12 simultaneous cancellation' "$out/transfer.log"
grep -q '^PASS case11 Athens' "$out/transfer.log"
grep -qx 'FS10 PASS 90 36 digital only' "$out/transfer.log"
grep -q '^PASS rollback, database restart and independent restore' "$out/transfer.log"
grep -q '^PASS lost response, hard refresh' "$out/stock.log"
grep -Fxq 'PASS D049 retry and return persisted once' "$out/stock.log"
grep -Fxq 'PASS D049 independent stock' "$out/stock.log"
grep -Fxq 'PASS D049 journal 6 to 14 reconciled' "$out/stock.log"
if grep -Fq 'panicked at' "$out/stock.log";then exit 1;fi
for phase in baseline first second;do grep -q "^MUSEUM $phase " "$out/maintenance.log";done
(cd clients && bash check.sh "$deps/java") >"$out/clients.log" 2>&1
grep -qx PASS "$out/clients.log"
[[ $(grep -c '^PASS digital voucher ' "$out/clients.log") == 6 ]]
bash pair/lab.sh "$deps/cache" >"$out/pair.log" 2>&1
grep -qx 'PASS pair repair' "$out/pair.log"
grep -qx 'PASS pair library' "$out/pair.log"
[[ $(grep -c '^PREVIEW ' "$out/pair.log") == 4 ]]
sha256sum "$out"/*.log >"$out/logs.sha256"
echo PASS
