"""Private Windows handoff for the installed R27. Only the operator sees the device flow."""
import importlib.util
from datetime import datetime
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from urllib.parse import urlsplit, parse_qs


REVISION = "394e6595ba19d3377d36365f5fba7480d71d5765"
HANDOFF = "handoff --installer-closed"
CONTINUE = "continue --installer-closed --no-auto-reload --no-credits"


def title(status):
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.kernel32.SetConsoleTitleW("Bcoders | Ubuntu | " + status)


def trusted_login(url):
    parts = urlsplit(url)
    if parts.scheme != "https" or parts.netloc not in ("auth.openai.com", "chatgpt.com"):
        return False
    fields = parse_qs(parts.query, keep_blank_values=True)
    return (not parts.fragment and len(url) <= 8192 and url.isascii()
            and all(32 < ord(c) < 127 and c not in '"\\' for c in url)
            and fields.get("redirect_uri") in (["http://127.0.0.1:1455/auth/callback"],
                                                ["http://localhost:1455/auth/callback"])
            and fields.get("code_challenge_method") == ["S256"]
            and bool(fields.get("code_challenge")) and bool(fields.get("state")))


def browser_sign_in(ssh, dest):
    local = "/run/bcoders-l2/login.sock"
    cmd = [*ssh, "-o", "ExitOnForwardFailure=yes", "-tt",
           "-L", "127.0.0.1:1455:" + local, "-L", "[::1]:1455:" + local,
           dest, "/opt/bcoders/tools/l2-device --browser"]
    opened = False
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as child:
        try:
            for line in child.stdout:
                if line.strip() == b"CHATGPT_SESSION_PRESENT":
                    title("ChatGPT connected")
                    return child.wait(timeout=10)
                if line.strip() in (b"LOGIN_START", b"CONFIG_CHECK", b"SERVER_READY", b"LINK_CHECK"):
                    title(line.decode().strip())
                    continue
                if opened or len(line) > 16384:
                    break
                url = json.loads(line).get("open")
                if not isinstance(url, str) or not trusted_login(url):
                    break
                os.startfile(url)
                opened = True
                title("OpenAI approval")
                print("Άνοιξε η σελίδα της OpenAI στον browser σου. Ενέκρινε εκεί την είσοδο στο Codex.")
                print("Το παράθυρο αυτό περιμένει την επίσημη επιβεβαίωση. Δεν χρειάζεται κωδικός συσκευής.")
        finally:
            if child.poll() is None:
                child.terminate()
    return 1


def connect():
    helper = Path(os.environ["USERPROFILE"]) / ".codex/skills/ubuntu-vm/scripts/vm.py"
    spec = importlib.util.spec_from_file_location("bcoders_vm", helper)
    vm = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(vm)
    dest = vm.connect()

    def run(action):
        ssh = [vm.OPENSSH / "ssh.exe", *vm.SSH, "-o", "ForwardAgent=no"]
        if action == "device":
            return browser_sign_in(ssh, dest)
        interactive = action in (HANDOFF, "pro login", CONTINUE)
        cmd = [*ssh, "-tt" if interactive else "-T", dest, "/usr/local/bin/bcoders " + action]
        if interactive:
            # Inherit the console. No credential, device code or login transcript in Python.
            return subprocess.call(cmd)
        result = subprocess.run(cmd, check=True, timeout=30, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE)
        return json.loads(result.stdout)

    return run


def ready(run):
    d = run("doctor")
    p = run("pilot status")
    if d["revision"] != REVISION or p["revision"] != REVISION or d["level"] != "L1":
        raise ValueError("Η έκδοση της VM χρειάζεται νέο έλεγχο.")
    if p.get("measurement") != "NOT_RUN" or p["smoke"] is not None:
        print("Υπάρχει ήδη καταγραφή δοκιμής.", p.get("id") or p.get("smoke"))
        raise ValueError("Δεν ξεκινώ δεύτερη.")
    if (d["healthy"] is not True or d["paused"] is not False or d["ai"]["paused"] is not False
            or d["metrics"]["aiActive"] is not False or d["approvedAPI"] != 0
            or d["ai"]["proOnly"] is not True or d["profile"] != "local-test"):
        raise ValueError("Παύση, ενεργή εργασία ή μη αναμενόμενη κατάσταση. Δεν έγινε άρση.")
    print("Bcoders · Ubuntu VM · L1 · Όριο πρόσθετης δαπάνης 0 €")
    print("Επανεκκίνηση VM για το 72ωρο", "επιβεβαιωμένη" if p["rebootVerified"] else "εκκρεμεί")
    return d


