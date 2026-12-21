"""A trusted synthetic assignment roster gates the two queue transitions."""
from contextlib import closing
from pathlib import Path
import runpy
import sqlite3

advance = runpy.run_path(str(Path(__file__).parents[1] / "r24/engine.py"))["advance"]


def install(folder, grants):
    """Initialize a fresh experiment with trusted, version-specific canonical IDs."""
    with closing(sqlite3.connect(folder / "queue.db")) as q:
        q.execute("""CREATE TABLE roster(project TEXT, task TEXT, generation INTEGER, actor TEXT,
                  role TEXT NOT NULL CHECK(role IN ('writer','judge')),
                  CHECK(length(actor)>0 AND actor NOT GLOB '*[^a-z0-9_-]*' AND instr(actor,char(0))=0),
                  PRIMARY KEY(project,task,generation,actor)) WITHOUT ROWID""")
        with q:
            q.executemany("INSERT INTO roster VALUES(?,?,?,?,?)", grants)
        for table in ("pending", "p2"):
            q.execute(f"""
                CREATE TRIGGER check_{table} BEFORE INSERT ON {table}
                WHEN NOT EXISTS (
                    SELECT 1 FROM jobs j JOIN roster a USING(project,task,generation)
                    WHERE j.project=NEW.project AND j.task=NEW.task AND j.generation=NEW.generation
                    AND j.payload=NEW.payload AND j.author=a.actor AND a.role='writer'
                ) OR (
                    SELECT count(*) FROM votes v JOIN roster r USING(project,task,generation)
                    WHERE v.project=NEW.project AND v.task=NEW.task AND v.generation=NEW.generation
                    AND v.payload=NEW.payload AND v.reviewer=r.actor AND r.role='judge' AND v.accepted=1
                ) < 2
                BEGIN SELECT RAISE(ABORT,'roster_hold'); END
            """)


def deliver(*args, **kwargs):
    try:
        return advance(*args, **kwargs)
    except sqlite3.IntegrityError as exc:
        if str(exc) != "roster_hold":
            raise
        return "roster_hold"
