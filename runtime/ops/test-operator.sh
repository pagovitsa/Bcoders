#!/bin/bash
# Only inside private-lab.sh, immediately after lease-lab has left one cancelled attempt.
set -euo pipefail
db=${1:?}
[[ $EUID == 0 && $db =~ ^lab_hq[0-9]{10}$ && -f /run/p1-lab && ! -e /run/bc-pro.sock ]]
for path in /run /var/lib /opt; do
  [[ $(findmnt -no FSTYPE -M "$path") == tmpfs ]]
done
pg(){
  runuser -u bc-pg -- env -i PATH=/opt/bcoders/pg/usr/lib/postgresql/16/bin:/usr/bin:/bin \
    LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu \
    psql -XqAt -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d "$1" -c "$2"
}
[[ $(pg postgres 'SHOW data_directory') == /var/lib/bc-pg/db ]]
[[ $(pg postgres "SELECT count(*) FROM pg_database WHERE datname='studio'") == 0 ]]
[[ $(pg "$db" "SELECT count(*) FROM control WHERE paused AND active_ai IS NOT NULL AND ai->'reasons' ? 'RECONCILE'") == 1 ]]
pg postgres "ALTER DATABASE $db RENAME TO studio"
trap 'pg postgres "ALTER DATABASE studio RENAME TO $db"' EXIT
cli=(/usr/bin/env -i PATH=/usr/bin:/bin /opt/bcoders/node/bin/node /opt/bcoders/office/reconcile.mjs)
deny(){
  local reason=$1 output
  shift
  if output=$("$@" 2>&1); then echo "Unexpected operator success" >&2; exit 1; fi
  [[ $output == *"$reason"* ]]
}
deny 'operator only' runuser -u bc-core -- "${cli[@]}" list
row=$("${cli[@]}" list)
read -r id lease version < <(python3 -IB -c 'import json,sys
item,=json.load(sys.stdin)
assert item["status"]=="RECONCILE"
print(item["id"],item["lease"],item["version"])' <<<"$row")
args=("$id" "$lease" "$version" archive 'orphan ruled out in private lab')
lock=/var/lib/bc-pro/cli.lock
runuser -u bc-pro -- install -m600 /dev/null "$lock"
flock -xn "$lock" true
(
  flock -xn 9
  deny 'Keep the slot blocked' "${cli[@]}" apply "${args[@]}"
) 9<"$lock"
[[ $("${cli[@]}" list) == "$row" ]]
preview=$("${cli[@]}" preview "${args[@]}")
python3 -IB -c 'import json,sys
d=json.load(sys.stdin)
assert d["release"] and not d["retry"] and d["proof"]=="flock+inactive-group"' <<<"$preview"
[[ $("${cli[@]}" list) == "$row" ]]
[[ $("${cli[@]}" apply "${args[@]}") == '"resolved"' ]]
[[ $("${cli[@]}" apply "${args[@]}") == '"already resolved"' ]]
[[ $("${cli[@]}" list) == '[]' ]]
[[ $(pg studio "SELECT count(*) FROM control WHERE paused AND active_ai IS NULL AND ai->>'allowed'='false'") == 1 ]]
[[ $(pg studio "SELECT count(*) FROM office_records WHERE job='$id' AND kind='resolved'") == 1 ]]
echo "PASS root CLI, privilege drop, denied bc-core, real competing flock, preview, apply, replay and pause preserved"
