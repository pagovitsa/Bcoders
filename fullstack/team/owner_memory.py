"""Private owner API. Only a trusted owner may accept, attest reviews or revoke.
All text is inert. The dispatcher supplies authenticated project and role IDs.
"""
import hashlib
import json
import re
import sqlite3
import time


def _text(value):
    if not isinstance(value, str) or not value.strip() or len(value) > 4096 or "\0" in value:
        raise ValueError("invalid memory text")
    return value


def _slug(value):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}", _text(value)):
        raise ValueError("invalid scope identifier")
    return value


def _validate(item):
    required = {"scope", "target", "key", "kind", "text", "source", "reason"}
    optional = {"expires", "reviewed", "anonymized", "replaces", "evidence"}
    if not isinstance(item, dict) or not required <= item.keys() <= required | optional:
        raise ValueError("unexpected memory fields")
    for field in required:
        _text(item[field])
    scope = item["scope"]
    _slug(item["target"])
    _slug(item["key"])
    if scope not in ("company", "project", "role") or (scope == "company") != (item["target"] == "global"):
        raise ValueError("invalid memory scope")
    if item["kind"] not in ("idea", "preference", "decision", "production"):
        raise ValueError("invalid kind")
    if scope == "role" and (item.get("reviewed") is not True or item.get("anonymized") is not True):
        raise ValueError("role lessons need review and anonymization")
    if "expires" in item and (type(item["expires"]) is not int or not time.time() < item["expires"] < 2**63):
        raise ValueError("invalid expiry")
    if "replaces" in item or "evidence" in item:
        evidence = item.get("evidence")
        if type(item.get("replaces")) is not int or not isinstance(evidence, dict) or set(evidence) != {
            "counterexample", "change", "before", "after", "limits"
        }:
            raise ValueError("incomplete correction")
        for value in evidence.values():
            _text(value)
        if evidence["before"] == evidence["after"]:
            raise ValueError("missing regression evidence")


class Memory:
    def __init__(self, path):
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.execute("""CREATE TABLE IF NOT EXISTS owner_memory (
          id INTEGER PRIMARY KEY, scope TEXT NOT NULL, target TEXT NOT NULL,
          name TEXT NOT NULL, version INTEGER NOT NULL, created INTEGER NOT NULL,
          expires INTEGER, payload TEXT NOT NULL, retired INTEGER, retirement TEXT,
          UNIQUE(scope, target, name, version))""")
        self.db.execute("""CREATE UNIQUE INDEX IF NOT EXISTS owner_current
          ON owner_memory(scope,target,name) WHERE retired IS NULL""")

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.db.close()

    def preview(self, items):
        return self._preview(items, int(time.time()))

    def _preview(self, items, now):
        if not isinstance(items, list) or not 1 <= len(items) <= 100:
            raise ValueError("invalid batch")
        for item in items:
            _validate(item)
        raw = json.dumps(items, sort_keys=True, allow_nan=False).encode()
        # History is append-only, with one irreversible retirement per row.
        # Either event invalidates outstanding previews, even across restarts.
        state = self.db.execute("""SELECT count(*), count(retired),
            count(CASE WHEN retired IS NULL AND expires<=? THEN 1 END)
            FROM owner_memory""", (now,)).fetchone()
        digest = hashlib.sha256(json.dumps(list(state)).encode() + raw).hexdigest()
        return {"digest": digest, "items": json.loads(raw)}

    def accept(self, items, digest, indices):
        ids = []
        with self.db:
            self.db.execute("BEGIN IMMEDIATE")
            now = int(time.time())
            batch = self._preview(items, now)
            if digest != batch["digest"] or not isinstance(indices, list) or not indices or any(
                type(i) is not int or not 0 <= i < len(items) for i in indices
            ) or len(set(indices)) != len(indices):
                raise ValueError("invalid preview or selection")
            for index in indices:
                item = batch["items"][index]
                _validate(item)
                key = item["scope"], item["target"], item["key"]
                last = self.db.execute("""SELECT * FROM owner_memory WHERE scope=? AND target=?
                    AND name=? ORDER BY version DESC LIMIT 1""", key).fetchone()
                current = last and last["retired"] is None
                if current and last["expires"] is not None and last["expires"] <= now:
                    self._retire(last["id"], "expired")
                    current = False
                if item.get("replaces") != (last["id"] if current else None):
                    raise ValueError("conflict or stale correction")
                if current:
                    self._retire(last["id"], "superseded")
                version = last["version"] + 1 if last else 1
                ids.append(self.db.execute("""INSERT INTO owner_memory
                  (scope,target,name,version,created,expires,payload) VALUES(?,?,?,?,?,?,?)""",
                  (*key, version, now, item.get("expires"), json.dumps(item))).lastrowid)
        return ids

    def revoke(self, entry_id, reason):
        with self.db:
            self._retire(entry_id, reason)

    def _retire(self, entry_id, reason):
        if type(entry_id) is not int:
            raise ValueError("invalid id")
        if self.db.execute("""UPDATE owner_memory SET retired=?, retirement=?
            WHERE id=? AND retired IS NULL""", (int(time.time()), _text(reason), entry_id)).rowcount != 1:
            raise ValueError("inactive entry")

    def view(self, project, role):
        rows = self.db.execute("""SELECT * FROM owner_memory WHERE retired IS NULL
          AND (expires IS NULL OR expires>?) AND (scope='company'
          OR (scope='project' AND target=?) OR (scope='role' AND target=?))
          ORDER BY CASE scope WHEN 'project' THEN 1 WHEN 'role' THEN 2 ELSE 3 END, id""",
          (int(time.time()), _slug(project), _slug(role)))
        return [dict(json.loads(row["payload"]), id=row["id"], version=row["version"],
                     created=row["created"]) for row in rows]

    def resolve(self, project, role, key):
        _slug(key)
        for row in self.view(project, role):
            if row["key"] == key and row["kind"] in ("preference", "decision"):
                return dict(row, explanation=f"{row['scope']} v{row['version']} "
                            f"(project > role > company): {row['reason']}")
        return None
