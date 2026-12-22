#!/bin/bash
# Sourced only inside test-upgrade.sh's private tmpfs namespace.
[[ ${BASH_SOURCE[0]} != "$0" && $(findmnt -no FSTYPE /var/lib/bc-pg) == tmpfs ]] || exit 64
[[ $(sql -c 'SHOW data_directory') == /var/lib/bc-pg/fixture ]]
export PGDATABASE=studio
core(){ sql -c 'SET ROLE "bc-core"' "$@"; }
backup(){ pg bash "$rt/ops/backup.sh" "$@"; }
compare(){
 local result
 result=$(backup restore-test)
 python3 -I - "$result" "$1" <<'PY'
import json,sys
d=json.loads(sys.argv[1])
case=sys.argv[2]
assert d['integrity'] and d['rollback'] and d['incompatible_rejected'] and d['paused']
assert 'fixture-private-message' not in sys.argv[1]
if case=='offline':
    assert d['office_status']=='unavailable' and d['events_lost'] is None and d['rpo_ms'] is None
    assert not d['within_target'] and not any(d['office'].values())
else:
    assert d['events_lost']==int(case=='core')
    assert d['within_target']==(case not in ('partial','columns'))
    if case=='legacy':
        assert d['office_status']=='not_applicable'
    elif case=='partial':
        assert d['office_status']=='partial' and d['office']['office_records'] is None
    elif case=='columns':
        assert d['office_status']=='partial'
        for name in ('messages','attempts','deliveries','certificates'):
            assert d['office']['office_'+name] is None
    else:
        assert d['office_status']=='complete'
        for name,value in d['office'].items():
            changed=case=='changes' and name=='office_attempts'
            replaced=case=='changes' and name=='office_records'
            assert value==dict(missing=int(case=='hq' or replaced),changed=int(changed),backup_only=int(replaced)),(name,value)
if case in ('hq','core'): print(json.dumps(d))
print(case,'OK')
PY
}
protected(){
 core -c "SELECT encode(sha256(convert_to(jsonb_build_array(
  (SELECT jsonb_agg(d) FROM deliveries d),(SELECT jsonb_agg(o ORDER BY task) FROM outputs o),
  (SELECT jsonb_agg(m ORDER BY id) FROM migrations m WHERE id<='002.sql'),
  (SELECT (to_jsonb(c)-'backup'-'ai') || jsonb_build_object('ai',ai - ARRAY['reserve','remaining','allowed','reason','reasons']) FROM control c))::text,'UTF8')),'hex')"
}
for reserve in 0 10; do
 core -c 'CREATE TABLE migrations(id text PRIMARY KEY,hash text NOT NULL, applied timestamptz DEFAULT now())'
 sed 's/"reserve":10/"reserve":'$reserve'/' "$rt/db/001.sql" > prev.sql
 for id in 001 002; do
  file=$rt/db/$id.sql
  if [[ $id == 001 ]]; then file=prev.sql; fi
  hash=$(sha256sum "$file" | cut -d' ' -f1)
  core -f - -c "INSERT INTO migrations VALUES ('$id.sql','$hash')" < "$file"
 done
 core -f "$rt/tests/upgrade-seed.sql"
 before=$(protected)
 backup backup
 compare legacy
 old=(backups/[0-9]*Z)
 sql -d postgres -c 'DROP DATABASE studio' -c 'CREATE DATABASE studio OWNER "bc-core"'
 pg pg_restore -w --single-transaction --no-owner --no-acl --role=bc-core -d studio "${old[-1]}/studio.dump"
 (
  cd "$rt"
  runuser -u bc-core -- /opt/bcoders/node/bin/node --input-type=module -e 'import {tx,migrateSchema,pool} from "./db.mjs";await tx(migrateSchema);await pool.end()'
 )
 [[ $(protected) == "$before" && $(core -c "SELECT (NOT ai ? 'reserve' AND ai->>'allowed'='false' AND ai->'reasons'='[\"AUTH_REQUIRED\"]'::jsonb) FROM control") == t ]]
 backup backup
 compare legacy
 if [[ $reserve == 0 ]]; then
  sql -d postgres -c 'DROP DATABASE studio' -c 'CREATE DATABASE studio OWNER "bc-core"'
 fi
done
core -f "$office/schema.sql"
backup backup
compare none
core -f "$rt/tests/hq-seed.sql"
compare hq
backup backup
compare none
core -c "INSERT INTO events(actor,message) VALUES('probe','T13')"
compare core
backup backup
core -c "UPDATE office_records SET version=2" -c "UPDATE office_attempts SET decision='{}',revoked=true,ended=ended+interval '1 second'"
compare changes
core -c 'ALTER TABLE office_records RENAME TO office_records_missing'
compare partial
core -c 'ALTER TABLE office_records_missing RENAME TO office_records'
for item in office_messages.body office_attempts.decision office_deliveries.archive office_certificates.evidence_hash; do
 core -c "ALTER TABLE ${item%.*} RENAME COLUMN ${item#*.} TO missing"
done
compare columns
for item in office_messages.body office_attempts.decision office_deliveries.archive office_certificates.evidence_hash; do
 core -c "ALTER TABLE ${item%.*} RENAME COLUMN missing TO ${item#*.}"
done
sql -d postgres -c 'ALTER DATABASE studio RENAME TO unavailable'
compare offline
sql -d postgres -c 'ALTER DATABASE unavailable RENAME TO studio'
source "$rt/ops/test-retention.sh"
backup standby
core -c "UPDATE office_certificates SET checks='{}'"
backup backup
if backup restore-test >fault 2>&1; then exit 1; fi
grep -q 'HQ certificate mismatch' fault
all=(backups/[0-9]*Z)
printf x >> "${all[-1]}/studio.dump"
if backup restore-test >fault 2>&1; then exit 1; fi
grep -q 'studio.dump: FAILED' fault
core -c "UPDATE migrations SET hash=repeat('a',64) WHERE id='001.sql'"
if backup backup >fault 2>&1; then exit 1; fi
grep -q 'schema incompatible' fault
echo 'T13 HQ · OK'
