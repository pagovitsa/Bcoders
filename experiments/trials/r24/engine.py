"""R24. Two local SQLite files, synthetic identities and a logical clock."""
import os
import signal
import sqlite3
from contextlib import closing


KEY = "project=? AND task=? AND generation=?"


def ledger(db, table):
    db.executescript(f"""
        CREATE TABLE {table}(project TEXT, task TEXT, generation INTEGER, payload TEXT NOT NULL,
                             PRIMARY KEY(project,task,generation)) WITHOUT ROWID;
        CREATE TRIGGER {table}_update BEFORE UPDATE ON {table}
          BEGIN SELECT RAISE(ABORT,'immutable'); END;
        CREATE TRIGGER {table}_delete BEFORE DELETE ON {table}
          BEGIN SELECT RAISE(ABORT,'immutable'); END;
        CREATE TRIGGER {table}_replace BEFORE INSERT ON {table}
          WHEN EXISTS(SELECT 1 FROM {table}
                      WHERE project=NEW.project AND task=NEW.task AND generation=NEW.generation)
          BEGIN SELECT RAISE(ABORT,'duplicate'); END;
    """)


def initialize(folder):
    with closing(sqlite3.connect(folder / 'staging.db')) as stage:
        ledger(stage, 'delivery')
    with closing(sqlite3.connect(folder / 'queue.db')) as queue:
        for table in ('pending', 'p2', 'archive'):
            ledger(queue, table)
        queue.executescript("""
            CREATE TABLE jobs(project TEXT, task TEXT, generation INTEGER NOT NULL,
                              payload TEXT NOT NULL, author TEXT NOT NULL, deadline INTEGER NOT NULL,
                              PRIMARY KEY(project,task)) WITHOUT ROWID;
            CREATE TABLE votes(project TEXT, task TEXT, generation INTEGER, payload TEXT,
                               reviewer TEXT, accepted INTEGER NOT NULL CHECK(accepted IN (0,1)),
                               PRIMARY KEY(project,task,generation,payload,reviewer)) WITHOUT ROWID;
            CREATE TRIGGER finish AFTER INSERT ON p2
              BEGIN INSERT INTO archive VALUES(NEW.project,NEW.task,NEW.generation,NEW.payload); END;
        """)


def permission(queue, row, author, now):
    job = queue.execute("SELECT generation,payload,author,deadline FROM jobs "
                        "WHERE project=? AND task=?", row[:2]).fetchone()
    if not job or job[:3] != (*row[2:], author):
        return 'stale_hold'
    if now >= job[3]:
        return 'expired'
    votes, = queue.execute(f"""SELECT count(DISTINCT reviewer) FROM votes WHERE {KEY}
                               AND payload=? AND reviewer<>? AND accepted=1""", (*row, author)).fetchone()
    if votes < 2:
        return 'review_hold'


def commit(db, phase, kill):
    if kill == 'before_' + phase:
        os.kill(os.getpid(), signal.SIGKILL)
    db.commit()
    if kill == 'after_' + phase:
        os.kill(os.getpid(), signal.SIGKILL)


def advance(folder, row, author, clock, *, safe_stop=False, kill=None, gate=None, authorize=None):
    """Return one disposition. The caller supplies the original, versioned work order."""
    def read(db, table):
        return db.execute(f"SELECT * FROM {table} WHERE {KEY}", row[:3]).fetchall()

    with closing(sqlite3.connect(folder / 'queue.db')) as queue, \
            closing(sqlite3.connect(folder / 'staging.db')) as stage:
        if gate:
            gate.wait()
        # All workers lock the queue first. The stage commit survives a queue rollback.
        queue.execute("BEGIN IMMEDIATE")
        if authorize:
            denial = authorize(queue, row, author)
            if denial:
                return denial
        pending = read(queue, 'pending')
        done = read(queue, 'p2')
        archive = read(queue, 'archive')
        staged = read(stage, 'delivery')
        if done or archive:
            return 'confirmed' if staged == pending == done == archive == [row] else 'conflict'
        if safe_stop and not pending:
            return 'plan_hold'
        denial = permission(queue, row, author, clock())
        if denial:
            return denial
        if not staged and not pending:
            stage.execute("BEGIN IMMEDIATE")
            if not read(stage, 'delivery'):
                stage.execute("INSERT INTO delivery VALUES(?,?,?,?)", row)
            commit(stage, 'stage', kill)
            staged = read(stage, 'delivery')
        if staged != [row] or pending not in ([], [row]):
            return 'conflict'
        if not pending:
            queue.execute("INSERT INTO pending VALUES(?,?,?,?)", row)
            commit(queue, 'pending', kill)
            queue.execute("BEGIN IMMEDIATE")
            if authorize:
                denial = authorize(queue, row, author)
                if denial:
                    return denial

        # A competing writer may have finished, or authority may have changed.
        if read(queue, 'p2') or read(queue, 'archive'):
            return 'confirmed' if read(queue, 'p2') == read(queue, 'archive') == [row] else 'conflict'
        denial = permission(queue, row, author, clock())
        if denial:
            return denial
        queue.execute("INSERT INTO p2 VALUES(?,?,?,?)", row)
        commit(queue, 'p2', kill)
        return 'written'
