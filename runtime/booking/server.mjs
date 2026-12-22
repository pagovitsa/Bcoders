import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";

process.umask(0o077);
const host = "127.0.0.1";
const port = Number(process.env.PORT ?? 39127);
const out = resolve(process.env.OUT_DIR ?? "./out");
const database = resolve(process.env.DB_PATH ?? "./hotel.sqlite");
const adminFile = resolve(process.env.ADMIN_FILE ?? "./owner.key");
if (database === adminFile || [database, adminFile].some(file => file.startsWith(out + sep))) {
  throw Error("Keep separate private files outside OUT_DIR");
}

const token = () => randomBytes(32).toString("hex");
const digest = value => createHash("sha256").update(value).digest();
const today = () => new Date().toISOString().slice(0, 10);

function privateFile(file) {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.getuid() || (stat.mode & 0o777) !== 0o600) {
    throw Error("Expected a private 0600 file owned by the service user");
  }
}

function ensureFile(file, initial) {
  try {
    writeFileSync(file, initial, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  privateFile(file);
}
ensureFile(adminFile, token() + "\n");
ensureFile(database, "");
const owner = readFileSync(adminFile, "utf8").trim();
if (!/^[a-f0-9]{64}$/.test(owner)) throw Error("Invalid owner credential");
const ownerBasic = "Basic " + Buffer.from("owner:" + owner).toString("base64");

const rooms = [
  { id: "cove", capacity: 2, sea: true, rate: 90 },
  { id: "pine", capacity: 4, sea: false, rate: 125 },
  { id: "terrace", capacity: 5, sea: true, rate: 180 },
];

const db = new DatabaseSync(database);
db.exec("PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL");

function write(action) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = action();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}

write(() => {
  const { user_version: version } = db.prepare("PRAGMA user_version").get();
  if (version === 1) return;
  if (version !== 0) throw Error("Unknown hotel schema");
  db.exec(`
    CREATE TABLE guests(id TEXT PRIMARY KEY, expires INTEGER NOT NULL) STRICT;
    CREATE TABLE bookings(
      id TEXT PRIMARY KEY, guest TEXT NOT NULL REFERENCES guests(id), key TEXT NOT NULL,
      room TEXT NOT NULL, arrival TEXT NOT NULL, departure TEXT NOT NULL,
      guests INTEGER NOT NULL CHECK(guests BETWEEN 1 AND 5),
      rate INTEGER NOT NULL,
      nights INTEGER GENERATED ALWAYS AS (julianday(departure)-julianday(arrival)) STORED NOT NULL
        CHECK(nights BETWEEN 1 AND 14),
      total INTEGER GENERATED ALWAYS AS (rate*nights) STORED NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','cancelled')),
      UNIQUE(guest,key),
      CHECK(date(arrival)=arrival AND date(departure)=departure),
      CHECK((room='cove' AND rate=90 AND guests<=2) OR
            (room='pine' AND rate=125 AND guests<=4) OR
            (room='terrace' AND rate=180 AND guests<=5))
    ) STRICT;
    CREATE INDEX occupied ON bookings(room,arrival,departure) WHERE status='active';
    CREATE TRIGGER no_overlap BEFORE INSERT ON bookings
      WHEN EXISTS(SELECT 1 FROM bookings WHERE status='active' AND room=NEW.room
        AND departure>NEW.arrival AND arrival<NEW.departure)
      BEGIN SELECT RAISE(ABORT,'occupied'); END;
    CREATE TRIGGER immutable_stay BEFORE UPDATE OF id,guest,key,room,arrival,departure,guests,rate
      ON bookings BEGIN SELECT RAISE(ABORT,'immutable stay'); END;
    CREATE TRIGGER no_reactivation BEFORE UPDATE OF status ON bookings
      WHEN NEW.status<>'cancelled' BEGIN SELECT RAISE(ABORT,'invalid transition'); END;
    PRAGMA user_version=1;
  `);
});

const fields = "id, room, arrival, departure, guests, rate, nights, total, status";
const guestAccess = db.prepare("SELECT 1 FROM guests WHERE id=? AND expires>?");
const bookings = db.prepare("SELECT " + fields + " FROM bookings WHERE guest=? ORDER BY rowid DESC");
const all = db.prepare("SELECT " + fields + " FROM bookings ORDER BY rowid DESC");
const replay = db.prepare("SELECT " + fields + " FROM bookings WHERE guest=? AND key=?");
const occupied = db.prepare("SELECT room FROM bookings WHERE status='active' AND departure>? AND arrival<?");
const insert = db.prepare("INSERT INTO bookings(id,guest,key,room,arrival,departure,guests,rate) VALUES(?,?,?,?,?,?,?,?) RETURNING " + fields);
const cancel = db.prepare("UPDATE bookings SET status='cancelled' WHERE id=? AND guest=? RETURNING " + fields);
const ownerCancel = db.prepare("UPDATE bookings SET status='cancelled' WHERE id=? RETURNING " + fields);

class Problem extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
function requireThat(condition, status = 400, code = "invalid") {
  if (!condition) throw new Problem(status, code);
}
function exact(body, keys) {
  requireThat(body && typeof body === "object" && !Array.isArray(body)
    && Object.keys(body).length === keys.length && keys.every(key => Object.hasOwn(body, key)));
}
function day(value) {
  requireThat(typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value));
  const ms = Date.parse(value + "T00:00:00Z");
  requireThat(Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value);
  return ms;
}
function nightsFor({ arrival, departure, guests }) {
  const nights = (day(departure) - day(arrival)) / 86400000;
  requireThat(arrival >= today() && nights >= 1 && nights <= 14);
  requireThat(Number.isInteger(guests) && guests >= 1 && guests <= 6);
  return nights;
}
function available(input) {
  exact(input, ["arrival", "departure", "guests", "sea"]);
  requireThat(typeof input.sea === "boolean");
  const nights = nightsFor(input);
  const taken = new Set(occupied.all(input.arrival, input.departure).map(stay => stay.room));
  return rooms.filter(room => room.capacity >= input.guests && (!input.sea || room.sea) && !taken.has(room.id))
    .map(room => ({ ...room, nights, total: room.rate * nights }));
}

