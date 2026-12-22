"""Read the same status as the owner CLI. Export only a small, fixed display schema."""
import json
import base64
import hashlib
import io
import zipfile
import subprocess
import time
from pathlib import Path

OUT = Path("/run/bc-view-data/status.json")
APP = OUT.with_name("hotel.json")


def export_hotel():
    # Only a self-contained, published hotel build with two independent approvals.
    # Never extract paths or run project code as the coordinator.
    sql = """
      SELECT d.manifest->>'origin', o.digest, replace(encode(o.data,'base64'),chr(10),'')
      FROM deliveries d JOIN briefs b USING(project,version) JOIN outputs o ON o.task=d.artifact
      JOIN tasks t ON t.id=o.task
      WHERE b.fixture='hotel' AND (d.project,d.version,d.generation)=(t.project,t.version,t.generation)
        AND d.manifest->>'hash'=o.digest AND d.manifest->>'revision'=b.criteria->>'revision'
        AND (b.profile,d.manifest->>'origin') IN (('local-test','SIMULATED_AI'),('local-pro','CODEX_PRO'))
        AND (SELECT count(DISTINCT reviewer) FROM reviews WHERE artifact=d.artifact
             AND digest=o.digest AND passed)=2 AND length(o.data)<8000000
      ORDER BY (b.profile='local-pro') DESC, d.created DESC LIMIT 1
    """
    pg = "/opt/bcoders/pg/usr"
    row = subprocess.check_output(
        [pg + "/lib/postgresql/16/bin/psql", "-XAtqw", "-h", "/run/bc-db", "-p", "55427",
         "-d", "studio", "-v", "ON_ERROR_STOP=1", "-c", sql], timeout=5,
        env={"LD_LIBRARY_PATH": pg + "/lib/x86_64-linux-gnu", "PGOPTIONS": "-c default_transaction_read_only=on"},
        stderr=subprocess.DEVNULL,
    )
    if not row.strip():
        APP.unlink(missing_ok=True)
        return
    origin, digest, data = row.strip().decode("ascii").split("|")
    raw = base64.b64decode(data, validate=True)
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("archive")
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        if archive.namelist().count("index.html") != 1 or archive.getinfo("index.html").file_size > 2000000:
            raise ValueError("index")
        html = archive.read("index.html").decode("utf-8")
    tmp = APP.with_suffix(".tmp")
    tmp.write_text(json.dumps(dict(origin=origin, digest=digest, html=html)), encoding="utf-8")
    tmp.replace(APP)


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
    project = (pilot.get("plan") or {}).get("primary") or (pilot.get("smoke") or {}).get("project")
    job = next((j for j in state["jobs"] if j["id"] == project), {})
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
        "measuring": pilot.get("measurement") == "MEASURING" and bool(pilot.get("started")) and not pilot.get("closed"),
        "minutes": int((pilot.get("windows") or [{}])[0].get("elapsed",0) // 60000),
        "busy": metrics["aiActive"] is True,
    }


if __name__ == "__main__":
    last_delivery = None
    while True:
        try:
            temp = OUT.with_suffix(".tmp")
            state = snapshot()
            temp.write_text(json.dumps(state), encoding="utf-8")
            temp.replace(OUT)
            if state["delivered"] != last_delivery or not APP.exists():
                export_hotel()
                last_delivery = state["delivered"]
        except (OSError, ValueError, TypeError, KeyError, zipfile.BadZipFile, subprocess.SubprocessError):
            pass  # The display marks stale data independently.
        time.sleep(12)
