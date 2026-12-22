#!/bin/bash
# Run in a fresh copy on HQ, using the existing immutable Node and Chromium bases.
set -euo pipefail
export LC_ALL=C.UTF-8
root=$(pwd)
mkdir runs
for triple in A1 B1 C1 D1 B2 C2 A2 D2 A3 B3 C3 D3; do
  n=0
  jobs=()
  for case in a b c; do
    id="$triple$case"
    sudo systemd-run --pipe --collect --wait --quiet -p DynamicUser=yes -p PrivateNetwork=true -p PrivateTmp=true -p ProtectHome=true -p NoNewPrivileges=true -p ProtectSystem=strict -p MemoryMax=2400M -p TasksMax=300 -p CPUQuota=200% -p RuntimeMaxSec=160 -E LANG=C.UTF-8 -E PYTHONPATH=/opt/bcoders/python -E PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers -p AllowedCPUs=$((2*n)),$((2*n+1)) -p BindReadOnlyPaths="$root:/study" bash /study/run.sh "$id" >"runs/$id.json" 2>"runs/$id.log" &
    jobs+=($!)
    n=$((n+1))
  done
  for job in "${jobs[@]}"; do wait "$job"; done
done
