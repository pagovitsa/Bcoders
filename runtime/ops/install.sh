#!/bin/bash
set -euo pipefail
umask 022
src=$1 base=$2 labs=$3 browser=$4
prefix=/opt/bcoders
rev=$(cat "$src/revision")
[[ "$rev" =~ ^[0-9a-f]{7,40}$ ]]
release="$prefix/releases/$rev"
if [[ -d "$prefix" && ! -f "$prefix/.owned" ]];then echo "Existing unrelated directory";exit 1;fi
install -d "$prefix" "$release" "$prefix/pg" "$prefix/browsers/chromium-1260" /etc/bcoders
mac=/etc/bcoders/installer
if [[ -L $prefix/current && ! -f $mac ]] && systemctl is-active --quiet bc-core; then
 echo "Current service has been handed off. Pause and stop before setup.";exit 1
fi
if [[ -L $prefix/current && $(readlink -f "$prefix/current") != "$release" ]] && systemctl is-active --quiet bc-core; then
 echo "Pause, back up and stop bc-core first";exit 1
fi
exec 8>/etc/bcoders/setup.lock
flock -n 8
if [[ -L $prefix/current && $(readlink -f "$prefix/current") != "$release" ]]; then
 systemctl stop bc-web.service bc-owner.service bc-watch.timer bc-backup.timer 2>/dev/null || true
fi
touch "$mac"

touch "$prefix/.owned"
for svc in bc-core bc-pg bc-web bc-pro bc-watch;do
 if ! id "$svc" >/dev/null 2>&1;then useradd --system --no-create-home --user-group --home-dir /var/lib/"$svc" --shell /usr/sbin/nologin "$svc";fi
 test "$(getent passwd "$svc" |cut -d: -f6-7)" = "/var/lib/$svc:/usr/sbin/nologin"
 install -d -o "$svc" -g "$svc" -m 0700 /var/lib/"$svc"
done
install -d -o bc-pro -g bc-pro -m 0700 /var/lib/bc-pro/codex
if [ ! -x "$prefix/pg/usr/lib/postgresql/16/bin/pg_ctl" ]; then
 (cd "$labs/pgpkg";sha256sum --quiet -c "$src/ops/pg.sha256";while read -r hash file;do dpkg-deb -x "$file" "$prefix/pg";done < "$src/ops/pg.sha256")
fi
if [ ! -f "$prefix/.dependencies" ]; then
 install -d "$prefix/node/bin" "$prefix/base" "$prefix/tools" "$prefix/python"
 install -m 0755 "$base/node/bin/node" "$prefix/node/bin/node"
 cp -a "$base/base/node_modules" "$prefix/base/"
 cp -a "$base/tools/node_modules" "$prefix/tools/"
 for pkg in playwright greenlet;do cp -a "$browser/lib/python3.12/site-packages/$pkg" "$prefix/python/";done
 chown -R root:root "$prefix/base" "$prefix/tools" "$prefix/python"
 chmod -R a+rX,go-w "$prefix/base" "$prefix/tools" "$prefix/python"
 ln -sfn /opt/codex-chromium "$prefix/browsers/chromium-1260/chrome-linux64"
 touch "$prefix/.dependencies"
fi
if [[ ! -e "$release/runtime" ]];then
 cp -a "$src" "$release/runtime"
 chown -R root:root "$release"
 chmod -R a+rX,go-w "$release"
fi
if [[ -e "$prefix/current" && $(readlink -f "$prefix/current") != "$release" && -e /var/lib/bc-core/live ]]; then
 echo "Use a paused upgrade for a running release";exit 1
fi
ln -sfn "$release" "$prefix/current"
cmp "$src/policy.toml" "$release/runtime/policy.toml"
if [[ -f "$src/pro/config.toml" ]];then
 dest=/var/lib/bc-pro/codex/config.toml
 if [[ -e "$dest" ]];then cmp "$src/pro/config.toml" "$dest";else install -m0644 "$src/pro/config.toml" "$dest";fi
fi
pgbin=$prefix/pg/usr/lib/postgresql/16/bin
export LD_LIBRARY_PATH=$prefix/pg/usr/lib/x86_64-linux-gnu
if [ ! -e /var/lib/bc-pg/db/PG_VERSION ];then
 runuser -u bc-pg -- "$pgbin/initdb" -D /var/lib/bc-pg/db --locale=C.UTF-8 --auth-local=peer --auth-host=reject --data-checksums >/dev/null
fi
install -m0644 "$src/ops/bc-db.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now bc-db.service
for i in {1..60};do if runuser -u bc-pg -- "$pgbin/pg_isready" -h /run/bc-db -p 55427 -d postgres -q;then break;fi;sleep .25;done
runuser -u bc-pg -- "$pgbin/psql" -X -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d postgres <<'SQL'
SELECT 'CREATE ROLE "bc-core" LOGIN' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='bc-core') \gexec
SELECT 'CREATE DATABASE studio OWNER "bc-core"' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname='studio') \gexec
REVOKE ALL ON DATABASE studio FROM PUBLIC;
SQL
bash "$src/ops/sockets.sh"
bash "$prefix/current/runtime/ops/activate.sh"
for unit in bc-core bc-db bc-web bc-pro.socket bc-egress.socket bc-backup.timer bc-watch.timer;do
 systemctl is-active --quiet "$unit"
 systemctl is-enabled --quiet "$unit"
done
test "$(readlink -f "$prefix/current")" = "$release"
(
 cd /tmp
 dbstate=$(runuser -u bc-pg -- "$pgbin/psql" -XAt -v ON_ERROR_STOP=1 -h /run/bc-db -p 55427 -d studio -c "SELECT paused,ai_paused,(SELECT count(*) FROM roles),(SELECT count(*) FROM migrations),(SELECT count(*) FROM deliveries),(SELECT count(*) FROM commands) FROM control")
 printf '%s %s %s\n' "$rev" "$(date -u +%FT%TZ)" "$dbstate" >> "$release/installations.log"
)
echo "Prepared $rev"
