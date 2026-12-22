#!/bin/bash
# Interactive owner session on the dedicated Production guest.
set -euo pipefail
[[ -t 0 && -t 1 && -t 2 && $(hostname) == bcoders-patch ]]
[[ $(systemd-detect-virt) == vmware && ! -e /etc/bcoders/patch-permit.json ]]
[[ $(timedatectl show -p NTPSynchronized --value) == yes ]]
for u in bc-core bc-db bc-pro.socket bc-egress.socket bc-patch.socket; do
  systemctl is-active --quiet "$u"
done
echo 'Bcoders Production · Το Codex των Windows μπορεί να παραμείνει ανοιχτό.'
rc=0
# Keep stdout on the owner's TTY throughout handoff.
bcoders handoff --installation-complete || rc=$?
report=$(bcoders doctor)
if [[ $rc == 2 ]] && python3 -I -c 'import json,sys; sys.exit(0 if "AUTH_REQUIRED" in json.load(sys.stdin)["ai"]["reasons"] else 1)' <<<"$report"; then
  echo 'Συνδέσου στην επίσημη σελίδα ChatGPT. Κράτησε τον κωδικό ιδιωτικό.'
  bcoders pro login
  bcoders pro check
elif [[ $rc != 0 ]]; then
  exit "$rc"
fi
echo 'Η σύνδεση ChatGPT Pro επαληθεύτηκε. Η ενεργοποίηση εργασιών είναι χωριστό βήμα.'
