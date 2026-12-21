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
node tests/"$1".mjs --lab="$lab"