function validKey(key) {
  requireThat(typeof key === "string" && /^[a-zA-Z0-9_-]{8,80}$/.test(key));
}

function reserve(guest, input) {
  exact(input, ["room", "guests", "arrival", "departure", "key"]);
  const { room, guests, arrival, departure, key } = input;
  validKey(key);
  const previous = replay.get(guest, key);
  if (previous) {
    requireThat(previous.room === room && previous.guests === guests && previous.arrival === arrival
      && previous.departure === departure, 409, "key_conflict");
    return [200, { booking: previous }];
  }
  nightsFor(input);
  const choice = rooms.find(item => item.id === room);
  requireThat(choice && guests <= choice.capacity);
  requireThat(!occupied.all(arrival, departure).some(stay => stay.room === room), 409, "occupied");
  return [201, { booking: insert.get(randomUUID(), guest, key, room, arrival, departure, guests, choice.rate) }];
}

function cancelStay(id, guest) {
  const booking = guest ? cancel.get(id, guest) : ownerCancel.get(id);
  requireThat(booking, 404, "not_found");
  return { booking };
}
function authorization(req, expected) {
  return timingSafeEqual(digest(req.headers.authorization ?? ""), digest(expected));
}
function identify(req) {
  const raw = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? "");
  const guest = raw && digest(raw[1]).toString("hex");
  requireThat(guest && guestAccess.get(guest, Date.now()), 401, "session");
  return guest;
}

async function parseBody(req) {
  requireThat(/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers["content-type"] ?? ""), 415, "json_required");
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    requireThat(size <= 4096, 413, "too_large");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new Problem(400, "invalid");
  }
}

let issued = 0;
let windowStart = Date.now();
function issue(body) {
  exact(body, []);
  const now = Date.now();
  if (now - windowStart >= 60000) {
    windowStart = now;
    issued = 0;
  }
  requireThat(++issued <= 120, 429, "slow_down");
  const raw = token();
  db.prepare("INSERT INTO guests VALUES(?,?)").run(digest(raw).toString("hex"), now + 7 * 86400000);
  return { token: raw, today: today() };
}

function api(req, path, body) {
  const post = req.method === "POST";
  if (post && path === "/api/session") return [201, issue(body)];
  const admin = path.startsWith("/api/admin/");
  const base = admin ? "/api/admin/bookings" : "/api/bookings";
  if (admin) requireThat(authorization(req, "Bearer " + owner), 403, "forbidden");
  if (!post && path === base) {
    const rows = admin ? all.all() : bookings.all(identify(req));
    const now = new Date();
    return [200, { bookings: rows, today: now.toISOString().slice(0, 10), nextDayMs: 86400000 - now.getTime() % 86400000 }];
  }
  if (post && path === "/api/availability") {
    identify(req);
    return [200, { rooms: available(body) }];
  }
  if (post && path === "/api/reconcile") {
    exact(body, ["key"]);
    validKey(body.key);
    return [200, { booking: replay.get(identify(req), body.key) ?? null }];
  }
  if (post && path === "/api/bookings") return write(() => reserve(identify(req), body));
  const match = /^\/api\/(?:admin\/)?bookings\/([a-f0-9-]{36})\/cancel$/.exec(path);
  if (post && match) {
    exact(body, []);
    return [200, write(() => cancelStay(match[1], admin ? null : identify(req)))];
  }
  throw new Problem(404, "not_found");
}

