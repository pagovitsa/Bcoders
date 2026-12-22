CREATE TABLE control (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  version int NOT NULL DEFAULT 0, paused boolean NOT NULL DEFAULT false, ai_paused boolean NOT NULL DEFAULT false,
  profile text NOT NULL DEFAULT 'local-test' CHECK(profile IN ('local-test','local-pro')),
  ai jsonb NOT NULL DEFAULT '{"allowed":false,"reasons":["AUTH_REQUIRED","QUOTA_UNKNOWN","CREDIT_HOLD"],"reason":"Απαιτείται σύνδεση και επιβεβαίωση υπολοίπου","reserve":10,"remaining":null}',
  active_ai uuid, measured_at timestamptz, next_check timestamptz, heartbeat timestamptz, started timestamptz, backup timestamptz
);
INSERT INTO control(singleton) VALUES(true);
CREATE TABLE roles(id int, version int, profile jsonb NOT NULL, enabled boolean NOT NULL, PRIMARY KEY(id, version));
CREATE TABLE briefs(
  project text NOT NULL CHECK(project ~ '^[a-z][a-z0-9-]{1,60}$'), version int NOT NULL CHECK(version>0),
  goal text NOT NULL CHECK(length(goal) BETWEEN 1 AND 4000), fixture text NOT NULL, profile text NOT NULL,
  criteria jsonb NOT NULL, created timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(project,version)
);
CREATE TABLE runs(
  project text PRIMARY KEY, version int NOT NULL, generation int NOT NULL DEFAULT 1 CHECK(generation>0),
  priority smallint NOT NULL DEFAULT 5 CHECK(priority BETWEEN 0 AND 9), kind text NOT NULL DEFAULT 'project',
  status text NOT NULL CHECK(status IN ('queued','running','held','done','failed','cancelled')),
  paused boolean NOT NULL DEFAULT false, step text NOT NULL, reason text NOT NULL DEFAULT '',
  plan jsonb NOT NULL, updated timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(project,version) REFERENCES briefs
);
CREATE TABLE tasks(
  id uuid PRIMARY KEY, project text NOT NULL REFERENCES runs, version int NOT NULL, generation int NOT NULL,
  step text NOT NULL, actor text NOT NULL, role_id int NOT NULL, role_version int NOT NULL DEFAULT 1,
  skill text NOT NULL, input_hash text NOT NULL, depends uuid REFERENCES tasks,
  state text NOT NULL CHECK (state IN ('waiting','ready','assigned','running','retry','review','reconcile','paused','accepted','failed','cancelled')),
  lease uuid, deadline timestamptz, attempts int NOT NULL DEFAULT 0, message uuid,
  created timestamptz NOT NULL DEFAULT clock_timestamp(), UNIQUE(project,version,generation,step),
  FOREIGN KEY(project,version) REFERENCES briefs, FOREIGN KEY(role_id,role_version) REFERENCES roles
);
CREATE INDEX tasks_ready ON tasks(state,created);
CREATE TABLE attempts(
  lease uuid PRIMARY KEY, task uuid NOT NULL REFERENCES tasks, actor text NOT NULL, message uuid NOT NULL,
  started timestamptz NOT NULL DEFAULT clock_timestamp(), finished timestamptz, outcome text,
  slots int NOT NULL CHECK(slots>=0), seconds real, usage jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE outputs(
  task uuid PRIMARY KEY REFERENCES tasks, lease uuid UNIQUE NOT NULL REFERENCES attempts, digest text NOT NULL,
  data bytea, info jsonb NOT NULL, created timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE reviews(
  task uuid PRIMARY KEY REFERENCES tasks, artifact uuid NOT NULL REFERENCES outputs(task), digest text NOT NULL,
  reviewer text NOT NULL, passed boolean NOT NULL, evidence jsonb NOT NULL, UNIQUE(artifact,reviewer)
);
CREATE TABLE deliveries(
  project text NOT NULL, version int NOT NULL, generation int NOT NULL, task uuid UNIQUE NOT NULL REFERENCES outputs(task),
  artifact uuid UNIQUE NOT NULL REFERENCES outputs(task), receipt uuid UNIQUE NOT NULL, manifest jsonb NOT NULL,
  created timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY(project,version), FOREIGN KEY(project,version) REFERENCES briefs
);
CREATE TABLE events(seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, project text REFERENCES runs,
  at timestamptz NOT NULL DEFAULT clock_timestamp(), actor text NOT NULL, message text NOT NULL, details jsonb NOT NULL DEFAULT '{}');
CREATE INDEX event_project ON events(project,seq);
CREATE TABLE commands(id uuid PRIMARY KEY, action text NOT NULL, project text, at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE TABLE knowledge(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, domain text NOT NULL CHECK(domain IN ('policy','project','skill','experiment','failure','operation')),
  project text REFERENCES runs, source text NOT NULL, version text NOT NULL, claim text NOT NULL, evidence jsonb NOT NULL,
  objection text NOT NULL, rollback text NOT NULL, recorded timestamptz NOT NULL DEFAULT now(), revisit timestamptz NOT NULL, replaces bigint REFERENCES knowledge);
CREATE INDEX knowledge_by_project ON knowledge(project,domain,revisit);
CREATE TABLE cycles(kind text, slot text, started timestamptz NOT NULL DEFAULT clock_timestamp(), completed timestamptz,
  info jsonb NOT NULL DEFAULT '{}', PRIMARY KEY(kind,slot));
CREATE TABLE observation(id uuid PRIMARY KEY, revision text NOT NULL, started timestamptz NOT NULL DEFAULT clock_timestamp(),
  deadline timestamptz NOT NULL, plan jsonb NOT NULL, closed timestamptz);
CREATE UNIQUE INDEX one_pilot ON observation((true)) WHERE closed IS NULL;

CREATE FUNCTION immutable_record() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'immutable'; END;
$$;
DO $$
DECLARE item text;
BEGIN
  FOREACH item IN ARRAY ARRAY['briefs','outputs','reviews','deliveries','events','commands','knowledge'] LOOP
    EXECUTE format('CREATE TRIGGER immutable BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION immutable_record()',item);
  END LOOP;
END $$;
CREATE FUNCTION task_transition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.state IN ('accepted','cancelled','failed') OR
 (NEW.project,NEW.version,NEW.generation,NEW.step,NEW.actor,NEW.input_hash,NEW.depends) IS DISTINCT FROM
 (OLD.project,OLD.version,OLD.generation,OLD.step,OLD.actor,OLD.input_hash,OLD.depends) THEN RAISE EXCEPTION 'frozen'; END IF;
 IF NEW.state <> OLD.state AND NEW.state NOT IN ('cancelled','paused','failed','reconcile') AND NOT (
   OLD.state IN ('waiting','retry','paused','review') AND NEW.state='ready' OR
   OLD.state='ready' AND NEW.state='assigned' OR OLD.state='assigned' AND NEW.state='running' OR
   OLD.state='running' AND NEW.state IN ('accepted','retry')
 ) THEN RAISE EXCEPTION 'transition'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER states BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION task_transition();
