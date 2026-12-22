#!/bin/bash
# Private lab only. Exercise the real shell wrapper on a PTY without a provider.
set -euo pipefail
test -f /run/p1-lab
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
export PATH="$dir:$PATH" record="$dir/calls"
cat > "$dir/mock" <<'END'
#!/bin/bash
case "${0##*/}" in
 hostname) echo bcoders-patch;;
 systemd-detect-virt) echo vmware;;
 timedatectl) echo yes;;
 systemctl) exit 0;;
 bcoders)
   echo "$*" >>"$record"
   case "$*" in
     'handoff --installation-complete') [[ -t 0 && -t 1 && -t 2 ]] || exit 1; exit 2;;
     doctor) echo '{"ai":{"reasons":["AUTH_REQUIRED"]}}';;
     'pro login'|'pro check') [[ -t 0 && -t 1 && -t 2 ]];;
     *) exit 1;;
   esac;;
 *) exit 1;;
esac
END
chmod +x "$dir/mock"
for name in bcoders hostname systemd-detect-virt timedatectl systemctl; do ln -s mock "$dir/$name"; done
script -qec 'bash ops/pro-login.sh' /dev/null </dev/null
diff -u <(printf '%s\n' 'handoff --installation-complete' doctor 'pro login' 'pro check') "$record"
if bash ops/pro-login.sh </dev/null;then exit 1;fi
echo 'PASS private Pro terminal'
