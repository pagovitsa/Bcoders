CREATE TABLE "User" (
 id text PRIMARY KEY, username text UNIQUE NOT NULL, password text NOT NULL,
 role text NOT NULL, warehouse text,
 CHECK ((role='manager' AND warehouse IS NULL) OR
        (role='clerk' AND warehouse IS NOT NULL AND warehouse IN ('a','b')))
);
CREATE TABLE "Session" (
 token text PRIMARY KEY, "userId" text NOT NULL REFERENCES "User" ON DELETE CASCADE ON UPDATE CASCADE,
 expires timestamp(3) NOT NULL
);
CREATE TABLE "Stock" (
 warehouse text NOT NULL CHECK(warehouse IN ('a','b')), sku text NOT NULL,
 available integer NOT NULL CHECK(available >= 0), PRIMARY KEY(warehouse,sku)
);
CREATE TABLE "Reservation" (
 id text PRIMARY KEY, warehouse text NOT NULL, sku text NOT NULL,
 quantity integer NOT NULL CHECK(quantity > 0), key text NOT NULL,
 "userId" text NOT NULL REFERENCES "User" ON UPDATE CASCADE,
 returned boolean NOT NULL DEFAULT false, UNIQUE("userId",key),
 FOREIGN KEY(warehouse,sku) REFERENCES "Stock" ON UPDATE CASCADE
);
CREATE TABLE "Transfer" (
 id text PRIMARY KEY, "from" text NOT NULL, "to" text NOT NULL CHECK ("to" <> "from"),
 sku text NOT NULL, quantity integer NOT NULL CHECK(quantity > 0), key text NOT NULL,
 "userId" text NOT NULL REFERENCES "User" ON UPDATE CASCADE,
 UNIQUE("userId",key),
 FOREIGN KEY("from",sku) REFERENCES "Stock" ON UPDATE CASCADE,
 FOREIGN KEY("to",sku) REFERENCES "Stock" ON UPDATE CASCADE
);
