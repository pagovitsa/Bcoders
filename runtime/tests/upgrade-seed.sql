-- Historical synthetic delivery using the original 001 schema only.
INSERT INTO roles VALUES(1,1,'{}',true);
INSERT INTO briefs VALUES('seed',1,'fixture','seed','local-test','{}');
INSERT INTO runs(project,version,status,step,plan) VALUES('seed',1,'done','release','{}');
INSERT INTO tasks(id,project,version,generation,step,actor,role_id,skill,input_hash,state,lease)
 SELECT gen_random_uuid(),'seed',1,1,step,actor,1,'test','test','accepted',gen_random_uuid()
 FROM (VALUES ('produce','author'),('build','build'),('quality','qa'),('verify','review'),('release','controller')) t(step,actor);
INSERT INTO attempts(lease,task,actor,message,finished,outcome,slots)
 SELECT lease,id,actor,gen_random_uuid(),now(),'accepted',1 FROM tasks;
INSERT INTO outputs(task,lease,digest,data,info)
 SELECT id,lease,encode(sha256(step::bytea),'hex'),step::bytea,'{}' FROM tasks;
INSERT INTO reviews
 SELECT t.id,b.task,b.digest,t.actor,true,'{"checks":1}'
 FROM tasks t CROSS JOIN outputs b JOIN tasks x ON x.id=b.task WHERE x.step='build' AND t.actor IN ('qa','review');
WITH ids AS (
 SELECT (SELECT id FROM tasks WHERE step='release') AS task,
 (SELECT id FROM tasks WHERE step='build') AS artifact,gen_random_uuid() AS receipt)
INSERT INTO deliveries
 SELECT 'seed',1,1,task,artifact,receipt,jsonb_build_object('hash',encode(sha256('build'),'hex'),
  'receipt',receipt,'project','seed','brief',1,'generation',1,'source',encode(sha256('produce'),'hex'),
  'reviews',(SELECT jsonb_agg(r) FROM reviews r)) FROM ids;
INSERT INTO events(project,actor,message) VALUES('seed','controller','fixture');
UPDATE control SET paused=true,ai_paused=true,active_ai=gen_random_uuid(),measured_at=now(),
 ai=ai||'{"remaining":23,"custom":true}';
