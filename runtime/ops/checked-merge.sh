#!/bin/bash
# Trusted operator only. Isolated test jobs never receive the checkout.
set -euo pipefail
[[ $# == 5 ]]
target=refs/heads/r27/local-pro
base=$1
source=$2
candidate=$3
url=$4
ci=$5
# This harness accepts simulated CI and is therefore restricted to file transport.
[[ $url == "$PWD/fixture.git" && -f .fixture && ! -L fixture.git ]]
export GIT_ALLOW_PROTOCOL=file
[[ $(git remote get-url origin) == "$url" && $(git remote get-url --push --all origin) == "$url" ]]
remote(){ git ls-remote --exit-code origin "$target" | cut -f1; }
for sha in "$base" "$source" "$candidate"; do
 [[ $sha =~ ^[0-9a-f]{40}$ && $(git rev-parse "$sha^{commit}") == "$sha" ]]
done
git merge-base --is-ancestor "$base" "$candidate"
git merge-base --is-ancestor "$source" "$candidate"
[[ $candidate == "$source" || $(git show -s --format=%P "$candidate") == "$base $source" ]]
if [[ $(remote) == "$candidate" ]];then echo integrated;exit 0;fi
[[ $(remote) == "$base" && $(git rev-parse HEAD) == "$candidate" && -z $(git status --porcelain) ]]
git diff --check "$base" "$candidate"
tree=$(git rev-parse "$candidate^{tree}")
"$ci" "$candidate" "$tree"
[[ $(remote) == "$base" && $(git rev-parse HEAD) == "$candidate" && -z $(git status --porcelain) ]]
# Server verifies the advertised old object atomically. Reject unexpected
# advertisements in a pre-push check without replacing existing hooks.
hook=$(git rev-parse --git-path hooks/pre-push)
[[ ! -x $hook ]]
dir=$(mktemp -d)
trap 'rm -f "$dir/pre-push";rmdir "$dir"' EXIT
cat >"$dir/pre-push" <<'HOOK'
#!/bin/sh
read localref new ref old || exit 1
[ "$old" = "$BASE" ] && [ "$new" = "$NEW" ] && [ "$ref" = refs/heads/r27/local-pro ] || exit 1
if read extra;then exit 1;fi
HOOK
chmod 700 "$dir/pre-push"
BASE=$base NEW=$candidate git -c core.hooksPath="$dir" -c push.followTags=false push origin "$candidate:$target" || [[ $(remote) == "$candidate" ]]
[[ $(remote) == "$candidate" ]]
