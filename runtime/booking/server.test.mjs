import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const script = fileURLToPath(new URL("./server.mjs", import.meta.url));
const date = offset => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const stay = { room: "cove", arrival: date(30), departure: date(33), guests: 2, key: "attempt_1" };

async function fixture(t, snapshot) {
  const cwd = mkdtempSync(join(tmpdir(), "avlaki-"));
  const children = new Set();
  const stop = async child => {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, "exit");
      child.kill("SIGKILL");
      await stopped;
    }
    children.delete(child);
  };
  let db;
  t.after(async () => {
    await Promise.all([...children].map(stop));
    db?.close();
    rmSync(cwd, { recursive: true, force: true });
  });

  async function start() {
    // Whitelist the test environment even if the caller set real DB_PATH and ADMIN_FILE.
    const child = spawn(process.execPath, [script], { cwd, env: { PORT: "0" } });
    children.add(child);
    const origin = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", () => reject(Error("isolated server failed to start")));
      child.stdout.once("data", data => {
        const match = /http:\/\/127\.0\.0\.1:\d+/.exec(data.toString());
        if (!match) reject(Error("missing loopback address"));
        else resolve(match[0]);
      });
    });
    async function request(path, token, body, headers = {}) {
      const response = await fetch(origin + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...(body === undefined ? {} : { Origin: origin, "Content-Type": "application/json" }),
          ...headers,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      return { status: response.status, ...(await response.json()) };
    }
    const session = async () => {
      const result = await request("/api/session", null, {});
      assert.equal(result.status, 201);
      return result.token;
    };
    return { request, session, stop: () => stop(child) };
  }

  if (snapshot) writeFileSync(join(cwd, "hotel.sqlite"), readFileSync(snapshot), { mode: 0o600, flag: "wx" });
  const app = await start();
  for (const file of ["owner.key", "hotel.sqlite"]) {
    assert.equal(statSync(join(cwd, file)).mode & 0o777, 0o600);
  }
  db = new DatabaseSync(join(cwd, "hotel.sqlite"));
  return { ...app, start, db, cwd, owner: readFileSync(join(cwd, "owner.key"), "utf8").trim() };
}

test("last room across two independent processes, restart, replay, cancellation and adjacency", async t => {
  const a = await fixture(t);
  const b = await a.start();
  const guests = await Promise.all([a.session(), b.session()]);
  const attempts = await Promise.all([a, b].map((app, index) => app.request("/api/bookings", guests[index], stay)));
  const winner = attempts.findIndex(r => r.status === 201);
  assert.deepEqual(attempts.map(r => r.status).sort(), [201, 409]);
  const result = attempts[winner].booking;
  const mine = guests[winner], other = guests[1 - winner];
  assert.equal(result.total, 270);
  assert.equal(result.nights, 3);
  assert.equal(result.status, "active");
  assert.equal(a.db.prepare("SELECT count(*) n FROM bookings").get().n, 1);
  assert.equal((await a.request("/api/bookings", mine, { ...stay, guests: 1 })).status, 409);
  const edge = { ...stay, arrival: stay.departure, departure: date(34), key: "adjacent" };
  assert.equal((await b.request("/api/bookings", other, edge)).status, 201);
  await Promise.all([a.stop(), b.stop()]);
  const next = await a.start();
  const before = Date.now();
  const list = await next.request("/api/bookings", mine);
  const observed = Date.parse(list.today) + 86400000 - list.nextDayMs;
  assert.ok(observed >= before && observed <= Date.now());
  assert.deepEqual(list.bookings, [result]);
  const replay = await next.request("/api/bookings", mine, stay);
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.booking, result);
  const cancel = "/api/bookings/" + result.id + "/cancel";
  assert.equal((await next.request(cancel, other, {})).status, 404);
  assert.equal((await next.request(cancel, mine, {})).booking.status, "cancelled");
  assert.equal((await next.request(cancel, mine, {})).booking.status, "cancelled");
  assert.equal((await next.request("/api/bookings", mine, stay)).booking.status, "cancelled");
  assert.equal((await next.request("/api/bookings", other, stay)).status, 201);
  const summary = a.db.prepare("SELECT count(*) n, sum(total) amount FROM bookings WHERE status='active'").get();
  assert.equal(summary.n, 2);
  assert.equal(summary.amount, 360);
});

test("identical key submitted simultaneously, transaction rollback, stale availability", async t => {
  const a = await fixture(t);
  const b = await a.start();
  const me = await a.session();
  const query = { arrival: stay.arrival, departure: stay.departure, guests: 2, sea: true };
  const rooms = () => b.request("/api/availability", me, query).then(r => r.rooms.map(room => room.id));
  assert.deepEqual(await rooms(), ["cove", "terrace"]);
  a.db.exec("CREATE TRIGGER fail AFTER INSERT ON bookings BEGIN SELECT RAISE(ABORT,'storage test'); END");
  assert.equal((await a.request("/api/bookings", me, stay)).status, 503);
  assert.equal(a.db.prepare("SELECT count(*) n FROM bookings").get().n, 0);
  assert.deepEqual(await rooms(), ["cove", "terrace"]);
  a.db.exec("DROP TRIGGER fail");
  const pair = await Promise.all([a, b].map(service => service.request("/api/bookings", me, stay)));
  assert.deepEqual(pair.map(r => r.status).sort(), [200, 201]);
  assert.deepEqual(pair[0].booking, pair[1].booking);
  assert.deepEqual(await rooms(), ["terrace"]);
  assert.equal(a.db.prepare("SELECT count(*) n FROM bookings").get().n, 1);
  const id = pair[0].booking.id;
  assert.equal((await b.request("/api/admin/bookings/" + id + "/cancel", me, {})).status, 403);
  assert.equal((await b.request("/api/admin/bookings/" + id + "/cancel", a.owner, {})).status, 200);
  assert.deepEqual(await rooms(), ["cove", "terrace"]);
});

