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
