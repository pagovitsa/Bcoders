-- Run only against the private, freshly restored database.
SET search_path=pg_catalog,public;
DO $$
BEGIN
 IF current_database() <> 'restore_test' OR (SELECT count(*) FROM control) <> 1
 OR EXISTS (
   SELECT FROM outputs o JOIN tasks t ON t.id=o.task JOIN attempts a ON a.lease=o.lease
   WHERE t.state <> 'accepted' OR a.task <> o.task OR a.outcome IS DISTINCT FROM 'accepted'
     OR (t.step IN ('build','produce') AND encode(sha256(o.data),'hex') IS DISTINCT FROM o.digest)
 ) OR EXISTS (
   SELECT FROM tasks t LEFT JOIN outputs o ON o.task=t.id
   WHERE t.state='accepted' AND o.task IS NULL
 ) OR EXISTS (
   SELECT FROM runs r LEFT JOIN deliveries d USING(project,version,generation)
   WHERE r.status='done' AND r.kind='project' AND d.project IS NULL
 ) THEN RAISE EXCEPTION 'Ασυμφωνία κατάστασης εργασιών'; END IF;

 IF EXISTS (
   SELECT FROM deliveries d
   JOIN outputs o ON o.task=d.artifact
   JOIN tasks b ON b.id=d.artifact
   JOIN tasks t ON t.id=d.task
   WHERE (b.project,b.version,b.generation,b.step,b.actor) <> (d.project,d.version,d.generation,'build','build')
   OR (t.project,t.version,t.generation,t.step,t.actor) <> (d.project,d.version,d.generation,'release','controller')
   OR d.manifest->>'hash' IS DISTINCT FROM o.digest
   OR d.manifest->>'receipt' IS DISTINCT FROM d.receipt::text
   OR d.manifest->>'project' IS DISTINCT FROM d.project
   OR d.manifest->>'brief' IS DISTINCT FROM d.version::text
   OR d.manifest->>'generation' IS DISTINCT FROM d.generation::text
   OR NOT EXISTS (
     SELECT FROM tasks s JOIN outputs src ON src.task=s.id
     WHERE (s.project,s.version,s.generation,s.step)=(d.project,d.version,d.generation,'produce')
     AND src.digest=d.manifest->>'source'
   )
   OR 2 <> (
     SELECT count(DISTINCT r.reviewer) FROM reviews r JOIN tasks v ON v.id=r.task
     WHERE r.artifact=d.artifact AND r.digest=o.digest AND r.passed AND (r.evidence->>'checks')::int>0
     AND v.state='accepted' AND v.actor=r.reviewer AND (v.actor,v.step) IN (('qa','quality'),('review','verify'))
     AND (v.project,v.version,v.generation)=(d.project,d.version,d.generation)
     AND d.manifest->'reviews' @> jsonb_build_array(jsonb_build_object('task',r.task,'reviewer',r.reviewer,
         'artifact',r.artifact,'digest',r.digest,'passed',true))
   )
 ) THEN RAISE EXCEPTION 'Ασυμφωνία πακέτου ή εγκρίσεων'; END IF;
END $$;
