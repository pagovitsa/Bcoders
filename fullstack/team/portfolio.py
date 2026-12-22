"""Private owner registry. Inputs are supplied by the trusted local coordinator."""
import sqlite3
from datetime import date, timedelta


class Portfolio:
    def __init__(self, path):
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
            PRAGMA foreign_keys=ON;
            CREATE TABLE IF NOT EXISTS projects(
              id TEXT PRIMARY KEY NOT NULL, owner TEXT NOT NULL, lead TEXT NOT NULL,
              deputy TEXT NOT NULL, stack TEXT NOT NULL, version TEXT NOT NULL,
              healthy TEXT NOT NULL, instructions TEXT NOT NULL,
              current_step TEXT NOT NULL, next_step TEXT NOT NULL,
              risk TEXT NOT NULL, decision TEXT, state TEXT NOT NULL DEFAULT 'active',
              CHECK(lead <> deputy));
            CREATE TABLE IF NOT EXISTS reminders(
              project TEXT NOT NULL REFERENCES projects(id), kind TEXT, due TEXT,
              PRIMARY KEY(project,kind));
            CREATE TABLE IF NOT EXISTS notices(
              project TEXT NOT NULL REFERENCES projects(id), kind TEXT, reason TEXT, created TEXT,
              resolved TEXT);
            CREATE UNIQUE INDEX IF NOT EXISTS open_notice
              ON notices(project,kind) WHERE resolved IS NULL;
            CREATE TABLE IF NOT EXISTS research(
              topic TEXT PRIMARY KEY NOT NULL, budget INTEGER NOT NULL,
              checkpoint INTEGER NOT NULL DEFAULT 0 CHECK(checkpoint BETWEEN 0 AND budget));
        """)

    def register(self, project, owner, lead, deputy, stack, version, healthy,
                 instructions, current_step, next_step, risk, decision=None):
        fields = (project, owner, lead, deputy, stack, version, healthy,
                  instructions, current_step, next_step, risk)
        if not all(isinstance(s, str) and s.strip() == s and s for s in fields):
            raise ValueError("Incomplete project record")
        with self.db:
            self.db.execute("""INSERT INTO projects
                (id,owner,lead,deputy,stack,version,healthy,instructions,
                 current_step,next_step,risk,decision) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
                (*fields, decision))

    def overview(self):
        return [dict(row) for row in self.db.execute("SELECT * FROM projects ORDER BY id")]

    def handover(self, project, previous, deputy):
        with self.db:
            if not self.db.execute("""UPDATE projects SET lead=deputy,deputy=?
                WHERE id=? AND lead=? AND lead<>? AND state<>'cancelled'""",
                (deputy, project, previous, deputy)).rowcount or not deputy.strip():
                raise ValueError("Invalid replacement")

    def control(self, project, state):
        if state not in ('active', 'paused', 'cancelled', 'delivered'):
            raise ValueError(state)
        with self.db:
            if not self.db.execute("""UPDATE projects SET state=?
                WHERE id=? AND state<>'cancelled'""", (state, project)).rowcount:
                raise ValueError("Unknown or cancelled project")

    def schedule(self, project, kind, due):
        """None records an unverified date. Omitted schedules are out of scope."""
        if not project or kind not in ('domain', 'tls', 'maintenance') or (
                due is not None and type(due) is not date):
            raise ValueError("Invalid schedule")
        with self.db:
            self.db.execute("""INSERT INTO reminders VALUES(?,?,?)
                ON CONFLICT(project,kind) DO UPDATE SET due=excluded.due""",
                (project, kind, due.isoformat() if due else None))

    def _notice(self, project, kind, reason, today):
        self.db.execute("""UPDATE notices SET resolved=? WHERE project=? AND kind=?
            AND resolved IS NULL AND reason IS NOT ?""", (today, project, kind, reason))
        if reason:
            self.db.execute("""INSERT INTO notices(project,kind,reason,created)
                VALUES(?,?,?,?) ON CONFLICT DO NOTHING""", (project, kind, reason, today))

    def backup_result(self, project, success, today):
        if not project or type(success) is not bool:
            raise ValueError("Expected project and verified backup outcome")
        with self.db:
            self._notice(project, 'backup', None if success else 'Αποτυχία', today.isoformat())

    def alerts(self, today):
        with self.db:
            self.db.execute("BEGIN IMMEDIATE")
            # Older registries allowed NULL project IDs. Leave those rows inert.
            for project, kind, raw in self.db.execute(
                    "SELECT * FROM reminders WHERE project IS NOT NULL"):
                reason = None
                if raw is None:
                    reason = "Άγνωστη ημερομηνία"
                elif date.fromisoformat(raw) <= today + timedelta(
                        days=0 if kind == 'maintenance' else 30):
                    reason = raw
                self._notice(project, kind, reason, today.isoformat())
            return [dict(row) for row in self.db.execute(
                "SELECT * FROM notices WHERE project IS NOT NULL AND resolved IS NULL ORDER BY project,kind")]

    def authorize_research(self, topic, budget):
        if type(budget) is not int or budget < 1:
            raise ValueError("Positive work limit required")
        with self.db:
            self.db.execute("INSERT INTO research(topic,budget) VALUES(?,?)", (topic, budget))

    def research_step(self, topic, expected, perform):
        """Perform one short, local, repeatable unit and persist its completed offset."""
        with self.db:
            changed = self.db.execute("""UPDATE research SET checkpoint=checkpoint+1
                WHERE topic=? AND checkpoint=? AND checkpoint<budget
                AND NOT EXISTS(SELECT 1 FROM projects WHERE state='active')""",
                (topic, expected)).rowcount
            if changed:
                perform(topic, expected)
            return bool(changed)
