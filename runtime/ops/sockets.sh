#!/bin/bash
set -euo pipefail
cd /etc/systemd/system
for role in product resilience author build qa review;do
 cat > "bc-$role.socket" <<EOF
[Unit]
Description=Bcoders $role private input
[Socket]
ListenStream=/run/bc-$role.sock
SocketUser=bc-core
SocketMode=0600
Accept=yes
MaxConnections=3
RemoveOnStop=yes
[Install]
WantedBy=sockets.target
EOF
 repo=/opt/bcoders/current/runtime
 extra=""
 case "$role" in
  author) extra="BindReadOnlyPaths=$repo/hotel:/opt/task/hotel -$repo/booking:/opt/task/booking";;
  build) extra="BindReadOnlyPaths=$repo/template:/opt/task/template $repo/portable.mjs:/opt/task/portable.mjs -$repo/booking/server.mjs:/opt/task/booking/server.mjs";;
  review) extra="BindReadOnlyPaths=$repo/template:/opt/task/template";;
  qa) extra="BindReadOnlyPaths=$repo/qa:/opt/task/qa -$repo/booking/server.mjs:/opt/task/booking/server.mjs";;
 esac

 cat > "bc-$role@.service" <<EOF
[Unit]
Description=Bcoders $role isolated executor
[Service]
DynamicUser=yes
PrivateNetwork=yes
PrivateTmp=yes
PrivateDevices=yes
PrivateIPC=yes
ProtectHome=yes
ProtectSystem=strict
ProtectProc=invisible
ProtectControlGroups=true
ProtectKernelTunables=true
NoNewPrivileges=yes
RestrictSUIDSGID=yes
InaccessiblePaths=/var/lib /var/log /etc/bcoders
TemporaryFileSystem=/run:ro /opt:ro
BindReadOnlyPaths=$repo/worker.py:/opt/task/worker.py /opt/bcoders/node /opt/bcoders/python /opt/bcoders/base /opt/bcoders/tools /opt/bcoders/browsers /opt/codex-chromium
$extra
TemporaryFileSystem=/tmp:rw,size=700M,mode=1777
UMask=0077
MemoryMax=1500M
CPUQuota=160%
TasksMax=256
RuntimeMaxSec=170
KillMode=control-group
StandardInput=socket
StandardOutput=socket
StandardError=journal
Environment=PATH=/opt/bcoders/node/bin:/usr/bin:/bin
Environment=HOME=/tmp
Environment=PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers
Environment=PYTHONPATH=/opt/bcoders/python
Environment=TOOL_NODE_MODULES=/opt/bcoders/tools/node_modules
Environment=NEXT_TELEMETRY_DISABLED=1
WorkingDirectory=/tmp
ExecStart=/usr/bin/python3 -B /opt/task/worker.py $role
EOF
done
systemctl daemon-reload
for role in product resilience author build qa review;do systemctl enable --now "bc-$role.socket";done
