"""Read the same status as the owner CLI. Export only a small, fixed display schema."""
import json
import subprocess
import time
from pathlib import Path

OUT = Path("/run/bc-view-data/status.json")


def read(*args):
    data = subprocess.check_output(
        ["/opt/bcoders/node/bin/node", "cli.mjs", *args],
        cwd="/opt/bcoders/current/runtime", env={"PATH": "/opt/bcoders/node/bin:/usr/bin:/bin"}, timeout=6,
        stderr=subprocess.DEVNULL,
    )
    return json.loads(data)


def snapshot():
    state, pilot = read("status"), read("pilot", "status")
    ai, metrics = state["ai"], state["metrics"]
    smoke = (pilot.get("smoke") or {}).get("project")
    job = next((j for j in state["jobs"] if j["id"] == smoke), {})
    return {
        "at": time.time(),
        "healthy": state["healthy"] is True,
        "paused": state["paused"] is True,
        "pro": state["profile"] == "local-pro",
        "remaining": ai.get("remaining") if type(ai.get("remaining")) is int else None,
        "reconcile": "RECONCILE" in ai.get("reasons", []),
        "allowed": ai.get("allowed") is True,
        "workers": int(metrics["workers"]),
        "delivered": int(metrics["deliveriesToday"]),
        "generation": int(job.get("generation", 0)),
        "job": job.get("status") if job.get("status") in ("held", "running", "done", "queued", "failed") else None,
        "measuring": bool(pilot.get("started")) and not pilot.get("closed"),
    }


if __name__ == "__main__":
    while True:
        try:
            temp = OUT.with_suffix(".tmp")
            temp.write_text(json.dumps(snapshot()), encoding="utf-8")
            temp.replace(OUT)
        except (OSError, ValueError, TypeError, KeyError, subprocess.SubprocessError):
            pass  # The display marks stale data independently.
        time.sleep(12)
