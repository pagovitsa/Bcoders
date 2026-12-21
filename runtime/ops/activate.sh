#!/bin/bash
set -euo pipefail
cd /opt/bcoders/current/runtime
if ! test -s /var/lib/bc-web/key;then
 runuser -u bc-web -- /bin/sh -c 'umask 077; openssl rand -hex 32 > /var/lib/bc-web/key'
fi
runuser -u bc-pro -- touch /var/lib/bc-pro/cli.lock
chmod 0600 /var/lib/bc-pro/cli.lock
for unit in bc-egress.socket bc-egress@.service bc-pro.socket bc-pro@.service bc-owner.socket bc-owner.service bc-core.service bc-web.service;do
 install -m0644 "ops/$unit" /etc/systemd/system/
done
for unit in bc-watch.service bc-watch.timer bc-backup.service bc-backup.timer;do
 if [[ -f ops/$unit ]];then install -m0644 "ops/$unit" /etc/systemd/system/;fi
done
if [[ -f ops/bcoders ]];then install -m0755 ops/bcoders /usr/local/bin/bcoders;fi
systemctl daemon-reload
runuser -u bc-core -- /opt/bcoders/node/bin/node --input-type=module -e 'import {migrate,close} from "./db.mjs";await migrate();await close()'
systemctl enable --now bc-egress.socket bc-pro.socket bc-owner.socket bc-core.service bc-web.service
for unit in bc-backup.timer bc-watch.timer;do
 if [[ -f ops/$unit ]];then systemctl enable --now "$unit";fi
done
