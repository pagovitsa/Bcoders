#!/bin/bash
# Add the private HQ services to a provisioned, idle Ubuntu guest with verified R27 dependencies.
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID -eq 0 && $(hostname) == bcoders-hq ]]
rt=/opt/bcoders/current/runtime
dst=/opt/bcoders/office
# Pair two clean trees at one explicit, operator-approved revision.
pin=${1:-}
[[ $(git rev-parse HEAD) == "$pin" ]]
changes=$(git status --porcelain --untracked-files=all -- . ../runtime)
[[ -z $changes ]]
bash check-pair.sh "$rt" "$pin"
git ls-files -z --full-name ../runtime | while IFS= read -r -d '' file; do
    cmp "../$file" "$rt/${file#runtime/}"
done
test -r /etc/bcoders/monitor/viewer
test -r /etc/bcoders/monitor/passwd
test -d /opt/bcoders/monitor/core
test -f /opt/bcoders/monitor/vendor/pako/lib/zlib/inflate.js
/usr/bin/python3 -I -c 'import aiohttp'
if systemctl is-active --quiet bc-manager.service; then
    echo 'Active manager. Drain and stop bc-manager.socket and bc-manager.service before replacing code.' >&2
    exit 1
fi
install -d -m755 /etc/systemd/system/{bc-pro@.service.d,bc-db.service.d}
bash stage.sh "$rt" "$dst"
install -m644 clock/clock.conf /etc/systemd/system/bc-db.service.d/clock.conf
install -m644 bc-manager.* qa/bc-* gateway/bc-* /etc/systemd/system/
cmd=$(sed -n 's|/opt/bcoders/current/runtime/pro/gate.mjs|/opt/bcoders/office/pro/gate.mjs|p' /etc/systemd/system/bc-pro@.service)
[[ "$cmd" == ExecStart=* && "$cmd" != *$'\n'* ]]
printf '[Service]\nExecStart=\n%s\n' "$cmd" >/etc/systemd/system/bc-pro@.service.d/office.conf
systemctl daemon-reload
systemd-analyze verify bc-office-http.service bc-manager.service bc-db.service
systemctl enable --now bc-office-qa.socket bc-manager.socket bc-manager.service bc-office-http.socket bc-office-http.service
bash desktop/install.sh
echo 'Use the separate manager.mjs --import operation only for the existing verified archive.'
