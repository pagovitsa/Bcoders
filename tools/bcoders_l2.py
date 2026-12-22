"""Private ChatGPT login for an explicitly pinned Bcoders installation."""
import argparse
import json
import re
import subprocess
import sys

HANDOFF = "handoff --installation-complete"


def connect(destination):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", destination):
        raise ValueError("Χρειάζεται έγκυρο όνομα σύνδεσης SSH.")
    ssh = ["ssh.exe", "-o", "StrictHostKeyChecking=yes", "-o", "BatchMode=yes",
           "-o", "ForwardAgent=no", "-o", "ClearAllForwardings=yes"]

    def run(action):
        private = action in (HANDOFF, "pro login")
        cmd = [*ssh, "-tt" if private else "-T", destination, "/usr/local/bin/bcoders " + action]
        if private:
            # Only the owner's terminal receives device credentials.
            return subprocess.call(cmd)
        result = subprocess.run(cmd, timeout=40, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE)
        if result.returncode and not (action == "pro check" and result.returncode == 2):
            result.check_returncode()
        return json.loads(result.stdout)

    return run


def ready(run, revision):
    d = run("doctor")
    if not re.fullmatch(r"[0-9a-f]{40}", revision) or d["revision"] != revision or d["level"] != "L1":
        raise ValueError("Η έκδοση της VM χρειάζεται νέο έλεγχο.")
    if (d["healthy"] is not True or d["paused"] is not False or d["ai"]["paused"] is not False
            or d["metrics"]["aiActive"] is not False or d["approvedAPI"] != 0
            or d["ai"]["proOnly"] is not True or d["profile"] not in ("local-test", "local-pro")
            or type(d["installer"]) is not bool):
        raise ValueError("Παύση, ενεργή εργασία ή μη αναμενόμενη κατάσταση.")
    return d


def activate(run, revision):
    if ready(run, revision)["installer"]:
        if run(HANDOFF) not in (0, 2):
            raise ValueError("Δεν ολοκληρώθηκε η εγκατάσταση.")
        state = ready(run, revision)
        if state["installer"]:
            raise ValueError("Ο εγκαταστάτης διατηρεί τη θέση.")
    ai = run("pro check")["ai"]
    if ai["allowed"] is False and ai["reasons"] == ["AUTH_REQUIRED"]:
        if ready(run, revision)["installer"]:
            raise ValueError("Η κατάσταση της εγκατάστασης άλλαξε.")
        print("Συνδέσου στην επίσημη σελίδα ChatGPT. Κράτησε τον κωδικό ιδιωτικό.")
        if run("pro login") != 0:
            raise ValueError("Η σύνδεση απέτυχε. Δεν θα επαναληφθεί αυτόματα.")
        ai = run("pro check")["ai"]
    if ai["allowed"] is not True or ai["auth"] != "chatgpt" or ai["plan"] != "pro" or ai["reasons"]:
        raise ValueError("Δεν επιβεβαιώθηκε το ChatGPT Pro.")
    print("Επιβεβαιώθηκε η σύνδεση ChatGPT Pro.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--destination", required=True, help="Preconfigured SSH alias for this guest")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if sys.platform != "win32" or not all(f.isatty() for f in (sys.stdin, sys.stdout, sys.stderr)):
        sys.exit("Απαιτείται ιδιωτικό τερματικό Windows.")
    try:
        (ready if args.check else activate)(connect(args.destination), args.revision)
    except (OSError, ValueError, subprocess.SubprocessError, KeyError, TypeError, KeyboardInterrupt):
        sys.exit("Η σύνδεση δεν επιβεβαιώθηκε. Έλεγξε την κατάσταση της VM.")
