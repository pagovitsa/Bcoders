BEGIN;
LOCK TABLE "Reservation", "Transfer" IN SHARE ROW EXCLUSIVE MODE;
CREATE TABLE "StockEvent" (
  kind text NOT NULL CHECK (kind IN ('reserve','return','out','in')),
  source text NOT NULL,
  warehouse text NOT NULL,
  sku text NOT NULL,
  delta integer NOT NULL CHECK (delta <> 0),
  PRIMARY KEY (kind,source),
  FOREIGN KEY (warehouse,sku) REFERENCES "Stock" ON UPDATE CASCADE
);

INSERT INTO "StockEvent" (kind,source,warehouse,sku,delta)
  SELECT 'reserve', id, warehouse, sku, -quantity FROM "Reservation"
  UNION ALL SELECT 'return', id, warehouse, sku, quantity FROM "Reservation" WHERE returned
  UNION ALL SELECT 'out', id, "from", sku, -quantity FROM "Transfer"
  UNION ALL SELECT 'in', id, "to", sku, quantity FROM "Transfer";

CREATE FUNCTION stock_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  written integer;
  required integer := 1;
BEGIN
  IF TG_TABLE_NAME = 'Transfer' THEN
    required := 2;
    INSERT INTO "StockEvent" VALUES
      ('out', NEW.id, NEW."from", NEW.sku, -NEW.quantity),
      ('in', NEW.id, NEW."to", NEW.sku, NEW.quantity);
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO "StockEvent" VALUES ('reserve', NEW.id, NEW.warehouse, NEW.sku, -NEW.quantity);
  ELSE
    INSERT INTO "StockEvent" VALUES ('return', NEW.id, NEW.warehouse, NEW.sku, NEW.quantity);
  END IF;
  GET DIAGNOSTICS written = ROW_COUNT;
  IF written <> required THEN
    RAISE EXCEPTION 'incomplete stock journal';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER reserve_event AFTER INSERT ON "Reservation"
  FOR EACH ROW EXECUTE FUNCTION stock_event();
CREATE TRIGGER return_event AFTER UPDATE OF returned ON "Reservation"
  FOR EACH ROW WHEN (NOT OLD.returned AND NEW.returned) EXECUTE FUNCTION stock_event();
CREATE TRIGGER transfer_event AFTER INSERT ON "Transfer"
  FOR EACH ROW EXECUTE FUNCTION stock_event();
COMMIT;
