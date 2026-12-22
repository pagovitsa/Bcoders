-- PostgreSQL 16, search_path=public. Ignore unrelated extensions and HQ triggers.
WITH core AS (
 SELECT oid,relname,relkind,relrowsecurity FROM pg_class
 WHERE relnamespace='public'::regnamespace AND relname IN
 ('migrations','control','roles','briefs','runs','tasks','attempts','outputs','reviews','deliveries',
  'events','commands','knowledge','cycles','observation')
), parts(v) AS (
 SELECT jsonb_build_array('table',relname,relkind,relrowsecurity) FROM core
 UNION ALL
 SELECT jsonb_build_array('column',relname,attnum,attname,format_type(atttypid,atttypmod),
    attnotnull,attidentity,pg_get_expr(adbin,adrelid))
 FROM core JOIN pg_attribute ON attrelid=core.oid
 LEFT JOIN pg_attrdef ON adrelid=attrelid AND adnum=attnum
 WHERE attnum>0 AND NOT attisdropped
 UNION ALL
 SELECT jsonb_build_array('constraint',relname,conname,pg_get_constraintdef(c.oid))
 FROM core JOIN pg_constraint c ON conrelid=core.oid
 UNION ALL
 SELECT jsonb_build_array('index',relname,indisvalid,pg_get_indexdef(indexrelid))
 FROM core JOIN pg_index ON indrelid=core.oid
 UNION ALL
 SELECT jsonb_build_array('trigger',relname,tgenabled,pg_get_triggerdef(t.oid),pg_get_functiondef(tgfoid))
 FROM core JOIN pg_trigger t ON tgrelid=core.oid WHERE NOT tgisinternal AND NOT (relname='control' AND tgname='office_pause_change' AND tgfoid IS NOT DISTINCT FROM to_regprocedure('public.office_pause()'))
)
SELECT encode(sha256(convert_to(string_agg(v::text,E'\n' ORDER BY v::text COLLATE "C"),'UTF8')),'hex') AS fingerprint FROM parts