// Only server-generated IDs, validated dates, numbers and room enums appear in this document.
function management(en) {
  const title = en ? "Management" : "Διαχείριση";
  const base = en ? "/admin/en" : "/admin";
  const rows = all.all().map(b => `
    <article><h2>${b.room} · ${b.total} EUR</h2>
      <p>${b.arrival} → ${b.departure} · ${en ? "Guests" : "Άτομα"} ${b.guests} · ${b.rate} € × ${b.nights}</p>
      <small>${b.id}</small>
      ${b.status === "active" ? `<form method="post" action="${base}/cancel/${b.id}">
        <button>${en ? "Cancel trial reservation" : "Ακύρωση δοκιμαστικής κράτησης"}</button></form>`
        : en ? "<p>Cancelled</p>" : "<p>Ακυρώθηκε</p>"}
    </article>`).join("");
  return `<!doctype html><html lang="${en ? "en" : "el"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>Avláki · ${title}</title><style>body{margin:2rem auto;max-width:60rem;padding:0 1rem;
    color:#143f43;background:#faf7ee;font:1rem/1.5 sans-serif;overflow-wrap:anywhere}
    h1,h2{font-family:Georgia,serif}article{padding:1rem 0;border-top:1px solid #899}
    button{margin:1rem 0;padding:.75rem;color:white;background:#143f43;font:inherit;border:0;cursor:pointer}</style>
    <main><a href="${en ? "/admin" : "/admin/en"}" lang="${en ? "el" : "en"}">${en ? "Ελληνικά" : "English"}</a>
    <h1>Avláki · ${title}</h1><p>${en ? "Trial reservations · All rooms" : "Δοκιμαστικές κρατήσεις · Όλα τα δωμάτια"}</p>
    ${rows || (en ? "<p>No reservations.</p>" : "<p>Δεν υπάρχουν κρατήσεις.</p>")}</main></html>`;
}

function staticFile(path, res) {
  const index = path === "/" || path === "/index.html";
  const asset = /^\/_next\/static\/(?:[\w.-]+\/)*[\w.-]+\.(js|css|woff2)$/.exec(path);
  requireThat(index || (asset && !path.includes("..")), 404, "not_found");
  const name = resolve(out, index ? "index.html" : path.slice(1));
  let content;
  try {
    requireThat(realpathSync(name) === name && lstatSync(name).nlink === 1, 404, "not_found");
    content = readFileSync(name);
  } catch {
    throw new Problem(404, "not_found");
  }
  if (index) {
    const hashes = [...content.toString().matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
      .map(match => "'sha256-" + digest(match[1]).toString("base64") + "'");
    res.setHeader("Content-Security-Policy", policy + "; script-src 'self' " + hashes.join(" "));
  }
  const mime = { js: "text/javascript", css: "text/css", woff2: "font/woff2" };
  res.writeHead(200, { "Content-Type": index ? "text/html; charset=utf-8" : mime[asset[1]] });
  res.end(content);
}

const policy = "default-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; " +
  "connect-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:";
const server = createServer({ headersTimeout: 5000, requestTimeout: 10000 }, async (req, res) => {
  res.setHeader("Content-Security-Policy", policy);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("Cache-Control", "no-store");
  function json(status, data) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
  }
  try {
    const authority = host + ":" + server.address().port;
    requireThat(req.headers.host === authority && !req.url.includes("?"), 403, "forbidden");
    const post = req.method === "POST";
    requireThat(post || req.method === "GET", 405, "method");
    if (post || req.headers.origin) requireThat(req.headers.origin === "http://" + authority, 403, "origin");
    const path = req.url;
    if (path.startsWith("/api/")) {
      const [status, result] = api(req, path, post ? await parseBody(req) : null);
      return json(status, result);
    }
    if (path === "/admin" || path.startsWith("/admin/")) {
      if (!authorization(req, ownerBasic)) {
        res.setHeader("WWW-Authenticate", 'Basic realm="Avlaki", charset="UTF-8"');
        return json(401, { error: "owner_required" });
      }
      const match = /^(\/admin(?:\/en)?)\/cancel\/([a-f0-9-]{36})$/.exec(path);
      if (post && match) {
        requireThat(req.headers["content-type"] === "application/x-www-form-urlencoded" && req.headers["content-length"] === "0");
        write(() => cancelStay(match[2], null));
        res.writeHead(303, { Location: match[1] });
        return res.end();
      }
      requireThat(!post && (path === "/admin" || path === "/admin/en"), 404, "not_found");
      // Chromium sends Origin: null on a form with a no-referrer document policy.
      res.setHeader("Referrer-Policy", "same-origin");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(management(path === "/admin/en"));
    }
    requireThat(!post, 404, "not_found");
    if (path === "/health") {
      db.prepare("SELECT id FROM bookings LIMIT 1").get();
      return json(200, { ok: true });
    }
    staticFile(path, res);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    if (error instanceof Problem) return json(error.status, { error: error.message });
    json(503, { error: "storage" });
  }
});
server.listen(port, host, () => console.log("Avlaki ready on http://" + host + ":" + server.address().port));
