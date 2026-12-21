#!/bin/bash
set -euo pipefail
umask 077
export PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin
export LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu
for variable in ${!PG@}; do unset "$variable"; done
export PGHOST=/run/bc-db PGPORT=55427 PGDATABASE=studio PGUSER=bc-pg PGCONNECT_TIMEOUT=5 PGTZ=UTC
export LC_ALL=C TZ=UTC
[[ $(id -un) == bc-pg && ( $# == 1 || $# == 2 && ( $1 == restore-test || $1 == standby ) ) ]] || exit 64
runtime=$(cd "$(dirname "$0")/.." && pwd -P)
root=/var/lib/bc-pg/backups
mkdir -p "$root"
cd "$root"
exec 9>.lock
flock -n 9 || { echo 'Η διαδικασία αντιγράφου είναι ήδη ενεργή.' >&2; exit 75; }
tmp=$(mktemp -d "$root/.work.XXXXXXXX")
cleanup(){
  cd "$root"
  if [[ -f $tmp/cluster/postmaster.pid ]]; then
    pg_ctl -D "$tmp/cluster" -m fast -w stop >/dev/null || return 1
  fi
  [[ $tmp == "$root"/.work.???????? ]] && rm -rf -- "$tmp"
}
trap cleanup EXIT
trap 'exit 1' INT TERM
sql(){ psql -XqAtw -v ON_ERROR_STOP=1 "$@"; }
core(){ sql -c 'SET ROLE "bc-core"' "$@"; }
# Hash complete rows without persisting payloads in the comparison report.
cat > "$tmp/state.sql" <<'SQL'
SET search_path=pg_catalog;
SELECT format('SELECT %L, count(*), encode(sha256(convert_to(coalesce(string_agg(h, '''' ORDER BY h), ''''), ''UTF8'')), ''hex'')
 FROM (SELECT encode(sha256(convert_to(to_jsonb(t)::text,''UTF8'')),''hex'') h FROM %I.%I t) r',
 n.nspname||'.'||c.relname,n.nspname,c.relname)
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('public','pgboss') AND relkind IN ('r','p') AND NOT relispartition
ORDER BY n.nspname,c.relname \gexec
SQL
schema(){ core -c "SELECT hash||'  db/'||id FROM public.migrations ORDER BY id"; }
if [[ $1 == backup || $1 == scheduled ]]; then
  if [[ $1 == scheduled ]]; then
    paused=$(core -c 'SELECT paused FROM public.control')
    if [[ $paused == t ]]; then exit 0; fi
    [[ $paused == f ]]
  fi
  # Leave a reserve for the running database even if the dump does not compress.
  available=$(df -B1 --output=avail . | tail -1)
  size=$(sql -c "SELECT pg_database_size('studio')")
  (( available > size * 2 + 2147483648 )) || { echo 'Ανεπαρκής χώρος αντιγράφου.' >&2; exit 1; }
  mkdir "$tmp/save"
  cd "$tmp/save"
  cp "$runtime"/{policy.toml,roles.json,revision} .
  if [[ -f $runtime/pro/config.toml ]]; then cp "$runtime/pro/config.toml" pro.toml; fi
  (cd "$runtime"; sha256sum db/*.sql) > migrations
  # Export one snapshot to pg_dump and the state comparison. A second query after
  # the dump could already include a new task or receipt.
  sql <<'SQL'
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL ROLE "bc-core";
SELECT pg_export_snapshot() snap \gset
\setenv SHOT :snap
SELECT floor(extract(epoch FROM transaction_timestamp())*1000)::bigint \g started
SELECT hash||'  db/'||id FROM public.migrations ORDER BY id \g applied
\o state
\i ../state.sql
\o
\! pg_dump -w --role=bc-core --no-owner --no-acl --lock-wait-timeout=5s -Fc --snapshot="$SHOT" -f studio.dump && touch complete
COMMIT;
SQL
  test -f complete
  cmp applied migrations
  pg_restore -l studio.dump >/dev/null
  sha256sum -- * > ../checks
  mv ../checks SHA256SUMS
  started=$(<started)
  snapshot=$(date -u -d "@$((started/1000))" +%Y%m%dT%H%M%S)$(printf '%03d' "$((started%1000))")Z
  test ! -e "$root/$snapshot"
  sync -f .
  cd ..
  mv -T save "$root/$snapshot"
  cd "$root"
  sync -f .
  [[ $(core -c "UPDATE public.control SET backup=to_timestamp($started/1000.0) RETURNING singleton") == t ]]
  # Only rotate complete snapshots produced here, keeping at least two.
  snapshots=([0-9]*Z)
  for ((i=0;i<${#snapshots[@]}-2;i++)); do
    old=${snapshots[i]}
    if [[ $old =~ ^[0-9]{8}T[0-9]{9}Z$ && -f $old/complete && -f $old/SHA256SUMS && ! -L $old ]] &&
       (( $(date +%s) - $(stat -c %Y "$old") > 86400 )); then
      rm -rf -- "$old"
    fi
  done
  printf '{"snapshot":"%s"}\n' "$snapshot"
  exit 0
fi

[[ $1 == restore-test || $1 == standby ]] || exit 64
uptime_ms(){ awk '{printf "%.0f", $1*1000}' /proc/uptime; }
start=$(uptime_ms)
snapshots=([0-9]*Z)
snapshot=${2:-${snapshots[-1]}}
[[ $snapshot =~ ^[0-9]{8}T[0-9]{9}Z$ && ! -L $snapshot ]] || { echo 'Δεν υπάρχει ολοκληρωμένο αντίγραφο.' >&2; exit 1; }
cd "$snapshot"
live=$(core -c 'SELECT count(*) FROM public.events' 2>/dev/null || true)
incident=$(date +%s%3N)
test -f complete
sha256sum --quiet -c SHA256SUMS
started=$(<started)
[[ $started =~ ^[0-9]{13}$ ]]
rpo=$((incident - started))
# The private socket cannot be reached by any production worker or coordinator.
export PGHOST=$tmp PGPORT=55428 PGDATABASE=restore_test
initdb -D "$tmp/cluster" --locale=C.UTF-8 --auth-local=peer --auth-host=reject --data-checksums >/dev/null
pg_ctl -D "$tmp/cluster" -l "$tmp/log" -w -o "-k $tmp -p 55428 -c listen_addresses= -c jit=off -c shared_buffers=32MB" start >/dev/null
sql -d postgres <<'SQL'
CREATE ROLE "bc-core" NOLOGIN;
CREATE DATABASE restore_test OWNER "bc-core";
REVOKE ALL ON DATABASE restore_test FROM PUBLIC;
SQL
pg_restore -w --role=bc-core --no-owner --no-acl --single-transaction -d restore_test studio.dump
core -f "$tmp/state.sql" > "$tmp/after"
cmp state "$tmp/after"
schema > "$tmp/schema"
cmp migrations "$tmp/schema"
core -f "$runtime/ops/restore-check.sql"
deliveries=$(core -c 'SELECT count(*) FROM public.deliveries')
lost=null
if [[ $live =~ ^[0-9]+$ ]]; then lost=$((live - $(core -c 'SELECT count(*) FROM public.events'))); fi
# Only the disposable cluster can reach this upgrade probe.
core -c 'UPDATE public.control SET paused=true,ai_paused=true'
[[ $(core -c 'SELECT paused AND ai_paused FROM public.control') == t ]]
rto=$(( $(uptime_ms) - start ))
if [[ $1 == restore-test ]]; then
  core -f "$tmp/state.sql" > "$tmp/before"
  if sql -v VERBOSITY=verbose 2>"$tmp/failure" <<'SQL'
BEGIN;
SET LOCAL ROLE "bc-core";
ALTER TABLE public.control ADD COLUMN t13_probe boolean;
INSERT INTO public.migrations(id,hash) VALUES ('999-t13.sql','incompatible');
ALTER TABLE public.control ADD COLUMN t13_probe boolean;
COMMIT;
SQL
  then exit 1; fi
  grep -q '42701:' "$tmp/failure"
  core -f "$tmp/state.sql" > "$tmp/after"
  cmp "$tmp/before" "$tmp/after"
  [[ $(sql -c "SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='control' AND column_name='t13_probe'") == 0 ]]
  core -c "INSERT INTO public.migrations(id,hash) VALUES ('999-t13.sql','incompatible')"
  schema > "$tmp/schema"
  if cmp -s migrations "$tmp/schema"; then exit 1; else test $? -eq 1; fi
fi
[[ $(core -c 'SELECT paused AND ai_paused FROM public.control') == t ]]
pg_ctl -D "$tmp/cluster" -m fast -w stop >/dev/null
if [[ $1 == standby ]]; then
  target="$root/standby-$snapshot"
  test ! -e "$target"
  mv -T "$tmp/cluster" "$target"
  printf '{"standby":"%s","paused":true,"deliveries":%s}\n' "$target" "$deliveries"
else
  within=false
  if [[ $lost != null ]] && (( lost >= 0 && rpo >= 0 && rpo <= 900000 && rto > 0 && rto <= 7200000 )); then within=true; fi
  printf '{"snapshot":"%s","rpo_ms":%d,"rto_ms":%d,"events_lost":%s,"deliveries":%s,"rollback":true,"incompatible_rejected":true,"paused":true,"within_target":%s}\n' \
    "$snapshot" "$rpo" "$rto" "$lost" "$deliveries" "$within"
fi