def recording(p):
    if (p.get("revision") != REVISION or p.get("closed") or p.get("pending")
            or p.get("measurement") not in ("MEASURING", "NOT_RUN")):
        raise ValueError("Η μέτρηση δεν είναι ενεργή στην αναμενόμενη έκδοση.")
    return p.get("measurement") == "MEASURING" and p.get("id") and p.get("started")


def follow(run):
    p = run("pilot status")
    if recording(p):
        print("Καταγραφή 72 ωρών", p["id"], p["started"], p["deadline"])
        return
    if not p.get("smoke"):
        raise ValueError("Δεν επιβεβαιώθηκε έναρξη δοκιμής. Δεν επαναλαμβάνω την υποβολή.")
    project = p["smoke"]["project"]
    print("Υποβλήθηκε η δοκιμή Pro", project)
    print("Η πρώτη έκδοση περιέχει σκόπιμο σφάλμα. Περιμένω τη διορθωμένη παράδοση.")
    last = None
    for _ in range(60):
        s = run("status")
        job = next(j for j in s["jobs"] if j["id"] == project)
        step = job["generation"], job["step"], job["status"]
        if step != last:
            print("Έκδοση", *step)
            last = step
        if job["status"] == "done" and job["receipt"]:
            print("Απόδειξη παράδοσης", job["receipt"], job["qa"])
            p = run("pilot status")
            if recording(p):
                print("Καταγραφή 72 ωρών", p["id"], p["started"], p["deadline"])
            elif not p["rebootVerified"]:
                print("Το 72ωρο περιμένει κανονική επανεκκίνηση της Ubuntu VM και νέο έλεγχο.")
            else:
                print("Η υπηρεσία θα επανελέγξει την επιλεξιμότητα του 72ώρου.")
            return
        if job["status"] in ("failed", "cancelled", "reconcile") or s["paused"] or s["ai"]["paused"]:
            print("Διακοπή παρακολούθησης.", s["ai"]["reasons"])
            return
        time.sleep(10)
    print("Έληξε μόνο η παρακολούθηση του παραθύρου. Η VM διατηρεί την κατάσταση.")


