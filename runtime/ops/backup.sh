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
sql(){ psql -XqAtw -v ON_ERROR_STOP=1 "$@"; }
core(){ sql -c 'SET ROLE "bc-core"' "$@"; }
snapshot_name(){
  local stamp=$1
  [[ $stamp =~ ^[0-9]{13}$ ]] || return 1
  date -u -d "@${stamp:0:10}.${stamp:10}" +%Y%m%dT%H%M%S%3NZ
}

# Verify the complete, known file set without following paths from a damaged manifest.
intact_snapshot() (
  cd "$1" || exit 1
  shopt -s dotglob
  local files=(applied complete migrations policy.toml) entries=(*) file stamp
  if [[ -f pro.toml ]]; then files+=(pro.toml); fi
  files+=(revision roles.json started state studio.dump)
  (( ${#entries[@]} == ${#files[@]} + 1 )) || exit 1
  for file in "${files[@]}" SHA256SUMS; do
    [[ -f $file && ! -L $file ]] || exit 1
  done
  read -r stamp <started || exit 1
  [[ $(snapshot_name "$stamp") == "$1" ]] || exit 1
  sha256sum -- "${files[@]}" | cmp -s - SHA256SUMS || exit 1
  pg_restore -l studio.dump >/dev/null
)
prune(){
  local snapshots=([0-9]*Z) i old keep=0 now modified
  (( ${#snapshots[@]} >= 3 )) || return 0
  now=$(date +%s)
  for ((i=${#snapshots[@]}-1;i>=0;i--)); do
    old=${snapshots[i]}
    [[ $old =~ ^[0-9]{8}T[0-9]{9}Z$ && -d $old && ! -L $old ]] || continue
    if (( keep >= 2 )); then
      modified=$(stat -c %Y "$old")
      (( now - modified > 86400 )) || continue
    fi
    # mountpoint returns 32 for a regular directory. Stop on inspection errors.
    if mountpoint -q "$old"; then continue; else test $? -eq 32; fi
    if ! intact_snapshot "$old"; then
      echo "BACKUP_UNVERIFIED snapshot=$old" >&2
      continue
    fi
    if (( keep < 2 )); then
      keep=$((keep+1))
      continue
    fi
    rm -- "$old"/*
    rmdir -- "$old"
  done
}

# Pruning does not need the database or free space for a working directory.
if [[ $1 == prune ]]; then prune; exit 0; fi
if [[ $1 == backup || $1 == scheduled ]]; then
  if [[ $1 == scheduled ]]; then
    paused=$(core -c 'SELECT paused FROM public.control')
    if [[ $paused == t ]]; then exit 0; fi
    [[ $paused == f ]]
  fi
  size=$(sql -c "SELECT pg_database_size('studio')")
  reserve=$((size * 2 + 2147483648))
  initial=$(df -B1 --output=avail . | tail -1)
  if (( initial <= reserve )); then
    echo "BACKUP_LOW_SPACE available=$initial reserve=$reserve" >&2
    prune
    available=$(df -B1 --output=avail . | tail -1)
    (( available > reserve )) || { echo 'Ανεπαρκής χώρος αντιγράφου.' >&2; exit 1; }
  fi
fi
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
validate(){
  /opt/bcoders/node/bin/node "$runtime/ops/check-schema.mjs" "$1" "$tmp/catalog"
}
if [[ $1 == backup || $1 == scheduled ]]; then
  mkdir "$tmp/save"
  cd "$tmp/save"
  cp "$runtime"/{policy.toml,roles.json,revision} .
  if [[ -f $runtime/pro/config.toml ]]; then cp "$runtime/pro/config.toml" pro.toml; fi
  cp "$runtime/catalog.sql" "$tmp/catalog.sql"
  # Export one snapshot to pg_dump and the state comparison. A second query after
  # the dump could already include a new task or receipt.
  sql <<'SQL'
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL ROLE "bc-core";
SELECT pg_export_snapshot() snap \gset
\setenv SHOT :snap
SELECT floor(extract(epoch FROM transaction_timestamp())*1000)::bigint \g started
SELECT hash||'  db/'||id FROM public.migrations ORDER BY id \g applied
SET LOCAL search_path=public;
\o ../catalog
\i ../catalog.sql
\o state
\i ../state.sql
\o
\! pg_dump -w --role=bc-core --no-owner --no-acl --lock-wait-timeout=5s -Fc --snapshot="$SHOT" -f studio.dump && touch complete
COMMIT;
SQL
  test -f complete
  validate applied
  cp applied migrations
  pg_restore -l studio.dump >/dev/null
  sha256sum -- * > ../checks
  mv ../checks SHA256SUMS
  started=$(<started)
  snapshot=$(snapshot_name "$started")
  test ! -e "$root/$snapshot"
  sync -f .
  cd ..
  mv -T save "$root/$snapshot"
  cd "$root"
  sync -f .
  [[ $(core -c "UPDATE public.control SET backup=to_timestamp($started/1000.0) RETURNING singleton") == t ]]
  if (( initial <= reserve )); then
    echo "BACKUP_SPACE_RECOVERED snapshot=$snapshot" >&2
  else
    prune
  fi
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
test -f complete
sha256sum --quiet -c SHA256SUMS
started=$(<started)
[[ $started =~ ^[0-9]{13}$ ]]
if sql -f "$runtime/ops/inventory.sql" > "$tmp/probe" 2>/dev/null; then
  mv "$tmp/probe" "$tmp/source"
fi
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
cmp applied "$tmp/schema"
core -c 'SET search_path=public' -f "$runtime/catalog.sql" > "$tmp/catalog"
validate "$tmp/schema"
core -f "$runtime/ops/restore-check.sql"
sql -f "$runtime/ops/inventory.sql" > "$tmp/restored"
deliveries=$(core -c 'SELECT count(*) FROM public.deliveries')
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
  if validate "$tmp/schema" 2>/dev/null; then exit 1; fi
fi
[[ $(core -c 'SELECT paused AND ai_paused FROM public.control') == t ]]
pg_ctl -D "$tmp/cluster" -m fast -w stop >/dev/null
if [[ $1 == standby ]]; then
  target="$root/standby-$snapshot"
  test ! -e "$target"
  mv -T "$tmp/cluster" "$target"
  printf '{"standby":"%s","paused":true,"deliveries":%s}\n' "$target" "$deliveries"
else
  python3 -I -B "$runtime/ops/recovery.py" "$tmp" "$snapshot" "$started" "$rto" "$deliveries"
fi
