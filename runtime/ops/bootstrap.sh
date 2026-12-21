#!/bin/bash
# Called as the existing unprivileged VM operator. Only system-owned files are provisioned as root.
set -euo pipefail
umask 022
src=$(cd "$(dirname "$0")/.." && pwd)
cd "$src"
base="$HOME/work/bcoders/r02"
labs="$HOME/work/bcoders/r27"
export PATH="$base/node/bin:$PATH"
test "$(node -v)" = v24.24.0
test "$(dpkg --print-architecture)" = amd64
test -x /opt/codex-chromium/chrome
test -x "$HOME/browser/bin/python"
node -e 'const b=require(process.argv[1]+"/next/package.json");if(b.version!=="16.5.3")process.exit(1)' "$base/base/node_modules"
mkdir -p "$labs/pgpkg"
(
 cd "$labs/pgpkg"
 if ! sha256sum --quiet -c "$src/ops/pg.sha256" 2>/dev/null;then
    apt-get download postgresql-16=16.16-0ubuntu0.24.04.1 postgresql-client-16=16.16-0ubuntu0.24.04.1 libpq5=16.16-0ubuntu0.24.04.1
 fi
 sha256sum --quiet -c "$src/ops/pg.sha256"
)
test -s "$src/revision"
python3 -B -c "import ast,pathlib; [ast.parse(f.read_bytes()) for f in pathlib.Path('.').rglob('*.py') if 'node_modules' not in f.parts]"
for f in *.mjs pro/*.mjs tests/*.mjs; do node --check "$f"; done
for f in setup ops/bcoders ops/*.sh; do bash -n "$f"; done
npm ci --ignore-scripts --no-audit --no-fund --prefer-offline
bash ops/view.sh
sudo -n /bin/bash "$src/ops/install.sh" "$src" "$base" "$labs" "$HOME/browser"
