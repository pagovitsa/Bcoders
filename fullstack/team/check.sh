#!/bin/bash
set -euo pipefail
if [[ ${1:-} != internal ]];then
 exec sudo -n systemd-run --quiet --pipe --collect --wait -p DynamicUser=yes -p PrivateNetwork=yes -p PrivateTmp=yes -p ProtectSystem=strict -p ProtectHome=yes -p TemporaryFileSystem="/run /var/lib /opt" -p "BindReadOnlyPaths=$PWD:/source" -p RuntimeMaxSec=60 -p MemoryMax=256M -p TasksMax=32 bash /source/fullstack/team/check.sh internal
fi
cd /source/fullstack/team
python3 -IB test_catalog.py
python3 -IB test_schedule.py
python3 -IB test_probes.py
python3 -IB test_owner_memory.py
python3 -IB test_portfolio.py
python3 -IB test_cancellation_checks.py
python3 -IB test_evidence.py
python3 -IB test_briefing.py
python3 -IB test_receipts.py
python3 -IB test_axes.py -v
python3 -IB test_exam_cases.py
python3 -IB test_exams.py
python3 -IB test_screen_snapshot.py
python3 -IB test_pair_reviews.py
python3 -IB test_exam_pause.py
python3 -IB test_accept8.py
