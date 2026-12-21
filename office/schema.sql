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

-- R34. Ledger entries are inserted in the release transaction. No retroactive approvals.
CREATE TABLE IF NOT EXISTS office_certificates(
 job uuid PRIMARY KEY REFERENCES office_deliveries(id), edition text NOT NULL,
 release text NOT NULL, suite text NOT NULL, attempt uuid UNIQUE NOT NULL REFERENCES office_attempts(lease),
 digest text NOT NULL, evidence_hash bytea NOT NULL, plan_hash bytea NOT NULL,
 revoked boolean NOT NULL DEFAULT false, checks jsonb NOT NULL,
 recorded timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- Avoid hashing every ZIP on each dashboard refresh. An edit revokes even if later undone.
CREATE OR REPLACE FUNCTION office_revoke() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE office_certificates SET revoked=true WHERE job=OLD.id;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER office_artifact_change BEFORE UPDATE ON office_deliveries
 FOR EACH ROW EXECUTE FUNCTION office_revoke();
CREATE OR REPLACE FUNCTION office_validity(ed text,rev text,fp text,ok boolean)
RETURNS TABLE(id uuid,kind text) LANGUAGE sql STABLE AS $$
 SELECT d.id,CASE
  WHEN c.job IS NULL AND NOT d.evidence ? 'qualification' THEN 'legacy'
  WHEN ok AND c.edition=ed AND c.release=rev AND c.suite=fp AND c.digest=d.digest
    AND d.evidence->>'qualification'=rev AND c.checks->>'passed'='true'
    AND c.evidence_hash=sha256(convert_to(d.evidence::text,'UTF8'))
    AND NOT c.revoked AND c.plan_hash=sha256(convert_to((j.context->'plan')::text,'UTF8'))
    AND a.result->>'checks'=((d.evidence->>'qa')::int+(d.evidence->>'review')::int)::text
    AND j.state='done' AND j.context->>'criteriaHash'=d.evidence#>>'{binding,criteria}'
    AND d.evidence->>'sourceHash'=encode(sha256(convert_to(j.context#>>'{author,source}','UTF8')),'hex')
    AND a.job=d.id AND a.stage='quality' AND a.result->>'digest'=d.digest THEN 'current'
  ELSE 'stale' END
 FROM office_deliveries d LEFT JOIN office_certificates c ON c.job=d.id
 LEFT JOIN office_jobs j ON j.id=c.job LEFT JOIN office_attempts a ON a.lease=c.attempt;
$$;
CREATE TABLE IF NOT EXISTS office_probe(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), lease uuid UNIQUE NOT NULL,
 revision text NOT NULL, started timestamptz NOT NULL DEFAULT clock_timestamp(), deadline timestamptz NOT NULL,
 state text NOT NULL CHECK(state IN ('running','held','rejected','checking','failed','passed')),
 archive bytea, desktop bytea, mobile bytea,
 evidence jsonb NOT NULL DEFAULT '{}', ended timestamptz
);

-- Persist the model answer before a disposable QA process starts. Preserve previous terminal evidence.
ALTER TABLE office_probe ADD COLUMN IF NOT EXISTS candidate text;
CREATE TABLE IF NOT EXISTS office_probe_incident(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), receipt jsonb NOT NULL,
 recorded timestamptz NOT NULL DEFAULT clock_timestamp()
);
