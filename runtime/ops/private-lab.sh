#!/bin/bash
# From staged checkout. All application paths below refer to private tmpfs mounts.
set -euo pipefail
if [[ $EUID != 0 ]];then
  exec sudo -n systemd-run --quiet --pipe --collect --wait -p PrivateNetwork=yes -p ProtectHome=yes -p ProtectSystem=strict \
    -p MemoryMax=6G -p TasksMax=600 -p RuntimeMaxSec=2000 -p CPUQuota=300% \
    -p 'TemporaryFileSystem=/run /var/lib:size=4G /opt:size=1G /etc/bcoders /tmp:mode=1777,size=4G' \
    -p "BindReadOnlyPaths=$PWD:/study /opt/bcoders/node /opt/bcoders/tools /opt/bcoders/pg /opt/bcoders/base /opt/bcoders/python /opt/bcoders/browsers /opt/codex-chromium" \
    unshare --mount --pid --fork --mount-proc --kill-child bash /study/runtime/ops/private-lab.sh "$@"
fi
[[ $BASHPID == 1 && -d /study/runtime && $(ip -o link show | wc -l) == 1 ]]
ip link show lo >/dev/null
for dir in /run /var/lib /opt /etc/bcoders /tmp; do
  test "$(findmnt -no FSTYPE -M "$dir")" = tmpfs
done
test ! -e /run/bc-db
test ! -e /opt/bcoders/current
ip link set lo up
export HOME=/tmp LANG=C.UTF-8 PATH=/opt/bcoders/node/bin:/usr/sbin:/usr/bin:/bin
export TOOL_NODE_MODULES=/opt/bcoders/tools/node_modules NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers PYTHONPATH=/opt/bcoders/python
cd /opt/bcoders
mkdir current
cp -R /study/runtime current/
rt=$PWD/current/runtime
cp -R /study/experiments/offices/base "$rt/template"
cp /study/experiments/offices/lab/portable.mjs /study/experiments/parallel/r09/roles.json "$rt/"
if [[ $* == before ]];then
 cp -R /study/office .
 cp "$rt"/pro/{protocol,policy,runner,egress}.mjs "$rt/pro/config.toml" office/pro/
else
 bash /study/office/stage.sh "$rt" "$PWD/office"
