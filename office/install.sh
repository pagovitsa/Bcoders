#!/bin/bash
# Add the private HQ services to a provisioned, idle Ubuntu guest with verified R27 dependencies.
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID -eq 0 && $(hostname) == bcoders-hq ]]
rt=/opt/bcoders/current/runtime
dst=/opt/bcoders/office
[[ $(<"$rt/revision") == 394e6595ba19d3377d36365f5fba7480d71d5765 ]]
test -r /etc/bcoders/monitor/viewer
test -r /etc/bcoders/monitor/passwd
test -d /opt/bcoders/monitor/core
test -f /opt/bcoders/monitor/vendor/pako/lib/zlib/inflate.js
/usr/bin/python3 -I -c 'import aiohttp'
if systemctl is-active --quiet bc-manager.service; then
    echo 'Active manager. Drain and stop bc-manager.socket and bc-manager.service before replacing code.' >&2
    exit 1
fi
install -d -m755 "$dst" "$dst"/{pro,qa,ui,gateway,clock} /etc/systemd/system/{bc-pro@.service.d,bc-db.service.d}
install -m644 "$rt"/pro/{protocol,runner,egress}.mjs "$rt"/pro/config.toml "$dst/pro/"
install -m644 ../runtime/pro/policy.mjs "$dst/pro/"
install -m644 pro/{gate,turn,office,office.test}.mjs "$dst/pro/"
install -m644 qa/worker.py "$dst/qa/"
install -m644 ui/* "$dst/ui/"
install -m644 gateway/* "$dst/gateway/"
install -m644 {manager,quality,company,procedures,selection,selection.test,operations,lab,mutations,mutations.test,evidence,panel,panel.test,insights,insights.test,probe,probe.test,probe-lab,development,development.test,study-fixture,evolution,evolution-lab,recall,recall.test}.mjs studies.json schema.sql registry.json intake.test.py "$dst/"
install -m644 clock/check.py "$dst/clock/"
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
