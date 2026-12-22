"""Emit one fault for a disposable V2 database. Never opens a connection.

Feed stdout to the isolated lab's psql -v ON_ERROR_STOP=1 before second.py.
Restore the pristine upgraded fixture between runs. A SQL error or HTTP 500
is not evidence that the intended assertion caught a fault.
"""
import argparse


def trigger(table, event, body):
    return f"""
CREATE FUNCTION qa_fault_{table}() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  {body}
  RETURN {'OLD' if event.endswith('DELETE') else 'NEW'};
END $$;
CREATE TRIGGER qa_fault_{table} {event} ON "{table}"
  FOR EACH ROW EXECUTE FUNCTION qa_fault_{table}();
"""


faults = {
    # Lose the outbound decrement while consuming the final return seat.
    "01": trigger("Departure", "BEFORE UPDATE", """
    IF OLD.name = 'AOut5' THEN NEW.available := OLD.available; END IF;
    """),
    # Lose the operation key. Replay now encounters the exhausted return.
    "02": trigger("Voucher", "BEFORE INSERT", """
    IF EXISTS (SELECT FROM "Departure" WHERE id=NEW."outboundId" AND name='AOut7')
    THEN NEW.key := 'lost-' || NEW.key; END IF;
    """),
    # One partner fails to observe the last decrement on a shared vehicle.
    "03": trigger("Departure", "BEFORE UPDATE", """
    IF OLD.tenant='b' AND OLD.available=1 AND NEW.available=0 AND
       EXISTS (SELECT FROM "Departure" d WHERE d.pool=OLD.pool AND d.tenant<>OLD.tenant)
    THEN NEW.available := 1; END IF;
    """),
    # Private events incorrectly invalidate another tenant's revision.
    "04": trigger("Voucher", "AFTER INSERT", """
    UPDATE "Revision" SET version=version+1 WHERE tenant<>NEW.tenant;
    """),
    # Simulate a revocation silently discarded by the persistence layer.
    "05": trigger("User", "BEFORE UPDATE", """
    IF OLD.active AND NOT NEW.active THEN NEW.active := true; END IF;
    """) + trigger("Session", "BEFORE DELETE", """
    IF EXISTS (SELECT FROM "User" WHERE id=OLD."userId" AND active AND role='staff')
    THEN RETURN NULL; END IF;
    """),
    # V2 scans must have timestamps, even though V1 imports can lack one.
    "06": trigger("Boarding", "BEFORE INSERT", 'NEW."createdAt" := NULL;'),
    # Wrongly include onboard collections in the service charge.
    "07": trigger("Receipt", "BEFORE INSERT", """
    NEW."serviceCents" := NEW."serviceCents" + NEW."onboardCents";
    """),
    # A late notification invalidates the replacement booking on the same leg.
    "08": trigger("Review", "AFTER INSERT", """
    UPDATE "Voucher" SET status='cancelled' WHERE tenant=NEW.tenant
      AND status='confirmed' AND "outboundId"=(
        SELECT "outboundId" FROM "Voucher" WHERE code=NEW.code
      );
    """),
    # No SELECT triggers in PostgreSQL. Only the public schedule projection
    # filters startsAt > now. Return stale stock there, preserving admin reads.
    # The simple other columns remain updatable. The computed available column
    # requires forwarding stock writes when the entire suite is exercised.
    "09": """
ALTER TABLE "Departure" RENAME TO qa_stock;
CREATE VIEW "Departure" AS
SELECT id,tenant,name,"vehicleId","driverId","startsAt",capacity,
  CASE WHEN current_query() ~ '"startsAt"[[:space:]]*>'
       THEN CASE WHEN available=0 THEN 1 ELSE available-1 END
       ELSE available END AS available, pool
FROM qa_stock;
CREATE FUNCTION qa_forward_stock() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO qa_stock SELECT NEW.* RETURNING * INTO NEW;
  ELSE
    UPDATE qa_stock SET available=NEW.available,pool=NEW.pool
      WHERE id=OLD.id RETURNING * INTO NEW;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER qa_forward_stock INSTEAD OF INSERT OR UPDATE ON "Departure"
  FOR EACH ROW EXECUTE FUNCTION qa_forward_stock();
""",
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=sorted(faults))
    case = parser.parse_args().case
    print("""
BEGIN;
DO $$
BEGIN
  IF current_database() !~ '^(product|case0[1-9]|mutant0[1-9]|fault0[1-9])$'
     OR to_regclass('public."Revision"') IS NULL
     OR pg_get_userbyid((SELECT datdba FROM pg_database WHERE datname=current_database())) <> 'nobody'
  THEN RAISE EXCEPTION 'expected disposable product lab'; END IF;
END $$;
SET LOCAL ROLE nobody;
SET LOCAL search_path = public;
""")
    print(faults[case])
    print("COMMIT;")
