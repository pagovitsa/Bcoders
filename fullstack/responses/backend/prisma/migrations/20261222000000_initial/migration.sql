CREATE TABLE "User" (
 id text PRIMARY KEY, tenant text NOT NULL, username text UNIQUE NOT NULL,
 password text NOT NULL, role text NOT NULL CHECK (role IN ('admin','staff','driver')),
 UNIQUE(tenant,id)
);
CREATE TABLE "Session" (
 token text PRIMARY KEY, "userId" text NOT NULL REFERENCES "User" ON DELETE CASCADE ON UPDATE CASCADE,
 expires timestamp(3) NOT NULL
);
CREATE TABLE "Vehicle" (
 id text PRIMARY KEY, tenant text NOT NULL, name text NOT NULL,
 capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 200),
 UNIQUE(tenant,id), UNIQUE(tenant,name)
);
CREATE TABLE "Departure" (
 id text PRIMARY KEY, tenant text NOT NULL, name text NOT NULL,
 "vehicleId" text NOT NULL, "driverId" text NOT NULL, "startsAt" timestamp(3) NOT NULL,
 capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 200),
 available integer NOT NULL CHECK (available BETWEEN 0 AND capacity),
 UNIQUE(tenant,id), UNIQUE(tenant,"vehicleId","startsAt"), UNIQUE(tenant,"driverId","startsAt"),
 FOREIGN KEY(tenant,"vehicleId") REFERENCES "Vehicle"(tenant,id) ON UPDATE CASCADE,
 FOREIGN KEY(tenant,"driverId") REFERENCES "User"(tenant,id) ON UPDATE CASCADE
);
CREATE TABLE "Voucher" (
 code text PRIMARY KEY, tenant text NOT NULL, "staffId" text NOT NULL, key text NOT NULL,
 seats integer NOT NULL CHECK (seats BETWEEN 1 AND 200),
 "outboundId" text NOT NULL, "returnId" text NOT NULL,
 boarded text[] NOT NULL DEFAULT ARRAY[]::text[],
 CHECK ("outboundId" <> "returnId" AND boarded <@ ARRAY["outboundId","returnId"]),
 UNIQUE(tenant,"staffId",key),
 FOREIGN KEY(tenant,"staffId") REFERENCES "User"(tenant,id) ON UPDATE CASCADE,
 FOREIGN KEY(tenant,"outboundId") REFERENCES "Departure"(tenant,id) ON UPDATE CASCADE,
 FOREIGN KEY(tenant,"returnId") REFERENCES "Departure"(tenant,id) ON UPDATE CASCADE
);
CREATE TABLE "Outbox" (
 code text PRIMARY KEY REFERENCES "Voucher" ON UPDATE CASCADE,
 "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
