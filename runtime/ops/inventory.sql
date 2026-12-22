-- One incident snapshot per side. Export only table names and opaque identities/digests.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL ROLE "bc-core";
SET LOCAL search_path=pg_catalog;
SELECT 'time',floor(extract(epoch FROM transaction_timestamp())*1000)::bigint;
SELECT 'office',EXISTS(SELECT FROM pg_class WHERE relnamespace='public'::regnamespace
  AND relkind IN ('r','p') AND relname ~ '^office_');
SELECT 'recovery',count(*) FROM pg_attribute WHERE attrelid=to_regclass('public.office_attempts')
 AND attname IN ('job_version','revoked','decision') AND NOT attisdropped;
WITH wanted(name,keys,payload) AS (VALUES
 ('events','seq','project,at,actor,message,details'),
 ('office_messages','id','seq,role,body,at,delivery'),
 ('office_records','job,version','at,kind,data'),
 ('office_attempts','lease','job,stage,started,ended,result'),
 ('office_deliveries','id','title,digest,archive,desktop,mobile,evidence,created'),
 ('office_certificates','job','edition,release,suite,attempt,digest,evidence_hash,plan_hash,revoked,checks,recorded'),
 ('office_jobs','id','stage,state,context,lease,deadline,created,version,paused,cancelled,priority,touched'))
SELECT format($q$
 SELECT %L,'table',''
 UNION ALL
 SELECT %L,encode(sha256(convert_to(jsonb_build_array(%s)::text,'UTF8')),'hex'),
           encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') FROM public.%I t
$q$,name,name,keys,name)
FROM wanted JOIN pg_class ON relname=name AND relnamespace='public'::regnamespace
WHERE relkind IN ('r','p')
 AND NOT EXISTS (SELECT FROM unnest(string_to_array(keys||','||payload,',')) k WHERE NOT EXISTS
    (SELECT FROM pg_attribute WHERE attrelid=pg_class.oid AND attname=k AND NOT attisdropped))
ORDER BY name \gexec
COMMIT;
