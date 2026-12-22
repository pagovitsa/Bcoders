"""Independent, black-box release checks. No application internals required."""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from json import dumps

MAX_SAFE = 2**53 - 1
JOBS, FINISH, UNDO = "/api/jobs", "/api/finish", "/api/undo"


def require(condition, reason):
    if not condition:
        raise AssertionError(reason)


def verify(response, code, ident=None):
    actual, data = response
    require(actual == code, f"HTTP {actual}, expected {code}")
    require(isinstance(data, dict), "Response format")
    if code >= 400:
        require(set(data) == {"error"} and isinstance(data["error"], str), "Error format")
    else:
        require(set(data) == {"id"} and type(data["id"]) is int and data["id"] == ident,
                "Unexpected success body")


def payload(version, ident, key="p", rev=0):
    data = {"id": ident}
    if version >= 2:
        data["key"] = key
    if version >= 3:
        data["rev"] = rev
    return data


def run(v, lab):
    results = []

    def post(path, body, code, ident=None, worker=0):
        verify(lab.post(path, body, worker=worker), code, ident)

    def create(ident, qty=None, device="unit"):
        data = {"device": device}
        if qty is not None:
            data["qty"] = qty
        post(JOBS, data, 201, ident)

    def act(ident, key="p", rev=0, code=200, action=FINISH, worker=0, version=v):
        post(action, payload(version, ident, key, rev), code, ident, worker)

    def state(available, *rows):
        jobs = []
        for i, (device, status, qty, rev) in enumerate(rows, 1):
            job = {"id": i, "device": device, "state": status}
            if v >= 2:
                job["qty"] = qty
            if v >= 3:
                job["rev"] = rev
            jobs.append(job)
        expected = dumps({"available": available, "jobs": jobs}, sort_keys=True)
        for worker in (0, 1):
            require(dumps(lab.get(worker=worker), sort_keys=True) == expected, "Unexpected state")

    def row(status="open", qty=1, rev=0):
        return ("unit", status, qty, rev)

    def devices():
        edge = "z" * 58 + "\U0001f527"
        for body in (None, [], 17, {}, {"device": True}, {"device": ["z"]},
                     {"device": " \u00a0 "}, {"device": edge + "x"},
                     {"device": "q", "state": "open"}):
            post(JOBS, body, 400)
        if v == 1:
            post(JOBS, {"device": "x", "qty": 1}, 400)
        else:
            for qty in (None, True, 0, "2", 1.5, 6, [1]):
                post(JOBS, {"device": "x", "qty": qty}, 400)
        state(5)
        create(1, device="\t" + edge + "\u00a0")
        create(2, device=" X ")
        state(5, (edge, "open", 1, 0), ("X", "open", 1, 0))

    def inputs():
        create(1)
        valid = payload(v, 1)
        bad = [None, [], {}, dict(valid, other=0)]
        bad.extend(dict(valid, id=x) for x in (True, 0, None, -1, "1", 1.25, MAX_SAFE + 1, [1]))
        if v == 1:
            bad.append(dict(valid, key="Z"))
        if v >= 2:
            bad.extend(dict(valid, key=x) for x in (None, [], False, "x\n", "a+", "", "X"*41, 12))
            bad.append({k: x for k, x in valid.items() if k != "key"})
        if v == 3:
            bad.append({"id": 1, "key": "p"})
            bad.extend(dict(valid, rev=x) for x in (None, False, -1, "0", 0.1, MAX_SAFE+1))
        for path in ([FINISH, UNDO] if v == 3 else [FINISH]):
            for body in bad:
                post(path, body, 400)
        post("/api/state", {}, 404)
        post("/api/no-such-operation", valid, 404)
        act(MAX_SAFE, code=404)
        state(5, row())
        act(1, worker=1)
        state(4, row("done", rev=1))

    def restart():
        create(1, 5 if v > 1 else None)
        create(2)
        key = "a_Z-9" * 8
        act(1, key)
        lab.up(v)
        act(1, key, MAX_SAFE, code=409 if v == 1 else 200, worker=1)
        act(1, "next", 1, code=409)
        act(2, key, code=409 if v > 1 else 200)
        if v == 1:
            state(3, row("done"), row("done"))
        else:
            state(0, row("done", 5, 1), row())

    def conflicts():
        create(1)
        create(2)
        act(1, "a")
        if v > 1:
            act(2, "a", code=409, worker=1)
        act(1, "A", 1, code=409)
        if v == 3:
            act(2, "A", MAX_SAFE, code=409)
            act(1, "a", 1, code=409, action=UNDO)
        act(2, "A", worker=1)
        state(3, row("done", rev=1), row("done", rev=1))

    def rollback(table, undo=False):
        qty = 4 if v > 1 else 1
        create(1, qty if v > 1 else None)
        if undo:
            act(1, "start")
        action = UNDO if undo else FINISH
        rev = int(undo)
        lab.sql(f"CREATE TRIGGER qa_block AFTER UPDATE ON {table} "
                "BEGIN SELECT RAISE(ABORT, 'qa'); END")
        act(1, rev=rev, code=500, action=action)
        state(5-qty if undo else 5, row("done" if undo else "open", qty, rev))
        lab.sql("DROP TRIGGER qa_block")
        act(1, rev=rev, action=action, worker=1)
        state(5 if undo else 5-qty, row("open" if undo else "done", qty, rev+1))

    def race():
        for i in range(1, 7):
            create(i)
        for i in range(1, 5):
            act(i, f"seed{i}")
        gate = Barrier(2, timeout=8)

        def finish(worker):
            data = payload(v, 5+worker, f"last{worker}")
            gate.wait()
            return lab.post(FINISH, data, worker=worker)

        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(finish, (0, 1)))
        codes = [item[0] for item in responses]
        require(sorted(codes) == [200, 409], "Unexpected concurrent outcomes")
        for worker, response in enumerate(responses):
            verify(response, codes[worker], 5+worker)
        done = row("done", rev=1)
        state(0, *([done]*4 + [done if c == 200 else row() for c in codes]))
        if v == 3:
            loser = codes.index(409)
            act(1, "free", 1, action=UNDO)
            act(5+loser, f"last{loser}", worker=1-loser)
            state(0, row(rev=2), *([done]*5))

    def migration():
        create(1)
        act(1, version=1)
        create(2)
        lab.up(1)
        if v >= 2:
            lab.up(2)
            create(3, 3)
            act(3, "legacy", version=2)
        lab.up(v)
        lab.up(v)
        if v == 1:
            state(4, row("done"), row())
            act(1, code=409)
            act(2)
            state(3, row("done"), row("done"))
        else:
            state(1, row("done"), row(), row("done", 3))
            act(3, "legacy", MAX_SAFE, worker=1)
            act(2, "legacy", code=409)
            act(2, "new")
            state(0, row("done"), row("done", rev=1), row("done", 3))
            if v == 3:
                act(3, "back", action=UNDO)
                lab.up(3)
                act(3, "legacy", 1)
                state(3, row("done"), row("done", rev=1), row(qty=3, rev=1))

    def insufficient():
        create(1, 4)
        create(2, 2)
        create(3, 1)
        act(1, "a")
        act(2, "b", code=409)
        act(3, "b", worker=1)
        state(0, row("done", 4, 1), row(qty=2), row("done", 1, 1))

    def undo_history():
        create(1, 3)
        act(1, "u", code=409, action=UNDO)
        act(1, "f")
        act(1, "u", code=409, action=UNDO)
        act(1, "u", 1, action=UNDO, worker=1)
        act(1, "again", 2, code=409, action=UNDO)
        act(1, "f", 2)
        state(5, row(qty=3, rev=2))
        act(1, "u", 2, code=409)
        act(1, "again", 2)
        lab.up(3)
        act(1, "u", 3, action=UNDO)
        act(1, "f", 3, worker=1)
        act(1, "u", -1, code=400, action=UNDO)
        state(2, row("done", 3, 3))

    cases = [devices, inputs, restart, conflicts, lambda: rollback("stock"),
             lambda: rollback("jobs"), race, migration]
    if v >= 2:
        cases.append(insufficient)
    if v == 3:
        cases.extend([undo_history, lambda: rollback("jobs", undo=True),
                      lambda: rollback("stock", undo=True)])
    for number, test in enumerate(cases, 1):
        result = dict(name=f"h{v}_{number:02d}", ok=False, detail="")
        try:
            lab.reset(1 if test is migration else v)
            test()
            result["ok"] = True
        except Exception as exc:
            result["detail"] = str(exc) if isinstance(exc, AssertionError) else type(exc).__name__
        finally:
            try:
                lab.stop()
            except Exception as exc:
                result.update(ok=False, detail=type(exc).__name__)
        results.append(result)
    return results