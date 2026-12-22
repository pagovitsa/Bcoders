# Sourced only inside the private guest. No fixture changes in the GM's product DB.
[[ $BASHPID == 1 && $suite == stock && $database == write_test ]]
testfile=/study/stock/writes.py
stock_rows() {
  sql -d "$database" -c 'SELECT warehouse,sku,available FROM "Stock" ORDER BY 1,2' \
    -c 'SELECT * FROM "Reservation" ORDER BY id' -c 'SELECT * FROM "Transfer" ORDER BY id'
}
before=$(stock_rows)
[[ -n $before ]]
sql -d write_test <<'SQL'
CREATE FUNCTION skip_write() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RETURN NULL; END $$;
CREATE FUNCTION fail_write() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'D049 forced failure'; END $$;
CREATE TRIGGER blocked BEFORE INSERT ON "Reservation" FOR EACH ROW EXECUTE FUNCTION skip_write();
CREATE TRIGGER blocked BEFORE INSERT ON "Transfer" FOR EACH ROW EXECUTE FUNCTION skip_write();
SQL
args=(insert)
qa
[[ $(stock_rows) == "$before" ]]
echo 'PASS D049 skipped inserts left both warehouses unchanged'
sql -d write_test <<'SQL'
DROP TRIGGER blocked ON "Reservation";
DROP TRIGGER blocked ON "Transfer";
CREATE TRIGGER blocked AFTER INSERT ON "Reservation" FOR EACH ROW EXECUTE FUNCTION fail_write();
CREATE TRIGGER blocked AFTER INSERT ON "Transfer" FOR EACH ROW EXECUTE FUNCTION fail_write();
SQL
qa
[[ $(stock_rows) == "$before" ]]
echo 'PASS D049 failed inserts rolled back both warehouses'
sql -d write_test <<'SQL'
DROP TRIGGER blocked ON "Reservation";
DROP TRIGGER blocked ON "Transfer";
CREATE TRIGGER blocked BEFORE UPDATE ON "Reservation" FOR EACH ROW EXECUTE FUNCTION skip_write();
SQL
args=(retry)
qa
held=$(stock_rows)
[[ $held != "$before" ]]
[[ $(sql -d write_test -c 'SELECT count(*) FROM "Reservation" WHERE NOT returned') == 1 ]]
args=(return)
qa
[[ $(stock_rows) == "$held" ]]
echo 'PASS D049 suppressed return rejected'
sql -d write_test -c 'DROP TRIGGER blocked ON "Reservation"'
sql -d write_test -c 'CREATE TRIGGER blocked BEFORE UPDATE ON "Stock" FOR EACH ROW EXECUTE FUNCTION skip_write()'
qa
[[ $(stock_rows) == "$held" ]]
echo 'PASS D049 suppressed restock rejected'
sql -d write_test -c 'DROP TRIGGER blocked ON "Stock"'
args=(restore)
qa
[[ $(sql -d write_test -c 'SELECT count(*) FROM "Reservation" WHERE NOT returned') == 0 ]]
[[ $(sql -d write_test -c "SELECT available FROM \"Stock\" WHERE warehouse='a' AND sku='P1'") == 1 ]]
[[ $(sql -d write_test -c 'SELECT available FROM "Stock" WHERE sku=$$P2$$ ORDER BY warehouse') == $'7\n3' ]]
[[ $(sql -d write_test -c 'SELECT count(*) FROM "Transfer"') == 1 ]]
[[ $(sql -d write_test -c 'SELECT count(*) FROM "Reservation"') == 1 ]]
echo 'PASS D049 retry and return persisted once'