fi
cp /study/office/qa/check.py office/qa/
cp /study/office/{rv03.test,active.test,rv09-lab,transition8-lab,eight-demo}.mjs /study/office/rv03.test.py office/
cp -R /study/office/demo8 office/
node -v;python3 --version;/opt/bcoders/pg/usr/lib/postgresql/16/bin/postgres --version
cat "$rt/revision";echo;df -h /var/lib
sha256sum office/{manager.mjs,qa/worker.py} "$rt"/{db.mjs,worker.py}
for u in bc-core bc-pro bc-pg;do install -d -o "$u" -m700 "/var/lib/$u";done
install -d -o bc-pg /run/bc-db
touch /run/p1-lab
python3 -IB "$rt/ops/private-workers.py" &
for i in {1..100};do test ! -f /run/started || break; sleep .1;done
test -f /run/started
pg(){ runuser -u bc-pg -- env PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu "$@"; }
core(){ runuser -u bc-core -- env HOME=/tmp PATH="$PATH" "$@"; }
pg initdb -D /var/lib/bc-pg/db --auth-local=peer --auth-host=reject --locale=C.UTF-8 -E UTF8 >/dev/null
pg pg_ctl -D /var/lib/bc-pg/db -o "-h '' -p 55427 -k /run/bc-db" -l /var/lib/bc-pg/log -w start
sql(){ pg psql -XqAt -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d postgres -c "$1"; }
sql 'CREATE ROLE "bc-core" LOGIN'
fresh(){ db=lab_hq$(printf '%010d' "$((idx+1))"); sql "CREATE DATABASE $db OWNER \"bc-core\""; idx=$((idx+1)); }
idx=0
for suite in "$@";do
 echo "START $suite"
 cd "$rt"
 case "$suite" in
 pair) core bash /study/office/test-pair.sh "$rt";;
 unit) core node --test booking/server.test.mjs; core node tests/booking-tip.mjs; core bash ops/test-pro-login.sh; core node --test --test-reporter=tap pro/*.test.mjs; cd ../../office; core node --test pro/role.test.mjs pro/exam.test.mjs; core node --test *.test.mjs pro/office.test.mjs;;
 qa) cd ../../office;core python3 -IB qa/check.py;core python3 -IB rv03.test.py;;
 backup)
    test "${queue_db:-}" != ""
    sql "ALTER DATABASE $queue_db RENAME TO studio"
    pg bash ops/backup.sh backup
    bash ops/test-backup.sh;;
 counter) fresh;cd ../../office;core node lease-counterexample.mjs --lab="$db";;
 before) cd ../../office;fresh;core node lease-counterexample.mjs --lab="$db" --before; core python3 -IB qa/check.py --before;cd "$rt";fresh;core node tests/pilot.mjs --lab="$db" --before
    fresh
    core node --input-type=module -e '
      import {pool,file,migrate} from "./db.mjs"
      import assert from "node:assert/strict"
      import {hash} from "./rpc.mjs"
      const old=file("db/001.sql").replace("\"reserve\":0","\"reserve\":10")
      assert.equal(hash(old),"68bf60bee5344447cb47806a9af4933a0dbadbb7a74a357c26a1fb2bf37a3684")
      await pool.query(old)
      await pool.query("CREATE TABLE migrations(id text PRIMARY KEY,hash text NOT NULL)")
      await pool.query("INSERT INTO migrations VALUES($1,$2)",["001.sql",hash(old)])
      await assert.rejects(migrate(),/schema incompatible/)
      console.log("Historical 001 rejected")
      await pool.end()' -- --lab="$db"
    fresh
    core node cli.mjs init-lab --lab="$db"
    sql "ALTER DATABASE $db RENAME TO studio"
    seed(){ core /opt/bcoders/pg/usr/lib/postgresql/16/bin/psql -XqAt -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d studio "$@"; }
    export LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu
    seed -f ../../office/schema.sql
    pg bash ops/backup.sh backup
    seed -f tests/hq-seed.sql
    test "$(seed -c 'SELECT count(*) FROM office_deliveries')" = 1
    pg bash ops/backup.sh restore-test;;

 pilot) fresh;core node tests/pilot.mjs --lab="$db";core node tests/coverage.mjs --lab="$db";cd /study/tools;core python3 -IB test_pilot_window.py;core python3 -B -m unittest test_bcoders_l2 test_production_login;;
 operator) fresh;cd ../../office;core node lease-lab.mjs --lab="$db";bash "$rt/ops/test-operator.sh" "$db";;
 hotel-browser) core bash tests/hotel-browser.sh;;
 skills8)
  cd /study/experiments/plan8/skills
  core python3 -B run.py > /tmp/skills8.json
  core python3 -B audit.py /tmp/skills8.json
  cd ../sickn33/paired
  core python3 -B replay.py > /tmp/paired8.json
  core python3 -IB audit.py /tmp/paired8.json;;
 eight-demo)
  fresh
  cd ../../office
  core node eight-demo.mjs --lab="$db"
  core python3 -IB /study/experiments/plan8/qa/run.py /tmp/eight-demo/repairs-v1.zip /tmp/eight-demo/repairs-v2.zip /tmp/eight-demo/qa --emit
  core python3 -IB /study/experiments/plan8/qa/run.py /tmp/eight-demo/library-v1.zip /tmp/eight-demo/library-v2.zip /tmp/eight-demo/library-qa --emit --project library
  core python3 -IB /study/fullstack/team/accept8.py /tmp/eight-demo --lab="$db"
  for key in repairs-v1 repairs-v2 library-v1 library-v2; do
   echo "PLAN8_RECEIPT $key $(base64 -w0 /tmp/eight-demo/$key.json)"
   echo "PLAN8_ZIP $key $(base64 -w0 /tmp/eight-demo/$key.zip)"
  done;;
 lab|lease-lab|probe-lab|evolution-lab|rv09-lab|transition8-lab) fresh;cd ../../office;core node "$suite.mjs" --lab="$db";;
 intake) fresh;cd ../../office;core python3 -IB intake.test.py "$db";;
 queue|outage|learn|time|connection|revision|hotel-goal) fresh;if [[ $suite == queue ]];then queue_db=$db;fi;core node cli.mjs init-lab --lab="$db";if [[ $suite == outage ]];then touch /etc/bcoders/installer;fi;core node tests/"$suite".mjs --lab="$db";if [[ $suite == outage ]];then unlink /etc/bcoders/installer;fi;;
 isolation) core node tests/isolation.mjs --p1-lab;;
 capacity) core python3 -IB tests/capacity.py;;
 hotel) bash ops/lab.sh;;
 *) exit 64;;
 esac
 echo "END $suite"
done