def activate(run, ask=input):
    provisioning = ready(run)["installer"] is True
    if provisioning:
        print("Σύνδεση στην Ubuntu VM. Το Codex στα Windows μπορεί να παραμείνει ανοιχτό τώρα.")
        print("Ζητώ είσοδο από τον browser χωρίς κωδικό συσκευής. Το AI παραμένει κλειδωμένο.")
        if run("device") != 0:
            raise ValueError("Η σύνδεση δεν επιβεβαιώθηκε. Καμία αυτόματη επανάληψη.")
        if ready(run)["installer"] is not True:
            raise ValueError("Η κατάσταση του εγκαταστάτη άλλαξε.")
        print("Υπάρχει σύνδεση ChatGPT. Ο έλεγχος Pro και υπολοίπου εκκρεμεί.")
    print("Έλεγξε πρώτα ChatGPT → Settings → Usage. Συνέχισε μόνο με προσωπικό Pro,")
    print("Automatic Reload κλειστό ή μη διαθέσιμο και μηδέν πρόσθετα credits.")
    print("Μόνο για την ανεξάρτητη δοκιμή, κλείσε το αρχικό παράθυρο Codex, τον browser και το Dashboard.")
    print("Άφησε την Ubuntu VM και αυτό το παράθυρο ανοικτά. Δεν χρειάζεται αποσύνδεση.")
    if ask("Μόνο αν τα έκλεισες, γράψε CLOSED και πάτησε Enter. ").strip() != "CLOSED":
        return
    ready(run)
    if run(HANDOFF) not in (0, 2):
        raise ValueError("Δεν ολοκληρώθηκε η παράδοση ελέγχου.")
    d = ready(run)
    if d["installer"] is not False:
        raise ValueError("Ο εγκαταστάτης διατηρεί τη θέση.")
    if not provisioning and "AUTH_REQUIRED" in d["ai"]["reasons"]:
        print("Συνδέσου με το προσωπικό ChatGPT Pro μόνο στην επίσημη σελίδα του Codex.")
        print("Μην κοινοποιήσεις τον κωδικό. Αν ζητηθεί, έλεγξε τη σύνδεση συσκευής στο ChatGPT → Ασφάλεια.")
        if run("pro login") != 0:
            raise ValueError("Η σύνδεση δεν ολοκληρώθηκε. Καμία αυτόματη επανάληψη.")
        # A check may return 2 until the owner has attested to billing controls.
        if run(HANDOFF) not in (0, 2):
            raise ValueError("Απέτυχε ο έλεγχος λογαριασμού.")
        d = ready(run)
    a = d["ai"]
    if (d["installer"] is not False or a.get("auth") != "chatgpt" or a.get("plan") != "pro"
            or set(a["reasons"]) - {"CREDIT_HOLD"} or not a["windows"]
            or type(a["remaining"]) is not int or not 20 <= a["remaining"] <= 100):
        raise ValueError("Χρειάζεται έλεγχος ταυτότητας ή ορίων. " + str(a["reasons"]))
    print("ChatGPT Pro · ελάχιστο διαθέσιμο υπόλοιπο", a["remaining"], "%")
    print("Με το Codex, τον browser και το Dashboard κλειστά, επιβεβαίωσε μόνο αν έλεγξες ΟΛΑ.")
    print("Δικό μου προσωπικό Pro, Automatic Reload κλειστό ή μη διαθέσιμο, μηδέν πρόσθετα credits.")
    print("Η δήλωση ισχύει 24 ώρες. Επιτρέπω τη δοκιμή Pro και το 72ωρο μόλις πληρούνται οι όροι.")
    if ask("Γράψε PRO 0 για επιβεβαίωση. Enter για έξοδο χωρίς ενεργοποίηση. ").strip() != "PRO 0":
        return
    ready(run)
    state = run("status")
    backup = state["metrics"]["backupAt"]
    if not backup or not 0 <= (datetime.fromisoformat(state["generatedAt"]) -
                                datetime.fromisoformat(backup)).total_seconds() < 840:
        raise ValueError("Το αντίγραφο ασφαλείας δεν είναι πρόσφατο. Δεν έγινε ενεργοποίηση.")
    if run(CONTINUE) != 0:
        print("Δεν επιβεβαιώθηκε η ενεργοποίηση. Δεν επαναλαμβάνω καμία εντολή.")
        d, p = run("doctor"), run("pilot status")
        print(d["profile"], d["ai"]["reasons"], p.get("smoke"), p.get("id"))
        return
    follow(run)


if __name__ == "__main__":
    check = sys.argv[1:] == ["--check"]
    if sys.platform != "win32" or (not check and (len(sys.argv) != 1 or
            not all(f.isatty() for f in (sys.stdin, sys.stdout, sys.stderr)))):
        sys.exit("Απαιτείται ιδιωτικό τερματικό Windows.")
    try:
        if not check:
            title("Pro Login")
        if check:
            ready(connect())
        else:
            activate(connect())
    except (OSError, ValueError, subprocess.SubprocessError, KeyError, TypeError, StopIteration,
            EOFError, KeyboardInterrupt) as exc:
        print(str(exc) if type(exc) is ValueError else "Διακοπή. Έλεγξε την κατάσταση πριν από νέα υποβολή.")
        sys.exit(1)
    finally:
        if not check:
            try:
                input("Enter για κλείσιμο του παραθύρου. ")
            except (EOFError, KeyboardInterrupt):
                pass
