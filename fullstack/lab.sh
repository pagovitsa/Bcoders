#!/bin/bash
set -euo pipefail
suite=${2:-transfer}
case "$suite" in
 transfer|eight|stock) phases=(first second);;
 maintenance) phases=(baseline first second);;
 *) exit 2;;
esac
if ((EUID));then
 cache=$(realpath "${1:?offline package cache}")
 exec sudo -n systemd-run --quiet --pipe --collect --wait -p ProtectSystem=strict -p PrivateNetwork=yes -p ProtectHome=yes -p TasksMax=450 -p CPUQuota=300% -p MemoryMax=5G -p RuntimeMaxSec=540 -p 'TemporaryFileSystem=/run /var/lib /etc/bcoders /opt /tmp:size=3G,mode=1777' -p "BindReadOnlyPaths=$PWD:/study $(realpath ..):/source $cache:/deps /opt/bcoders/node /opt/bcoders/pg /opt/bcoders/python /opt/bcoders/browsers /opt/codex-chromium" unshare --mount --pid --fork --mount-proc --kill-child bash /study/lab.sh internal "$suite"
fi
[[ $BASHPID == 1 && $(ip -o link show | wc -l) == 1 ]]
for p in /run /var/lib /opt /tmp;do test "$(findmnt -no FSTYPE -M "$p")" = tmpfs;done
ip link set lo up
export PATH=/opt/bcoders/node/bin:/usr/sbin:/usr/bin:/bin
install -d -o bc-pg -m755 /run/product
install -d -o bc-pg -m700 /tmp/pg
install -d -o bc-core -m700 /tmp/manager
install -d -o nobody -m700 /tmp/product
pg(){ runuser -u bc-pg -- env PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu PGHOST=/run/product "$@"; }
pg initdb -D /tmp/pg/data --locale=C.UTF-8 --auth-local=peer --auth-host=reject >/dev/null
pg pg_ctl -D /tmp/pg/data -l /tmp/pg/log -w -o "-h '' -k /run/product" start
sql(){ pg psql -XqAt -v ON_ERROR_STOP=1 "$@"; }
sql -d postgres -c "CREATE ROLE nobody LOGIN" -c "CREATE DATABASE product OWNER nobody"
cd /tmp
source /study/manager.sh
runuser -u bc-core -- python3 -IB /study/test_projects.py
snapshot(){ sql -d product -c 'SELECT code,tenant,"staffId",key,seats,"outboundId","returnId",boarded FROM "Voucher" ORDER BY code' -c 'SELECT id,tenant,"vehicleId","driverId","startsAt",capacity,available FROM "Departure" ORDER BY id' -c 'SELECT id,tenant,username FROM "User" ORDER BY id'; }
for phase in "${phases[@]}";do
if [[ $phase == second ]]; then
 runuser -u bc-core -- python3 -IB /study/assemble.py checkpoint "$suite"
 gm checkpoint
 gm revise
fi
runuser -u bc-core -- python3 -IB /study/assemble.py "$phase" "$suite"
install -d -o nobody -m700 "/tmp/product/$phase"
cd "/tmp/product/$phase"
install -m400 -o nobody "/tmp/manager/$phase.zip" app.zip
export SEED_PASSWORD=$(openssl rand -hex 18)
app(){ unshare -m --propagation private bash -ec 'for dir in /study /source /run/bc-db /opt/bcoders/current /opt/bcoders/office;do mount -t tmpfs tmpfs "$dir";done;exec setpriv --no-new-privs --reuid nobody --regid nogroup --clear-groups env -i HOME=/tmp/product PATH=/opt/bcoders/node/bin:/usr/bin:/bin NEXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1 PRISMA_QUERY_ENGINE_LIBRARY=/deps/engines/libquery_engine-debian-openssl-3.0.x.so.node PRISMA_SCHEMA_ENGINE_BINARY=/deps/engines/schema-engine-debian-openssl-3.0.x DATABASE_URL="postgresql://nobody@localhost:5432/$1?host=/run/product" "${@:2}"' -- "${database:-product}" "$@"; }
app python3 -IB -m zipfile -e app.zip .
app node /deps/npm/bin/npm-cli.js ci --cache=/deps --offline --no-audit --no-fund --ignore-scripts
app cp /deps/engines/schema-engine-debian-openssl-3.0.x /deps/engines/libquery_engine-debian-openssl-3.0.x.so.node node_modules/@prisma/engines/
app node node_modules/prisma/build/index.js generate
app node node_modules/prisma/build/index.js migrate deploy
if [[ $phase == "${phases[0]}" ]]; then
 app env SEED_PASSWORD="$SEED_PASSWORD" node prisma/seed.cjs
 cp_password=$SEED_PASSWORD
 if [[ $suite == maintenance ]];then
    original=$(sql -d product -c 'SELECT id,title,minutes FROM "Stop" ORDER BY id')
 fi
