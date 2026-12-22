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
ALTER TABLE office_attempts ADD COLUMN IF NOT EXISTS job_version integer;
ALTER TABLE office_attempts ADD COLUMN IF NOT EXISTS revoked boolean NOT NULL DEFAULT false;
ALTER TABLE office_attempts ADD COLUMN IF NOT EXISTS decision jsonb;
CREATE INDEX IF NOT EXISTS office_open_attempts ON office_attempts(lease) WHERE ended IS NULL;
-- command() holds control until commit. A resume never revives a grant.
CREATE OR REPLACE FUNCTION office_pause() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE office_attempts SET revoked=true WHERE ended IS NULL AND NOT revoked
   AND (NEW.paused OR lease=NEW.active_ai);
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER office_pause_change AFTER UPDATE OF paused,ai_paused ON control
 FOR EACH ROW WHEN (NEW.paused OR NEW.ai_paused) EXECUTE FUNCTION office_pause();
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

-- R35. Typed observations only. No raw owner text, model output or logs.
CREATE TABLE IF NOT EXISTS office_observations(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job uuid NOT NULL REFERENCES office_jobs,
 attempt uuid NOT NULL REFERENCES office_attempts, author_attempt uuid REFERENCES office_attempts, role integer NOT NULL CHECK(role BETWEEN 1 AND 51),
 stage text NOT NULL, version text NOT NULL, skill text NOT NULL, issue text NOT NULL,
 outcome text NOT NULL CHECK(outcome IN ('success','failure','repair','revoked')),
 proof text NOT NULL CHECK(proof ~ '^[0-9a-f]{64}$'), witness boolean NOT NULL DEFAULT false,
 at timestamptz NOT NULL DEFAULT clock_timestamp(), expires timestamptz NOT NULL DEFAULT clock_timestamp()+interval '30 days',
 UNIQUE(attempt,role,outcome)
);
CREATE INDEX IF NOT EXISTS office_observed_job ON office_observations(job,version,at);
CREATE INDEX IF NOT EXISTS office_observed_issue ON office_observations(version,role,issue,expires);
CREATE TABLE IF NOT EXISTS office_development(
 version text NOT NULL, issue text NOT NULL, skill text NOT NULL,
 card jsonb NOT NULL CHECK(card->>'base' IS NOT DISTINCT FROM '27'),
 role integer NOT NULL CHECK(role=27), status text NOT NULL CHECK(status IN ('shadow','trial','rejected','reverted','expired')),
 reason text NOT NULL, created timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires timestamptz NOT NULL DEFAULT clock_timestamp()+interval '7 days',
 changed timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(version,issue)
);
CREATE TABLE IF NOT EXISTS office_development_events(
 seq bigserial PRIMARY KEY, version text NOT NULL, issue text NOT NULL, status text NOT NULL,
 reason text NOT NULL, at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(version,issue) REFERENCES office_development(version,issue)
);
CREATE TABLE IF NOT EXISTS office_recall(
 attempt uuid PRIMARY KEY REFERENCES office_attempts, version text NOT NULL, issue text NOT NULL,
 proofs text[] NOT NULL, direct integer NOT NULL CHECK(direct>=0 AND direct<=cardinality(proofs)),
 skill text, applied boolean NOT NULL DEFAULT false, at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE OR REPLACE FUNCTION office_development_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' AND OLD.status IN ('rejected','reverted','expired') THEN
  RAISE EXCEPTION 'closed-version';
 END IF;
 INSERT INTO office_development_events(version,issue,status,reason)
 VALUES(NEW.version,NEW.issue,NEW.status,NEW.reason);
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER office_development_log AFTER INSERT OR UPDATE OF status ON office_development
 FOR EACH ROW EXECUTE FUNCTION office_development_history();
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
    AND NOT a.revoked AND a.ended IS NOT NULL AND NOT j.cancelled AND NOT j.context ? 'withdrawn'
    AND d.evidence->>'edition'=ed AND c.checks->>'fingerprint'=fp AND fp ~ '^[0-9a-f]{64}$'
    AND d.evidence#>>'{binding,job}'=d.id::text AND d.evidence#>>'{binding,source}'=d.evidence->>'sourceHash'
    AND d.evidence#>>'{binding,attempt}'=c.attempt::text AND d.evidence#>>'{binding,artifact}'=d.digest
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

-- One validity rule for training, inference, aggregate metrics and retirement.
CREATE INDEX IF NOT EXISTS office_revocations ON office_observations(job,version,proof) WHERE outcome='revoked';
CREATE OR REPLACE FUNCTION office_memory(ed text,rev text,fp text,ok boolean)
RETURNS SETOF office_observations LANGUAGE sql STABLE AS $$
 WITH approved AS (SELECT id FROM office_validity(ed,rev,fp,ok) WHERE kind='current')
 SELECT o.* FROM office_observations o JOIN office_jobs j ON j.id=o.job
 JOIN office_attempts a ON a.lease=o.attempt AND a.job=o.job AND a.stage=o.stage
 WHERE ok AND o.version=ed AND a.ended IS NOT NULL AND NOT j.cancelled AND NOT j.context ? 'withdrawn'
 AND j.context#>>'{file,edition}'=o.version AND o.at<=clock_timestamp() AND o.expires>clock_timestamp()
 AND o.outcome<>'revoked' AND NOT EXISTS (
   SELECT 1 FROM office_observations r WHERE r.job=o.job AND r.version=o.version
    AND r.proof=o.proof AND r.outcome='revoked' AND r.at<=clock_timestamp())
 AND (j.state<>'done' OR j.id IN (SELECT id FROM approved));
$$;
