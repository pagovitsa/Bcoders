#!/bin/bash
set -euo pipefail
gate=$(realpath "$(dirname "$0")/checked-merge.sh")
dir=$(mktemp -d)
trap 'rm -rf -- "$dir"' EXIT
cd "$dir"
export HOME=$dir GIT_CONFIG_NOSYSTEM=1 GIT_ALLOW_PROTOCOL=file
git init -qb r27/local-pro
git config user.name test
git config user.email test@example.invalid
touch .fixture
echo base >a
git add . && git commit -qm base
b=$(git rev-parse HEAD)
url=$PWD/fixture.git
git init -q --bare "$url"
git remote add origin "$url"
git push -q origin HEAD
echo fixture.git/ >>.git/info/exclude
echo candidate >a
git commit -qam candidate
c=$(git rev-parse HEAD)
gate(){ bash "$gate" "$b" "$c" "$c" "$@"; }
unchanged(){ [[ $(git --git-dir="$url" rev-parse refs/heads/r27/local-pro) == "$b" ]]; }
if gate "$url" /bin/false;then exit 1;fi
unchanged
if gate "$url" /missing-vm;then exit 1;fi
unchanged
if gate file:///wrong /bin/true;then exit 1;fi
unchanged
other=$(echo alternate |git commit-tree "$b^{tree}" -p "$b")
echo '#!/bin/sh' >.git/move
echo "git push -q origin $other:refs/heads/r27/local-pro" >>.git/move
chmod +x .git/move
if gate "$url" .git/move;then exit 1;fi
[[ $(git --git-dir="$url" rev-parse refs/heads/r27/local-pro) == "$other" ]]
b=$other
echo conflict >a
git add a
conflict=$(echo conflict|git commit-tree "$(git write-tree)" -p "$b")
if git merge-tree --write-tree "$conflict" "$c";then exit 1;fi
unchanged
git restore --source=HEAD --staged --worktree a
git merge -qm integrate "$b"
m=$(git rev-parse HEAD)
bash "$gate" "$b" "$m" "$m" "$url" /bin/true
bash "$gate" "$b" "$m" "$m" "$url" /bin/false
[[ $(git --git-dir="$url" rev-parse refs/heads/r27/local-pro) == "$m" ]]
echo PASS
