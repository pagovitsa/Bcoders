#!/bin/bash
# Disposable private cluster. No connection to an existing installation or snapshot.
set -euo pipefail
rt=$(cd "$(dirname "$0")/.." && pwd -P)
office=$(realpath "${1:-"$rt/../office"}")
sudo -n unshare --mount --net --propagation private /bin/bash -s -- "$rt" "$office" <<'LAB'
set -euo pipefail
for path in /run/bc-db /var/lib/bc-pg; do
  mount -t tmpfs -o mode=0700,uid="$(id -u bc-pg)",size=4G tmpfs "$path"
done
test ! -e /run/bc-db/.s.PGSQL.55427
test ! -e /var/lib/bc-pg/db
chmod 0755 /run/bc-db
rt=$1
office=$2
export PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/sbin:/usr/bin:/bin
export LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu
for variable in ${!PG@}; do unset "$variable"; done
export PGHOST=/run/bc-db PGPORT=55427 PGDATABASE=postgres
cd /var/lib/bc-pg
pg(){ runuser -u bc-pg -- "$@"; }
sql(){ pg psql -XqAtw -v ON_ERROR_STOP=1 "$@"; }
pg initdb -D fixture --locale=C.UTF-8 --auth-local=peer --auth-host=reject >/dev/null
pg pg_ctl -D fixture -l postgres.log -w -o "-k /run/bc-db -p 55427 -c listen_addresses= -c jit=off -c shared_buffers=32MB" start >/dev/null
trap 'pg pg_ctl -D /var/lib/bc-pg/fixture -m fast -w stop >/dev/null' EXIT
[[ $(sql -c 'SHOW data_directory') == /var/lib/bc-pg/fixture ]]
sql -c 'CREATE ROLE "bc-core" LOGIN' -c 'CREATE DATABASE lab_hq9000000001 OWNER "bc-core"' -c 'CREATE DATABASE studio OWNER "bc-core"'
(
 cd "$rt"
 runuser -u bc-core -- /opt/bcoders/node/bin/node tests/upgrade.mjs --lab=lab_hq9000000001
)
# Corrupt only disposable copies, never the source tree.
mkdir check
cp -R "$rt"/{schema.mjs,rpc.mjs,db} check/
check(){ (cd check; /opt/bcoders/node/bin/node --input-type=module -e 'import {scripts} from "./schema.mjs";scripts()'); }
check
rm check/db/003.sql
if check 2>fault; then exit 1; fi
grep -q 'schema incompatible' fault
echo 'SELECT 1;' > check/db/003.sql
if check 2>fault; then exit 1; fi
grep -q 'schema incompatible' fault
source "$rt/ops/test-hq-backup.sh"
LAB