else
 SEED_PASSWORD=$cp_password
 if [[ $suite == transfer ]];then
    [[ $(snapshot) == "$before" ]]
 elif [[ $suite == maintenance && $phase == second ]];then
    sql -d product -c "UPDATE \"Stop\" SET transcript='Ήχος δοκιμής' WHERE id='hall'"
 fi
fi
if [[ $suite == maintenance ]];then
 [[ $(sql -d product -c 'SELECT id,title,minutes FROM "Stop" ORDER BY id') == "$original" ]]
fi
app node node_modules/eslint/bin/eslint.js app lib
app node node_modules/typescript/bin/tsc --noEmit
app node node_modules/next/dist/bin/next build --webpack
cases=("$phase")
if [[ $suite == stock && $phase == first ]]; then cases=(writes first); fi
if [[ $suite == transfer && $phase == second ]]; then cases=({01..12} mutant{01..09}); fi
failed=0
for scenario in "${cases[@]}";do
 database=product
 if [[ $scenario == writes ]];then
    database=write_test
    sql -d postgres -c 'CREATE DATABASE write_test TEMPLATE product OWNER nobody'
 fi
 args=()
 if [[ $suite == transfer && $phase == second ]];then
    database="case$scenario"
    if [[ $scenario == mutant* ]];then database=$scenario;fi
    sql -d postgres -c "CREATE DATABASE $database TEMPLATE product OWNER nobody"
    if [[ $scenario == mutant* ]];then
       runuser -u bc-core -- python3 -IB /study/qa/mutations.py "${scenario#mutant}" | sql -d "$database"
    fi
    # Restrict the application's peer to this scenario, including new sessions.
    printf 'local %s nobody peer\nlocal all nobody reject\nlocal all bc-pg peer\n' "$database" > /tmp/pg/data/pg_hba.conf
    pg pg_ctl -D /tmp/pg/data reload
    args=("${scenario#mutant}")
 fi
 echo "START $database"
 app node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 39141 &
 cd /tmp
 for i in {1..100};do curl -fsS http://127.0.0.1:39141/ >/dev/null 2>&1 && break;sleep .2;done
 curl -fsS http://127.0.0.1:39141/ >/dev/null
 testfile=/study/qa/$phase.py
 if [[ $scenario == 12 ]];then testfile=/study/qa/cancellation.py;args=();fi
 if [[ $scenario == 11 ]];then testfile=/study/qa/fares.py;args=();fi
 if [[ $suite != transfer ]];then testfile=/study/$suite/check.py;fi
 if [[ $suite == maintenance ]];then args=("$phase");fi
 qa(){ runuser -u bc-core -- env HOME=/tmp/manager PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers python3 -IB "$testfile" "${args[@]}"; }
 if [[ $scenario == mutant* ]];then
    log=/tmp/manager/$scenario.log
    if qa >"$log" 2>&1;then
        echo "SURVIVED $scenario"; failed=1
    else
        tail -6 "$log"
        markers=('' 'free[out]' '200, 409,' '== [0, 0]' 'after[1] == before[1]' '401, 200,' 'assert item["createdAt"]' 'assert (receipt["serviceCents"]' 'lookup(clerk, new) == before' 'assert sorted(data["departures"]')
        grep -q '^AssertionError' "$log" && grep -Fq "${markers[10#${scenario#mutant}]}" "$log" || failed=1
    fi
 elif [[ $suite == eight ]];then
    source /study/eight/qa.sh
 elif [[ $scenario == writes ]];then
    source /study/stock/writes.sh
 elif [[ $suite == stock && $phase == second ]];then
    source /study/stock/history.sh
 else
    qa
 fi
 if [[ $suite == stock && $scenario == first ]];then
    original_stock=$(stock_rows)
    [[ -n $original_stock ]]
 fi
 if [[ $suite == transfer && $phase == first ]];then
    [[ $(sql -d product -c 'SELECT count(*) FROM "Voucher"') == 2 ]]
    before=$(snapshot)
    [[ -n $before ]]
 elif [[ $scenario == 10 ]];then
    runuser -u bc-core -- python3 -IB /study/qa/paper.py
 fi
 [[ $BASHPID == 1 ]]
 pkill -TERM -u nobody
 wait || true
 if [[ $scenario == 07 ]];then source /study/recovery.sh;fi
 cd "/tmp/product/$phase"
done
(( failed == 0 ))
[[ $phase == baseline ]] || runuser -u bc-core -- cp "/tmp/manager/$phase.sha" "/tmp/manager/$phase.pass"
done
runuser -u bc-core -- python3 -IB /study/assemble.py finish "$suite"
gm finish
if [[ $suite == eight ]];then
 for phase in first second;do
   printf 'GARDEN_ZIP '
   base64 -w0 "/tmp/manager/$phase.zip"
   echo
 done
fi
echo PASS