test("bad calendar dates, past dates, capacity, extra fields and non-integers are rejected", async t => {
  const app = await fixture(t);
  const me = await app.session();
  for (const invalid of [
    { arrival: date(-1), departure: date(1) }, { arrival: stay.departure },
    { departure: date(45) }, { departure: date(29) }, { arrival: "2099-02-29", departure: "2099-03-02" },
    { arrival: "2099-04-31", departure: "2099-05-04" }, { arrival: null },
    { guests: 3 }, { guests: 0 }, { guests: 1.5 }, { guests: "1" },
    { room: "pine", guests: 5 }, { room: "terrace", guests: 6 }, { room: "unknown" },
    { total: 1 }, { rate: 1 }, { guest: "fake" }, { key: "" }, { key: ["12345678"] },
  ]) assert.equal((await app.request("/api/bookings", me, { ...stay, ...invalid })).status, 400);
  assert.equal(app.db.prepare("SELECT count(*) n FROM bookings").get().n, 0);
  const max = { ...stay, departure: date(44), room: "terrace", guests: 5 };
  assert.equal((await app.request("/api/bookings", me, max)).booking.total, 2520);
});

test("guest boundaries, session expiry, request scope and private files", async t => {
  const app = await fixture(t);
  const me = await app.session(), other = await app.session();
  assert.equal((await app.request("/api/bookings", me, stay)).status, 201);
  assert.equal((await app.request("/api/reconcile", me, { key: stay.key })).booking.status, "active");
  assert.equal((await app.request("/api/reconcile", other, { key: stay.key })).booking, null);
  assert.deepEqual((await app.request("/api/bookings", other)).bookings, []);
  assert.equal((await app.request("/api/bookings")).status, 401);
  assert.equal((await app.request("/api/bookings", "wrong", stay)).status, 401);
  assert.equal((await app.request("/api/bookings", me, stay, { Origin: "http://127.0.0.1:1" })).status, 403);
  assert.equal((await app.request("/api/bookings", me, stay, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await app.request("/api/bookings", me, { key: "a".repeat(4200) })).status, 413);
  assert.equal((await app.request("/api/admin/bookings", me)).status, 403);
  assert.equal((await app.request("/admin", me)).status, 401);
  const admin = await app.request("/api/admin/bookings", app.owner);
  assert.equal(admin.bookings.length, 1);
  assert.ok(!Object.hasOwn(admin.bookings[0], "guest") && !Object.hasOwn(admin.bookings[0], "key"));
  for (const path of ["/hotel.sqlite", "/owner.key", "/server.mjs", "/_next/static/file.js"]) {
    assert.equal((await app.request(path)).status, 404);
  }
  app.db.exec("UPDATE guests SET expires=1");
  assert.equal((await app.request("/api/bookings", me)).status, 401);
  assert.equal((await app.request("/api/bookings", me, stay)).status, 401);
});

test("two hotel installations, concurrent cancellations and replay after clean restore", async t => {
  const a = await fixture(t);
  const b = await fixture(t);
  const [alice, bob] = await Promise.all([a.session(), b.session()]);
  const created = await a.request("/api/bookings", alice, stay);
  assert.equal(created.status, 201);
  const code = created.booking.id;
  const cancel = "/api/bookings/" + code + "/cancel";
  const missing = "/api/bookings/00000000-0000-0000-0000-000000000000/cancel";
  const absent = await b.request(missing, bob, {});
  assert.equal(absent.status, 404);
  assert.deepEqual(await b.request(cancel, bob, {}), absent);
  assert.deepEqual((await b.request("/api/bookings", bob)).bookings, []);
  assert.equal((await b.request("/api/reconcile", bob, { key: stay.key })).booking, null);
  assert.equal((await a.request("/api/bookings", alice)).bookings[0].status, "active");
  assert.equal((await b.request("/api/bookings", bob, stay)).status, 201);
  const second = await a.start();
  const replies = await Promise.all([a.request(cancel, alice, {}), second.request(cancel, alice, {})]);
  assert.deepEqual(replies.map(r => [r.status, r.booking.status]), [[200, "cancelled"], [200, "cancelled"]]);
  assert.equal((await a.request("/api/reconcile", alice, { key: stay.key })).booking.status, "cancelled");
  assert.equal((await b.request("/api/bookings", bob)).bookings[0].status, "active");
  const snapshot = join(a.cwd, "snapshot.sqlite");
  a.db.prepare("VACUUM INTO ?").run(snapshot);
  const restored = await fixture(t, snapshot);
  assert.equal((await restored.request("/api/bookings", alice, { ...stay, key: "after_restore" })).status, 201);
  assert.equal((await restored.request(cancel, alice, {})).booking.status, "cancelled");
  assert.equal((await restored.request("/api/bookings", alice, { ...stay, key: "overbooking" })).status, 409);
  assert.equal(restored.db.prepare("SELECT count(*) n FROM bookings WHERE status='active'").get().n, 1);
});
