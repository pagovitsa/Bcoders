"""Display only local system counters and the explicitly filtered snapshot."""
import json
import shutil
import time
import tkinter as tk
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

root = tk.Tk()
root.overrideredirect(True)
root.geometry("1280x760+0+0")
bg, panel, line = "#0b111c", "#121e2d", "#263748"
white, muted, green, amber, blue = "#edf4ff", "#9eb2c7", "#53e2bb", "#ffcb79", "#8fbaff"
canvas = tk.Canvas(root, bg=bg, highlightthickness=0)
canvas.pack(fill="both", expand=True)
tz = ZoneInfo("Europe/Athens")


def text(x, y, value, size=16, color=white, bold=False, anchor="w"):
    canvas.create_text(x, y, text=value, anchor=anchor, font=(
        "DejaVu Sans", -size, "bold" if bold else "normal"), fill=color)


def box(x, y, w, h, color=panel):
    canvas.create_rectangle(x, y, x + w, y + h, fill=color, outline="")


def cpu():
    counters = list(map(int, Path("/proc/stat").read_text().splitlines()[0].split()[1:9]))
    return sum(counters), sum(counters[3:5])


def draw():
    global prev, state, last
    now = datetime.now(tz)
    if time.monotonic() - last >= 3:
        try:
            state = json.loads(Path("/run/bc-view-data/status.json").read_text())
        except (OSError, ValueError):
            state = {}
        last = time.monotonic()
    fresh = 0 <= time.time() - state.get("at", 0) < 40
    s = state if fresh else {}
    total, idle = cpu()
    busy = 1 - (idle - prev[1]) / max(1, total - prev[0])
    prev = total, idle
    mem = {p[0]: int(p[1]) for row in Path("/proc/meminfo").read_text().splitlines() if (p := row.split())}
    disk = shutil.disk_usage("/")
    hours, seconds = divmod(int(float(Path("/proc/uptime").read_text().split()[0])), 3600)
    canvas.delete("all")
    box(0, 0, 1280, 5, green)
    text(44, 60, "Bcoders", 34, white, True)
    text(232, 63, "/   Ubuntu VM", 22, muted)
    text(1236, 48, now.strftime("%H:%M:%S"), 27, green, True, "e")
    text(1236, 80, now.strftime("Αθήνα   ·   %d/%m/%Y"), 15, muted, anchor="e")
    box(44, 114, 1192, 1, line)
    text(44, 152, "Σύστημα", 20, white, True)
    text(1236, 152, f"Σε λειτουργία   {hours} ώρες   {seconds//60} λεπτά", 16, muted, anchor="e")
    for x, name, value, fraction, color in [
        (44, "Επεξεργαστής", f"{busy:.0%}", busy, green),
        (448, "Μνήμη RAM", f"{(mem['MemTotal:']-mem['MemAvailable:'])/2**20:.1f} / {mem['MemTotal:']/2**20:.1f} GiB",
         1-mem["MemAvailable:"]/mem["MemTotal:"], blue),
        (852, "Δίσκος σε χρήση", f"{disk.used/2**30:.1f} / {disk.total/2**30:.1f} GiB", disk.used/disk.total, amber),
    ]:
        box(x, 184, 384, 145)
        text(x+24, 215, name, 16, muted)
        text(x+24, 258, value, 27, white, True)
        box(x+24, 299, 336, 6, line)
        box(x+24, 299, round(336*max(0, min(1, fraction))), 6, color)
    text(44, 377, "Λειτουργία Bcoders", 20, white, True)
    status = "Χωρίς πρόσφατα δεδομένα" if not fresh else (
        "Σε παύση" if s["paused"] else "Συντονιστής ενεργός" if s["healthy"] else "Χρειάζεται έλεγχο")
    text(1236, 377, status, 16, green if s.get("healthy") and not s["paused"] else amber, anchor="e")
    box(44, 410, 1192, 241)
    hours, minutes = divmod(s.get("minutes", 0), 60)
    duration = f"{hours}ω {minutes:02}λ / 72ω" if s.get("measuring") else "Ανενεργή"
    for n, (name, value) in enumerate([
        ("Ενεργοί workers", s.get("workers", "—")),
        ("Παραδόσεις σήμερα · όλες", s.get("delivered", "—")),
        ("Τελευταίο διαθέσιμο Pro", str(s["remaining"])+"%" if s.get("remaining") is not None else "—"),
        ("Χρόνος παρατήρησης", duration if fresh else "—"),
    ]):
        x = 70 + n*294
        text(x, 445, name, 16, muted)
        text(x, 489, value, 25, white, True)
    box(70, 526, 1140, 1, line)
    job = {"held":"Αναμονή", "running":"Εκτελείται", "done":"Παραδόθηκε",
           "queued":"Στην ουρά", "failed":"Αποτυχία"}.get(s.get("job"), "—")
    gen = f"   ·   Έκδοση {s['generation']}" if s.get("generation") else ""
    title = "Κράτηση και ακύρωση" if s.get("measuring") else "Δοκιμή Pro"
    text(70, 561, f"{title}   /   {job}{gen}", 18, blue, True)
    note = "Αναμονή ενημέρωσης από την υπηρεσία."
    if fresh:
        note = ("Άγνωστη έκβαση της κλήσης. Η αυτόματη επανάληψη έχει αποκλειστεί." if s["reconcile"] else
                "Η θέση του εκτελεστή Pro είναι δεσμευμένη." if s.get("busy") else
                "Η εκτέλεση Pro επιτρέπεται από τον τελευταίο έλεγχο." if s["allowed"] and s["pro"] else
                "Η εκτέλεση Pro είναι σε αναμονή.")
    text(70, 605, note, 18, amber if s.get("reconcile") or not fresh else white)
    text(44, 706, "Μόνο προβολή    /    Ιδιωτική οθόνη Ubuntu", 16, muted)
    stamp = datetime.fromtimestamp(s["at"], tz).strftime("%H:%M:%S") if fresh else "—"
    text(1236, 706, "Τελευταία ενημέρωση Bcoders    " + stamp, 16, muted, anchor="e")
    root.after(1000, draw)


prev, state, last = cpu(), {}, -10
root.after(200, draw)
root.mainloop()
