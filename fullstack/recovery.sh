# Sourced only by the PID 1 lab runner after isolated FS07.
[[ $BASHPID == 1 && $database == case07 && $(findmnt -no FSTYPE -M /tmp) == tmpfs ]]
fingerprint(){
 {
   sql -d "$1" -c "SELECT table_name,column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position"
   for table in Voucher Receipt Departure User Boarding Vehicle Outbox Review SimCall Revision Invite Session _prisma_migrations;do
     echo "$table"
     sql -d "$1" -c "SELECT to_jsonb(x) FROM \"$table\" x ORDER BY to_jsonb(x)::text"
   done
 } | sha256sum
}
[[ $(sql -d case07 -c 'SELECT count(*) FROM "Receipt"') == 1 ]]
expected=$(fingerprint case07)
[[ $expected != "$(fingerprint product)" ]]
pg pg_dump -Fc -f /tmp/pg/after-payment.dump case07
# A subsequent migration fails after touching old and newly written records.
if sql -d case07 -c 'BEGIN; UPDATE "Voucher" SET seats=1; ALTER TABLE "Receipt" ADD COLUMN test integer; SELECT 1/0; COMMIT;' 2>/tmp/pg/failure;then
 exit 1
fi
grep -q 'division by zero' /tmp/pg/failure
[[ $(fingerprint case07) == "$expected" ]]
pg pg_ctl -D /tmp/pg/data -l /tmp/pg/log -m fast -w restart
[[ $(fingerprint case07) == "$expected" ]]
sql -d postgres -c 'CREATE DATABASE recovered OWNER nobody'
pg pg_restore --exit-on-error --single-transaction --no-owner --role=nobody -d recovered /tmp/pg/after-payment.dump
[[ $(fingerprint recovered) == "$expected" ]]
echo "PASS rollback, database restart and independent restore $expected"
