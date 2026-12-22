#!/bin/bash
# RV-05 runs only inside test-upgrade.sh's disposable mount namespace.
[[ ${BASH_SOURCE[0]} != "$0" && $PWD == /var/lib/bc-pg && $(findmnt -no FSTYPE -M "$PWD") == tmpfs ]] || exit 64
[[ $(sql -c 'SHOW data_directory') == /var/lib/bc-pg/fixture ]] || exit 64
(
  mount -t tmpfs -o mode=0700,uid="$(id -u bc-pg)",size=3G tmpfs "$PWD/backups"
  trap 'umount "$PWD/backups"' EXIT
  paused=$(core -c 'SELECT paused FROM control')
  core -c 'UPDATE control SET paused=false'
  for i in {1..4}; do backup backup >/dev/null; done
  snapshots=(backups/[0-9]*Z)
  [[ ${#snapshots[@]} == 4 ]]
  backup standby >/dev/null
  clone=(backups/standby-*)
  bad=${snapshots[3]}
  printf x >> "$bad/studio.dump"
  ln -s "${snapshots[2]##*/}" backups/20990101T000000000Z
  cp -a "${snapshots[2]}" backups/20980101T000000000Z
  touch -d '25 hours ago' "${snapshots[@]}" "$clone"
  before=$(core -c 'SELECT backup FROM control')
  # Shrink only the separate synthetic disk. Do not allocate gigabytes of RAM.
  mount -o remount,size=128M "$PWD/backups"
  if backup scheduled >out 2>fault; then exit 1; fi
  cat fault
  [[ ! -e ${snapshots[0]} ]] || { echo 'RV-05 failed: low space prevented expired snapshot cleanup' >&2; exit 1; }
  grep -q BACKUP_LOW_SPACE fault
  if grep -q BACKUP_SPACE_RECOVERED fault; then exit 1; fi
  [[ $(core -c 'SELECT backup FROM control') == "$before" && ! -s out ]]
  [[ -s $clone/PG_VERSION && -L backups/20990101T000000000Z && -f $bad/studio.dump ]]
  unlink backups/20990101T000000000Z
  mount -o remount,size=3G "$PWD/backups"
  for folder in "${snapshots[1]}" "${snapshots[2]}"; do
    [[ -d $folder ]] || { echo 'RV-05 failed: duplicate counted as a distinct snapshot' >&2; exit 1; }
    backup restore-test "${folder##*/}" >/dev/null
  done
  mv backups/20980101T000000000Z backups/misnamed
  backup scheduled >/dev/null
  [[ $(core -c 'SELECT backup FROM control') != "$before" ]]
  backup restore-test >/dev/null
  # Even without a source database the operator can reclaim expired backups.
  backup backup >/dev/null
  backup backup >/dev/null
  snapshots=(backups/[0-9]*Z)
  touch -d '25 hours ago' "${snapshots[-3]}"
  sql -d postgres -c 'ALTER DATABASE studio RENAME TO unavailable'
  (
    flock -n 8
    if backup prune 2>fault; then exit 1; else test $? -eq 75; fi
  ) 8>backups/.lock
  mount --bind "${snapshots[-3]}" "${snapshots[-3]}"
  backup prune
  [[ -f ${snapshots[-3]}/studio.dump ]]
  umount "${snapshots[-3]}"
  backup prune
  [[ ! -e ${snapshots[-3]} && -s $clone/PG_VERSION && -f $bad/studio.dump ]]
  sql -d postgres -c 'ALTER DATABASE unavailable RENAME TO studio'
  # With a smaller deficit, the freed space must suffice in the same attempt.
  backup backup >/dev/null
  snapshots=(backups/[0-9]*Z)
  expired=${snapshots[-3]}
  touch -d '25 hours ago' "$expired"
  size=$(sql -c "SELECT pg_database_size('studio')")
  used=$(df -B1 --output=used backups | tail -1)
  reclaim=$(du -s -B1 "$expired" | cut -f1)
  mount -o remount,size=$((used + 2*size + 2147483648 - reclaim/2)) "$PWD/backups"
  before=$(core -c 'SELECT backup FROM control')
  backup scheduled >out 2>fault
  grep -q BACKUP_LOW_SPACE fault
  grep -q BACKUP_SPACE_RECOVERED fault
  cat fault
  [[ ! -e $expired && -s out && $(core -c 'SELECT backup FROM control') != "$before" ]]
  backup restore-test >/dev/null
  core -c "UPDATE control SET paused='$paused'"
  echo 'RV-05 · OK'
)
