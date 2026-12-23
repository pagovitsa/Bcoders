#!/bin/bash
# Same source layout for the isolated lab and the paired installer. No service changes.
set -euo pipefail
rt=$(realpath "$1")
dst=$(realpath -m "$2")
cd "$(dirname "$0")"
install -d -m755 "$dst" "$dst"/{pro,qa,ui,gateway,clock}
install -m644 "$rt"/pro/{protocol,runner,egress}.mjs "$rt"/pro/config.toml "$dst/pro/"
install -m644 "$rt"/pro/policy.mjs "$dst/pro/"
install -m644 pro/{gate,turn,office,office.test,role,role.test,role-client,exam,exam.test,assessment,isolated}.mjs "$dst/pro/"
install -m644 qa/worker.py "$dst/qa/"
install -m644 ui/* "$dst/ui/"
install -m644 gateway/* "$dst/gateway/"
install -m644 pro/exam-roster.json "$dst/pro/"
install -d -m755 "$dst/autotest"
install -m644 autotest/{index,review,sandbox,verify}.mjs "$dst/autotest/"
install -m644 {manager,quality,company,procedures,selection,selection.test,operations,reconcile,operator-lock,operator-lock.test,lease-counterexample,lab,lab-db,lease-lab,mutations,mutations.test,evidence,panel,panel.test,insights,insights.test,probe,probe.test,probe-lab,development,development.test,study-fixture,evolution,evolution-lab,recall,recall.test}.mjs studies.json schema.sql registry.json intake.test.py "$dst/"
install -m644 clock/check.py "$dst/clock/"
