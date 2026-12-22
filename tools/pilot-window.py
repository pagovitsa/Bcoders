"""Refresh an already approved pilot at handoff. Never enable, resume or submit."""
import json
import subprocess
import sys
import time

CLI = "/usr/local/bin/bcoders"


def read(*args):
    p = subprocess.run([CLI, *args], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                       timeout=40, check=True)
    return json.loads(p.stdout)


def measuring(pilot, revision, project):
    if (pilot.get("revision") != revision or pilot.get("smoke") != {"project": project}
            or pilot.get("closed") or pilot.get("pending")):
        raise SystemExit("HOLD")
    if pilot.get("measurement") == "MEASURING" and pilot.get("started") and pilot.get("deadline"):
        print("MEASURING", pilot["started"], pilot["deadline"])
        return True
    if pilot.get("measurement") != "NOT_RUN" or pilot.get("started"):
        raise SystemExit("HOLD")
    return False


def ready(revision, project):
    pilot = read("pilot", "status")
    if measuring(pilot, revision, project):
        return False
    gate = read("pilot", "plan", "--duration", "72h")
    if not (revision == gate["revision"] and pilot["rebootVerified"]
            and gate["level"] == "L1" and not gate["paused"] and not gate["aiPaused"]):
        raise SystemExit("HOLD")
    status = read("doctor")
    if (status["installer"] or not status["healthy"] or status["profile"] != "local-pro"
            or status["metrics"]["aiActive"] or status["approvedAPI"] != 0):
        raise SystemExit("HOLD")
    return True


if __name__ == "__main__":
    mode, revision, project = sys.argv[1:]
    if mode == "--check":
        if ready(revision, project):
            print("READY_FOR_PREFLIGHT")
    elif mode == "--preflight":
        for attempt in range(2):
            if not ready(revision, project):
                break
            result = read("pro", "check")["ai"]
            if not (result["allowed"] and result["auth"] == "chatgpt" and result["plan"] == "pro"):
                raise SystemExit("HOLD")
            for _ in range(14):
                time.sleep(5)
                observation = read("pilot", "status")
                if measuring(observation, revision, project):
                    sys.exit(0)
        else:
            raise SystemExit("NOT_RUN")
    else:
        raise SystemExit("INVALID_MODE")
