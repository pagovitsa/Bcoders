set -eu
project=$1
deps=$2
tooling=$3
root="$(cd "$(dirname "$0")" && pwd)"
cp -r "$root/../../offices/base" "$project"
mkdir "$project/app/studio"
cp "$root"/{petrol.ts,coral.ts,style.css,Studio.tsx} "$project/app/studio/"
sed -i 's/PROJECT_TITLE/Στούντιο επιλογών/' "$project/app/layout.tsx"
ln -s "$(realpath "$deps")" "$project/node_modules"
ln -s "$(realpath "$tooling")" "$root/../../offices/lab/node_modules"
cd "$project"
CI=1 NEXT_TELEMETRY_DISABLED=1 npm run build
node "$root/../../offices/lab/portable.mjs" 'Στούντιο επιλογών'
