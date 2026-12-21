#!/bin/bash
set -euo pipefail
case $1 in queue|learn|outage|time) ;; *) exit 64;; esac
cd /opt/bcoders/current/runtime
lab=lab_$(openssl rand -hex 7)
pg(){ sudo -n -u bc-pg env LD_LIBRARY_PATH=/opt/bcoders/pg/usr/lib/x86_64-linux-gnu /opt/bcoders/pg/usr/lib/postgresql/16/bin/psql -XqAt -h /run/bc-db -p 55427 -d postgres -v ON_ERROR_STOP=1 -c "$1"; }
node(){ sudo -n -u bc-core /opt/bcoders/node/bin/node "$@"; }
pg "CREATE DATABASE $lab OWNER \"bc-core\""
trap 'pg "DROP DATABASE $lab"' EXIT
node cli.mjs init-lab --lab="$lab" >/dev/null
if [[ $1 == outage ]];then
  sudo -n unshare --mount --propagation private /bin/bash -s -- "$lab" <<'LAB'
set -eu
mount -t tmpfs -o size=1M,mode=0755 tmpfs /etc/bcoders
touch /etc/bcoders/installer
exec runuser -u bc-core -- /opt/bcoders/node/bin/node tests/outage.mjs --lab="$1"
LAB
else
  node tests/"$1".mjs --lab="$lab"
fi
