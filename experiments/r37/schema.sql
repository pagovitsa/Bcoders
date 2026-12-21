-- Disposable R37 database only. Select the newest decision before filtering revocation.
CREATE TABLE notes(
 project text NOT NULL, code text NOT NULL, generation int NOT NULL,
 audience text NOT NULL, topic text NOT NULL, symbol text NOT NULL, body text NOT NULL,
 terms tsvector NOT NULL, starts int NOT NULL DEFAULT 0, ends int NOT NULL DEFAULT 100,
 state text NOT NULL DEFAULT 'current', CHECK(starts<ends),
 UNIQUE(project,code,generation,body)
);
CREATE INDEX note_scope ON notes(project,code,generation DESC);
-- Transfer grants can only refer to an independently curated public pattern.
CREATE TABLE patterns(pattern_key text PRIMARY KEY, public_text text NOT NULL);
CREATE TABLE transfer(
 source_project text, target_project text, code text, generation int, audience text,
 summary text NOT NULL, verified boolean NOT NULL, revoked boolean NOT NULL DEFAULT false,
 PRIMARY KEY (source_project,target_project,code,generation,audience)
);
CREATE TABLE receipts(
 batch text, request_key text, lease int, worker text NOT NULL, answer jsonb NOT NULL,
 PRIMARY KEY(batch,request_key)
);
CREATE TABLE ownership(batch text PRIMARY KEY,lease int,worker text);
CREATE FUNCTION visible(p text,who text)
RETURNS SETOF notes LANGUAGE SQL STABLE AS $$
 WITH ranked AS (
   SELECT n.*,max(generation) OVER (PARTITION BY code) newest,
     count(*) OVER(PARTITION BY code,generation) simultaneous
   FROM notes n WHERE n.project=p AND starts<=50
 )
 SELECT project,code,generation,audience,topic,symbol,body,terms,starts,ends,state
 FROM ranked WHERE generation=newest AND simultaneous=1 AND ends>50 AND state='current'
   AND who IN ('author','review','design') AND audience IN ('all',who)
$$;
CREATE FUNCTION retrieve(p text,who text,q text) RETURNS json LANGUAGE SQL STABLE AS $$
 WITH words AS (
  SELECT to_tsquery('simple',string_agg(quote_literal(t),' | ')) AS request
  FROM unnest(tsvector_to_array(to_tsvector('simple',q))) t
 )
 SELECT coalesce(json_agg(json_build_array(code,topic,symbol,body,
     coalesce(ts_rank_cd(terms,request),0),generation) ORDER BY code),'[]')
 FROM visible(p,who) CROSS JOIN words
$$;
-- Approved transfer never copies private source text. Both projects are explicit.
CREATE FUNCTION portable(p text,who text) RETURNS json LANGUAGE SQL STABLE AS $$
 SELECT coalesce(json_agg(d.public_text ORDER BY t.code),'[]')
 FROM transfer t JOIN patterns d ON t.summary=d.pattern_key WHERE t.target_project=p AND t.audience=who AND t.verified AND NOT t.revoked
   AND EXISTS(SELECT 1 FROM visible(t.source_project,who) v WHERE v.code=t.code AND v.generation=t.generation)
$$;
