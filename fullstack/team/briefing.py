"""Local coordinator reads owner data for a current assignment, never for a requested role.

The trusted caller supplies the authenticated session and lease. Portfolio version
must identify the scheduled base. Role targets use decimal catalog IDs. Only
reviewed key routes below are available, plus role.<ID>.* specialist notes.
"""
import re


ROUTES = {
    "style.font": {18, 21, 22},
    "style.size": {18, 22},
    "style.color": {16, 21, 22},
}


def _assignment(schedule, portfolio, key, identity, session, lease):
    task = schedule.current().get(key)
    if (not task or task["status"] != "assigned" or not lease
            or task["lease"] != lease or task["author"] != identity
            or task["session"] != session or schedule.clock() >= task["until"]):
        raise ValueError("inactive or mismatched assignment")
    role = task["spec"]["role"]
    if (type(role) is not int or role not in schedule.roles
            or task["authorVersion"] != schedule.roles[role]["version"]):
        raise ValueError("role changed")
    active = portfolio.db.execute("""SELECT 1 FROM projects
        WHERE id=? AND version=? AND state='active' AND decision IS NULL""",
        (key[0], task["base"])).fetchone()
    if not active:
        raise ValueError("project unavailable")
    return role, task["base"], task["attempt"]


def brief(schedule, portfolio, memory, key, *, identity, session, lease):
    args = schedule, portfolio, key, identity, session, lease
    role, base, attempt = _assignment(*args)
    notes = {}
    # One ordered snapshot. Do not copy private source, review evidence or reasons.
    for row in memory.view(key[0], str(role)):
        name = row["key"]
        if role not in ROUTES.get(name, ()) and not name.startswith(f"role.{role}."):
            continue
        if row["kind"] in ("preference", "decision") and name not in notes:
            notes[name] = {k: row[k] for k in ("id", "version", "scope", "text")}
    if _assignment(*args) != (role, base, attempt):
        raise ValueError("assignment changed")
    return dict(project=key[0], task=key[1], role=role, base=base, attempt=attempt, notes=notes)


def typography_css(schedule, portfolio, memory, key, *, identity, session, lease):
    """Deterministic local typography sample. Only literal safe design tokens."""
    data = brief(schedule, portfolio, memory, key, identity=identity, session=session, lease=lease)
    if data["role"] != 18:
        raise ValueError("typographer required")
    notes = data["notes"]
    font = notes.get("style.font", {}).get("text", "system-ui")
    size = notes.get("style.size", {}).get("text", "16px")
    if (not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9 -]{0,49}", font)
            or not re.fullmatch(r"(?:1[4-9]|2[0-4])px", size)):
        raise ValueError("unsupported design token")
    family = font if font in {"system-ui", "serif", "sans-serif", "monospace"} else f'"{font}"'
    return f":root {{ --body-font: {family}; --body-size: {size}; }}\n"
