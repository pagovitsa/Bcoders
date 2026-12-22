#!/bin/bash
# Read-only candidate archive in Ubuntu with the same offline dependencies as CI.
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ $EUID != 0 && -f runtime/revision && -d runtime/node_modules ]]
sudo -n systemd-run --quiet --pipe --collect --wait \
  -p DynamicUser=yes -p PrivateNetwork=yes -p ProtectHome=yes \
  -p ProtectSystem=strict -p PrivateTmp=yes \
  -p TemporaryFileSystem="/run /var/lib /opt /etc/bcoders" \
  -p "BindReadOnlyPaths=$PWD:/source /opt/bcoders/node" \
  -p RuntimeMaxSec=180 -p TasksMax=64 -p MemoryMax=512M bash -euc '
  test ! -e /run/bc-db
  test ! -e /opt/bcoders/current
  python3 -ISB /source/experiments/strategy/recheck.py
  python3 -ISB /source/experiments/strategy/pilot/recheck.py
  mkdir -p /tmp/study/current/runtime
  cd /tmp/study
  bash /source/office/stage.sh /source/runtime "$PWD/office"
  cp /source/runtime/*.mjs /source/runtime/worker.py /source/runtime/policy.toml /source/runtime/revision /source/experiments/parallel/r09/roles.json current/runtime/
  ln -s /source/runtime/node_modules current/runtime/node_modules
  cp /source/experiments/strategy/routes.mjs .
  /opt/bcoders/node/bin/node routes.mjs --lab=lab_d043test
'
