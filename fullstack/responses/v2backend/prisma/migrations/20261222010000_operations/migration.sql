BEGIN;
ALTER TABLE "User" ADD COLUMN active boolean NOT NULL DEFAULT true;
ALTER TABLE "Departure" ADD COLUMN pool text;
UPDATE "Departure" SET pool=id;
ALTER TABLE "Departure" ALTER COLUMN pool SET NOT NULL;
CREATE INDEX "Departure_pool_idx" ON "Departure"(pool);
ALTER TABLE "Voucher"
  ADD COLUMN "originalOut" text, ADD COLUMN "originalBack" text,
  ADD COLUMN "ttlSeconds" integer CHECK ("ttlSeconds" BETWEEN 1 AND 900),
  ADD COLUMN "expiresAt" timestamp(3), ADD COLUMN "createdAt" timestamp(3),
  ADD COLUMN status text NOT NULL DEFAULT 'confirmed' CHECK(status IN ('held','confirmed','expired','cancelled','refunded')),
  ADD COLUMN paid boolean NOT NULL DEFAULT false,
  ADD COLUMN "serviceCents" integer NOT NULL DEFAULT 0 CHECK("serviceCents" >= 0),
  ADD COLUMN "onboardCents" integer NOT NULL DEFAULT 0 CHECK("onboardCents" >= 0),
  ADD UNIQUE(tenant,code);
UPDATE "Voucher" v SET "originalOut"=v."outboundId", "originalBack"=v."returnId", "createdAt"=o."createdAt"
 FROM "Outbox" o WHERE v.code=o.code;
CREATE TABLE "Invite" (
 token text PRIMARY KEY, tenant text NOT NULL, partner text NOT NULL CHECK(partner <> tenant),
 "departureId" text UNIQUE NOT NULL, "expiresAt" timestamp(3) NOT NULL,
 FOREIGN KEY(tenant,"departureId") REFERENCES "Departure"(tenant,id)
);
CREATE TABLE "Revision" (tenant text PRIMARY KEY, version integer NOT NULL DEFAULT 1);
INSERT INTO "Revision"(tenant) SELECT DISTINCT tenant FROM "User";
CREATE FUNCTION advance_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO "Revision"(tenant) VALUES(NEW.tenant)
 ON CONFLICT(tenant) DO UPDATE SET version="Revision".version+1;
 RETURN NEW;
END $$;
CREATE TRIGGER staff_changed AFTER INSERT OR UPDATE ON "User" FOR EACH ROW EXECUTE FUNCTION advance_revision();
CREATE TRIGGER vehicle_changed AFTER INSERT OR UPDATE ON "Vehicle" FOR EACH ROW EXECUTE FUNCTION advance_revision();
CREATE TRIGGER departure_changed AFTER INSERT OR UPDATE ON "Departure" FOR EACH ROW EXECUTE FUNCTION advance_revision();
CREATE TRIGGER voucher_changed AFTER INSERT OR UPDATE ON "Voucher" FOR EACH ROW EXECUTE FUNCTION advance_revision();
CREATE TABLE "Boarding" (
 code text NOT NULL, tenant text NOT NULL, "departureId" text NOT NULL, "driverId" text NOT NULL,
 "createdAt" timestamp(3), PRIMARY KEY(code,"departureId"),
 FOREIGN KEY(tenant,code) REFERENCES "Voucher"(tenant,code),
 FOREIGN KEY(tenant,"driverId") REFERENCES "User"(tenant,id),
 FOREIGN KEY(tenant,"departureId") REFERENCES "Departure"(tenant,id)
);
-- V1 did not retain scan timestamps. Preserve unknown times as NULL.
INSERT INTO "Boarding"(code,tenant,"departureId","driverId")
 SELECT v.code,v.tenant,d.id,d."driverId" FROM "Voucher" v JOIN "Departure" d ON d.tenant=v.tenant AND d.id=ANY(v.boarded);
CREATE TABLE "Receipt" (
 id text PRIMARY KEY, tenant text NOT NULL, code text UNIQUE NOT NULL, number serial UNIQUE NOT NULL,
 "transactionId" text NOT NULL, "serviceCents" integer NOT NULL CHECK("serviceCents">0),
 "onboardCents" integer NOT NULL CHECK("onboardCents">=0),
 "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(tenant,"transactionId"), FOREIGN KEY(tenant,code) REFERENCES "Voucher"(tenant,code)
);
CREATE TABLE "Review" (
 code text PRIMARY KEY, tenant text NOT NULL,"transactionId" text NOT NULL,
 "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(tenant,"transactionId"), FOREIGN KEY(tenant,code) REFERENCES "Voucher"(tenant,code)
);
CREATE TABLE "SimCall" (
 code text NOT NULL, tenant text NOT NULL, kind text NOT NULL CHECK(kind IN ('receipt','refund')),
 "transactionId" text NOT NULL, "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(code,kind), FOREIGN KEY(tenant,code) REFERENCES "Voucher"(tenant,code)
);
COMMIT;
