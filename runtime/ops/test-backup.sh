#!/bin/bash
# T13 negative cases against an ephemeral mount namespace. Requires a snapshot with a delivery.
set -euo pipefail
script=$(cd "$(dirname "$0")" && pwd -P)/backup.sh
cd /tmp
sudo -n unshare --mount --propagation private /bin/bash -s -- "$script" <<'ROOT'
set -euo pipefail
snapshots=(/var/lib/bc-pg/backups/[0-9]*Z)
snapshot=${snapshots[-1]}
(cd "$snapshot"; sha256sum --quiet -c SHA256SUMS)
exec 8<"$snapshot/studio.dump"
# Mask both the real socket and the database directory before any writes.
for path in /run/bc-db /var/lib/bc-pg; do
  mount -t tmpfs -o mode=0700,uid="$(id -u bc-pg)",size=4G tmpfs "$path"
done
test ! -e /run/bc-db/.s.PGSQL.55427
test ! -d /var/lib/bc-pg/db
cd /var/lib/bc-pg
install -m 0600 -o bc-pg /dev/stdin seed.dump <&8
exec 8<&-
runuser -u bc-pg -- /bin/bash -s -- "$1" <<'TEST'
set -euo pipefail
export PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin
export LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu
export PGHOST=/run/bc-db PGPORT=55427 PGDATABASE=studio PGUSER=bc-pg
initdb -D "$PWD/fixture" --locale=C.UTF-8 --auth-local=peer --auth-host=reject >/dev/null
pg_ctl -D "$PWD/fixture" -l "$PWD/postgres.log" -w -o "-k /run/bc-db -p 55427 -c listen_addresses= -c jit=off -c shared_buffers=32MB" start >/dev/null
trap 'pg_ctl -D /var/lib/bc-pg/fixture -m fast -w stop >/dev/null' EXIT
sql(){ psql -XqAtw -v ON_ERROR_STOP=1 "$@"; }
[[ $(sql -d postgres -c 'SHOW data_directory') == /var/lib/bc-pg/fixture ]]
sql -d postgres -c 'CREATE ROLE "bc-core" NOLOGIN' -c 'CREATE DATABASE studio OWNER "bc-core"'
pg_restore --single-transaction --role=bc-core --no-owner --no-acl -d studio seed.dump
[[ $(sql -c 'SELECT count(*) FROM deliveries') -gt 0 ]]
sql -c 'UPDATE control SET paused=true, backup=NULL'
bash "$1" scheduled
[[ $(sql -c 'SELECT backup IS NULL FROM control') == t ]]
sql -c 'UPDATE control SET paused=false,ai_paused=true'
bash "$1" scheduled
[[ $(sql -c 'SELECT backup IS NOT NULL FROM control') == t ]]
if flock backups/.lock bash "$1" backup 2>/dev/null; then exit 1; else test $? -eq 75; fi
sql -c "INSERT INTO events(actor,message) VALUES('probe','T13')"
result=$(bash "$1" restore-test)
echo "$result"
python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert d["events_lost"]==1 and d["deliveries"]>0 and d["within_target"]' "$result"
bash "$1" standby
standbys=(backups/standby-*)
[[ -s ${standbys[0]}/PG_VERSION && ! -e ${standbys[0]}/postmaster.pid ]]
if bash "$1" standby; then exit 1; fi
printf x >> "$(echo backups/[0-9]*Z)/studio.dump"
if bash "$1" restore-test >fault 2>&1; then exit 1; fi
grep -q 'studio.dump: FAILED' fault
# The new dump will be intact, but one approval in the fixture will be invalid.
sql <<'SQL'
BEGIN;
ALTER TABLE reviews DISABLE TRIGGER immutable;
UPDATE reviews SET passed=false WHERE reviewer='qa' AND artifact IN (SELECT artifact FROM deliveries);
ALTER TABLE reviews ENABLE TRIGGER immutable;
COMMIT;
SQL
bash "$1" backup
if bash "$1" restore-test >fault 2>&1; then exit 1; fi
grep -q 'Ασυμφωνία πακέτου ή εγκρίσεων' fault
TEST
ROOT
rt=$(dirname "$(dirname "$script")")
office=/opt/bcoders/office
if [[ -f $office/schema.sql ]]; then
  bash "$rt/ops/test-upgrade.sh" "$office"
fi
echo 'T13 · OK'
