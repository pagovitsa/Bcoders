#!/bin/bash
# Ubuntu only. Each project gets its own disposable filesystem, PID and network namespace.
set -euo pipefail
if ((EUID)); then
  cache=$(realpath -e "${1:?offline package cache}")
  pair=$(realpath -e "$(dirname "$0")")
  template=$(realpath -e "$pair/../template")
  for project in repair library; do
    sudo -n systemd-run --quiet --pipe --collect --wait \
      -p ProtectSystem=strict -p PrivateNetwork=yes -p ProtectHome=yes \
      -p TasksMax=450 -p CPUQuota=300% -p MemoryMax=5G -p RuntimeMaxSec=240 \
      -p 'TemporaryFileSystem=/run /var/lib /etc/bcoders /opt /tmp:size=3G,mode=1777' \
      -p "BindReadOnlyPaths=$pair:/study $template:/template $cache:/deps /opt/bcoders/node /opt/bcoders/python /opt/bcoders/browsers /opt/codex-chromium" \
      unshare --mount --pid --fork --mount-proc --kill-child bash /study/lab.sh internal "$project"
  done
  echo PASS
  exit 0
fi

[[ $BASHPID == 1 && $1 == internal && $(ip -o link show | wc -l) == 1 ]]
for path in /run /var/lib /opt /tmp; do
  [[ $(findmnt -no FSTYPE -M "$path") == tmpfs ]]
done
project=$2
case "$project" in
  repair) port=39141 ;;
  library) port=39142 ;;
  *) exit 2 ;;
esac
ip link set lo up
export PATH=/opt/bcoders/node/bin:/usr/sbin:/usr/bin:/bin
install -d -o bc-core -m700 /tmp/qa
install -d -o nobody -m700 /tmp/product /tmp/product/{app,lib}
cd /tmp/product
for file in package.json package-lock.json tsconfig.json next.config.mjs eslint.config.mjs; do
  [[ $(realpath -e "/template/$file") == "/template/$file" ]]
  install -m600 -o nobody "/template/$file" "$file"
done
for file in app/page.tsx app/layout.tsx app/style.css lib/domain.ts; do
  [[ $(realpath -e "/study/$project/$file") == "/study/$project/$file" ]]
  install -m600 -o nobody "/study/$project/$file" "$file"
done
app() {
  unshare -m --propagation private bash -ec '
    mount -t tmpfs tmpfs /study
    mount -t tmpfs tmpfs /template
    exec setpriv --no-new-privs --reuid nobody --regid nogroup --clear-groups \
      env -i HOME=/tmp/product PATH=/opt/bcoders/node/bin:/usr/bin:/bin \
      NEXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1 "$@"
  ' -- "$@"
}
app node /deps/npm/bin/npm-cli.js ci --cache=/deps --offline --no-audit --no-fund --ignore-scripts
[[ $(realpath -e /study/domain.test.mjs) == /study/domain.test.mjs ]]
setpriv --no-new-privs --reuid nobody --regid nogroup --clear-groups \
  env -i HOME=/tmp/product PATH=/opt/bcoders/node/bin:/usr/bin:/bin PROJECT="$project" \
  node --experimental-strip-types --test /study/domain.test.mjs
app node node_modules/eslint/bin/eslint.js app lib
app node node_modules/typescript/bin/tsc --noEmit
app node node_modules/next/dist/bin/next build --webpack
app node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$port" &
server=$!
cd /tmp/qa
base="http://127.0.0.1:$port"
for i in {1..100}; do
  kill -0 "$server"
  if curl -fsS --max-time 2 "$base/" >/dev/null 2>&1; then break; fi
  sleep .2
done
curl -fsS --max-time 5 "$base/" >/dev/null
runuser -u bc-core -- env HOME=/tmp/qa PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers \
  BASE="$base" python3 -IB /study/qa.py "$project"
kill -0 "$server"
echo "PASS pair $project"
# Exiting PID 1 terminates all remaining processes in this private namespace.
