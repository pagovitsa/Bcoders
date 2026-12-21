CREATE TABLE IF NOT EXISTS office_deliveries (
 id uuid PRIMARY KEY, title text NOT NULL, digest text NOT NULL,
 archive bytea NOT NULL, desktop bytea NOT NULL, mobile bytea NOT NULL,
 evidence jsonb NOT NULL, created timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS office_messages (
 seq bigserial PRIMARY KEY, id uuid UNIQUE NOT NULL, role text CHECK(role IN ('owner','manager')) NOT NULL,
 body text NOT NULL, at timestamptz NOT NULL DEFAULT clock_timestamp(),
 delivery uuid REFERENCES office_deliveries
);
CREATE TABLE IF NOT EXISTS office_jobs (
 id uuid PRIMARY KEY REFERENCES office_messages(id), stage text NOT NULL,
 state text NOT NULL CHECK(state IN ('queued','running','done','held')),
 context jsonb NOT NULL DEFAULT '{}', lease uuid UNIQUE, deadline timestamptz, created timestamptz DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS office_attempts (
 lease uuid PRIMARY KEY, job uuid REFERENCES office_jobs NOT NULL, stage text NOT NULL,
 started timestamptz NOT NULL DEFAULT clock_timestamp(), ended timestamptz, result jsonb
);
-- Local owner notes are not chat, jobs or material for a model prompt.
CREATE TABLE IF NOT EXISTS office_design_notes (
 seq bigserial PRIMARY KEY, id uuid UNIQUE NOT NULL, body text NOT NULL CHECK(length(body) BETWEEN 1 AND 3000),
 created timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS office_project_requests (
 id uuid PRIMARY KEY REFERENCES office_messages(id), accepted timestamptz NOT NULL DEFAULT clock_timestamp()
);

-- R28. Version changes are automatic for the dispatcher, operator and recovery paths alike.
ALTER TABLE office_jobs ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE office_jobs ADD COLUMN IF NOT EXISTS paused boolean NOT NULL DEFAULT false;
ALTER TABLE office_jobs ADD COLUMN IF NOT EXISTS cancelled boolean NOT NULL DEFAULT false;
ALTER TABLE office_jobs ADD COLUMN IF NOT EXISTS priority integer NOT NULL DEFAULT 0 CHECK(priority IN (0,1));
ALTER TABLE office_jobs ADD COLUMN IF NOT EXISTS touched timestamptz NOT NULL DEFAULT clock_timestamp();
CREATE OR REPLACE FUNCTION office_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.cancelled AND (NOT NEW.cancelled OR NEW.state IN ('queued','done')) THEN
  RAISE EXCEPTION 'cancelled';
 END IF;
 NEW.version:=OLD.version+1;
 NEW.touched:=clock_timestamp();
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER office_job_change BEFORE UPDATE ON office_jobs FOR EACH ROW EXECUTE FUNCTION office_revision();
CREATE TABLE IF NOT EXISTS office_records(
 job uuid REFERENCES office_jobs(id) NOT NULL, version integer NOT NULL CHECK(version>0),
 at timestamptz NOT NULL DEFAULT clock_timestamp(), kind text NOT NULL,
 data jsonb NOT NULL, PRIMARY KEY(job,version)
);
CREATE INDEX IF NOT EXISTS office_records_by_time ON office_records(at);
CREATE TABLE IF NOT EXISTS office_lessons(
 job uuid PRIMARY KEY REFERENCES office_deliveries, edition text NOT NULL,
 observed jsonb NOT NULL, recorded timestamptz NOT NULL DEFAULT clock_timestamp(),
 revisit timestamptz NOT NULL DEFAULT (clock_timestamp()+interval '7 days')
);
