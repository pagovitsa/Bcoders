#!/bin/bash
set -euo pipefail
[[ $EUID != 0 && $# == 2 ]]
umask 077
exec python3 -IB "$(dirname "$0")/run.py" "$@"
