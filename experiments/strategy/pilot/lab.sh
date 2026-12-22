#!/bin/bash
# Ubuntu: bash lab.sh CACHE repair|library CANDIDATE_DIR AXE_MIN_JS
# One disposable mount/PID/network namespace per run. Only stage results go to stdout.
set -euo pipefail
if ((EUID)); then
  [[ $# == 4 && ( $2 == repair || $2 == library ) && ! -L $3 ]]
  cache=$(realpath -e -- "$1")
  candidate=$(realpath -e -- "$3")
  axe=$(realpath -e -- "$4")
  pilot=$(realpath -e -- "$(dirname "$0")")
  pair=$(realpath -e -- "$pilot/../../../fullstack/pair")
  template=$(realpath -e -- "$pair/../template")
  for path in "$pilot" "$pair" "$template" "$cache" "$candidate" "$axe"; do
    [[ $path =~ ^/[a-zA-Z0-9._/-]+$ ]]
  done
  [[ -f $axe && -d $candidate && -f $cache/npm/bin/npm-cli.js ]]
  exec sudo -n systemd-run --quiet --pipe --collect --wait \
    -p ProtectSystem=strict -p PrivateNetwork=yes -p ProtectHome=yes \
    -p TasksMax=450 -p CPUQuota=300% -p MemoryMax=5G -p RuntimeMaxSec=240 \
    -p 'TemporaryFileSystem=/run /var/lib /etc/bcoders /opt /tmp:size=3G,mode=1777' \
    -p "BindReadOnlyPaths=$pilot:/pilot $pair:/pair $template:/template $candidate:/candidate $cache:/deps $axe:/axe.min.js /opt/bcoders/node /opt/bcoders/python /opt/bcoders/browsers /opt/codex-chromium" \
    unshare --mount --pid --fork --mount-proc --kill-child bash /pilot/lab.sh internal "$2"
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
for file in app/page.tsx app/layout.tsx app/style.css; do
  [[ -f /candidate/$file && $(realpath -e "/candidate/$file") == "/candidate/$file" ]]
  install -m600 -o nobody "/candidate/$file" "$file"
done
install -m600 -o nobody "/pair/$project/lib/domain.ts" lib/domain.ts
install -m600 -o nobody "/pair/$project/app/page.tsx" app/original.tsx
install -m600 -o nobody "/pair/$project/app/style.css" app/original.css
for file in /pair/domain.test.mjs /pair/qa.py /pilot/qa.py; do
  [[ -f $file && $(realpath -e "$file") == "$file" ]]
done
install -m444 /pair/domain.test.mjs /tmp/domain.test.mjs

app() {
  unshare -m --propagation private bash -ec '
    for path in /pilot /pair /template /candidate; do mount -t tmpfs tmpfs "$path"; done
    exec setpriv --no-new-privs --reuid nobody --regid nogroup --clear-groups \
      env -i HOME=/tmp/product PATH=/opt/bcoders/node/bin:/usr/bin:/bin \
      NEXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1 "$@"
  ' -- "$@"
}
qa() {
  runuser -u bc-core -- env -i HOME=/tmp/qa PATH=/usr/bin:/bin \
    PLAYWRIGHT_BROWSERS_PATH=/opt/bcoders/browsers BASE="$base" "$@"
}
ready() {
  for i in {1..100}; do
    kill -0 "$server" || return 1
    if qa curl -fsS --max-time 2 "$base/" >/dev/null 2>&1; then return 0; fi
    sleep .2
  done
  return 1
}
pair_qa() {
  qa python3 -IB /pair/qa.py "$project" | sed '/^PREVIEW /d'
}
accessibility() {
  qa python3 -IB - "$project" <<'PY'
import os
import sys
sys.path.insert(0, "/opt/bcoders/python")
from playwright.sync_api import expect, sync_playwright

base = os.environ["BASE"]
repair = sys.argv[1] == "repair"
failures = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", chromium_sandbox=True)
    for width in (320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 780}, service_workers="block")
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/") else route.abort())
        page.set_default_timeout(5000)
        assert page.goto(base).ok
        expect(page.locator("main[data-ready=true]")).to_be_visible()
        page.add_script_tag(path="/axe.min.js")
        for state in ("empty", "populated"):
            if state == "populated":
                page.locator("#device" if repair else "#title").fill("Δείγμα")
                if repair:
                    page.locator("#tech").fill("Άννα")
                page.locator("#add").click()
                expect(page.get_by_test_id("job-1" if repair else "book-1")).to_be_visible()
            result = page.evaluate("""async () => {
                const r = await axe.run(document, {runOnly: {type: 'tag',
                    values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
                return {violations: r.violations.map(v => v.id),
                        contrast: r.passes.some(v => v.id === 'color-contrast'),
                        incomplete: r.incomplete.map(v => v.id)};
            }""")
            print("axe", width, state, result)
            if result["violations"] or not result["contrast"]:
                failures.append((width, state))
        page.close()
    browser.close()
assert not failures, failures
PY
}

# Keep independent results even after a failure. A missing stage cannot count as success.
declare -A status
check() {
  local stage=$1
  shift
  if "$@" >&2; then status[$stage]=PASS; else status[$stage]=FAIL; fi
  echo "D043 $project $stage ${status[$stage]}"
}
finish() {
  local stage result=PASS
  if (( $1 )); then result=FAIL; fi
  for stage in deps domain lint types strict build server pair pilot axe; do
    if [[ -z ${status[$stage]:-} ]]; then echo "D043 $project $stage SKIP"; fi
    if [[ ${status[$stage]:-} != PASS ]]; then result=FAIL; fi
  done
  echo "D043 $project overall $result"
  [[ $result == PASS ]] || exit 1
}
trap 'finish "$?"' EXIT
check deps app node /deps/npm/bin/npm-cli.js ci --cache=/deps --offline --no-audit --no-fund --ignore-scripts
[[ ${status[deps]} == PASS ]]
check domain app env PROJECT="$project" node --experimental-strip-types --test /tmp/domain.test.mjs
check lint app node node_modules/eslint/bin/eslint.js app lib
check types app node node_modules/typescript/bin/tsc --noEmit
check strict app node node_modules/typescript/bin/tsc --noEmit --strict --noUncheckedIndexedAccess --exactOptionalPropertyTypes
check build app node node_modules/next/dist/bin/next build --webpack
[[ ${status[build]} == PASS ]]
app node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$port" >&2 &
server=$!
cd /tmp/qa
base="http://127.0.0.1:$port"
check server ready
[[ ${status[server]} == PASS ]]
check pair pair_qa
check pilot qa python3 -IB /pilot/qa.py "$project"
check axe accessibility
kill -0 "$server"
# Exiting PID 1 terminates all remaining processes in this private namespace.
