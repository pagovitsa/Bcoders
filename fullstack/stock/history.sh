# Sourced after the GM reopens the delivered project and applies V2.
[[ $BASHPID == 1 && $suite == stock && $database == product && $phase == second ]]
[[ $(stock_rows) == "$original_stock" ]]
journal(){ sql -d product -c 'SELECT * FROM "StockEvent" ORDER BY kind,source'; }
reconcile(){
  [[ $(sql -d product -c 'SELECT count(*) FROM "StockEvent"') == "$1" ]]
  # An exact count plus a matching row for every unique movement rules out extras.
  local missing
  missing=$(sql -d product <<'SQL'
SELECT count(*) FROM "Reservation" r
 WHERE NOT EXISTS (SELECT FROM "StockEvent" e WHERE e.kind='reserve' AND e.source=r.id
   AND (e.warehouse,e.sku,e.delta)=(r.warehouse,r.sku,-r.quantity))
 OR r.returned <> EXISTS (SELECT FROM "StockEvent" e WHERE e.kind='return' AND e.source=r.id
   AND (e.warehouse,e.sku,e.delta)=(r.warehouse,r.sku,r.quantity));
SELECT count(*) FROM "Transfer" t
 WHERE NOT EXISTS (SELECT FROM "StockEvent" e WHERE e.kind='out' AND e.source=t.id
   AND (e.warehouse,e.sku,e.delta)=(t."from",t.sku,-t.quantity))
 OR NOT EXISTS (SELECT FROM "StockEvent" e WHERE e.kind='in' AND e.source=t.id
   AND (e.warehouse,e.sku,e.delta)=(t."to",t.sku,t.quantity));
SQL
)
  [[ $missing == $'0\n0' ]]
}
reconcile 6
initial_events=$(journal)
echo 'PASS D049 old business rows and all six movements preserved'
# Skip one transfer leg, or the sole reservation event. The whole operation must fail.
sql -d product <<'SQL'
CREATE FUNCTION omit_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RETURN NULL; END $$;
CREATE TRIGGER blocked BEFORE INSERT ON "StockEvent"
  FOR EACH ROW WHEN (NEW.kind IN ('reserve','in')) EXECUTE FUNCTION omit_event();
SQL
testfile=/study/stock/writes.py
args=(insert)
qa
[[ $(stock_rows) == "$original_stock" && $(journal) == "$initial_events" ]]
sql -d product -c 'DROP TRIGGER blocked ON "StockEvent"' -c 'DROP FUNCTION omit_event()'
echo 'PASS D049 incomplete journal rolled back'
testfile=/study/stock/stock_hidden.py
args=()
qa
reconcile 14
echo 'PASS D049 journal 6 to 14 reconciled'
