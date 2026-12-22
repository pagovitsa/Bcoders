-- Deliberately older qualification with intact bindings.
SELECT gen_random_uuid() AS job, gen_random_uuid() AS lease, encode(sha256('archive'),'hex') AS digest,
 encode(sha256('source'),'hex') AS source \gset
BEGIN;
INSERT INTO office_messages(id,role,body) VALUES(:'job','owner','fixture-private-message');
INSERT INTO office_jobs(id,stage,state,context) VALUES(:'job','quality','done',
 '{"plan":{"goal":"fixture"},"criteriaHash":"criteria","author":{"source":"source"}}');
INSERT INTO office_records(job,version,kind,data) VALUES(:'job',1,'delivery','{}');
INSERT INTO office_attempts(lease,job,stage,ended,result) VALUES(:'lease',:'job','quality',now(),
 jsonb_build_object('digest',:'digest','checks',2));
INSERT INTO office_deliveries(id,title,digest,archive,desktop,mobile,evidence)
 VALUES(:'job','fixture',:'digest','archive','','',jsonb_build_object('edition','old','qualification','prior',
 'qa',1,'review',1,'sourceHash',:'source','binding',jsonb_build_object('attempt',:'lease',
 'source',:'source','artifact',:'digest','criteria','criteria')));
INSERT INTO office_certificates(job,edition,release,suite,attempt,digest,evidence_hash,plan_hash,checks)
 SELECT j.id,'old','prior','suite',:'lease',d.digest,sha256(convert_to(d.evidence::text,'UTF8')),
 sha256(convert_to((j.context->'plan')::text,'UTF8')),'{"passed":true}' FROM office_jobs j
 JOIN office_deliveries d USING(id) WHERE j.id=:'job';
COMMIT;
