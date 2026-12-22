"""D049. Run once against the upgraded, isolated stock lab."""
import os
import sys
from uuid import uuid4

sys.path.insert(0, "/study/qa")
from first import Client
from second import parallel


def snapshot(client):
    state = client.call("state")

    def rows(name, *values):
        data = {r["id"]: tuple(r[v] for v in values) for r in state[name]}
        assert len(data) == len(state[name]), ("duplicate", name)
        return data

    stock = {(r["warehouse"], r["sku"]): r["available"] for r in state["stock"]}
    assert len(stock) == len(state["stock"]), "duplicate stock"
    return (stock, rows("reservations", "warehouse", "sku", "quantity", "returned"),
            rows("transfers", "from", "to", "sku", "quantity"))


def repeat(client, endpoint, payload):
    results = parallel([(client, endpoint, payload)] * 8)
    row_id = client.call(endpoint, payload)["id"]
    for status, row, _ in results:
        assert status == 200 and row["id"] == row_id, (endpoint, status, row)
    return row_id


def main():
    manager, a, peer, b = [Client().login(name, os.environ["SEED_PASSWORD"])
                           for name in ("manager", "clerk-a", "clerk-a2", "clerk-b")]
    _, reservations, transfers = snapshot(manager)
    assert len(transfers) == 1 and len(reservations) == 2
    assert all(r[3] for r in reservations.values())

    def check(a1=1, a2=5, b1=4, b2=5):
        stock = {("a", "P1"): a1, ("a", "P2"): a2, ("b", "P1"): b1, ("b", "P2"): b2}
        assert snapshot(manager) == (stock, reservations, transfers), "manager state"
        for clerk, warehouse in ((a, "a"), (peer, "a"), (b, "b")):
            local = {k: v for k, v in stock.items() if k[0] == warehouse}
            visible = {k: v for k, v in reservations.items() if v[0] == warehouse}
            assert snapshot(clerk) == (local, visible, {}), ("clerk state", warehouse)

    check()
    claim = dict(warehouse="a", sku="P2", quantity=3, key=str(uuid4()))
    move = {"from": "b", "to": "a", "sku": "P1", "quantity": 3, "key": str(uuid4())}
    b.call("reserve", claim, 403)
    a.call("transfer", move, 403)
    check()

    rid = repeat(a, "reserve", claim)
    assert rid not in reservations
    reservations[rid] = ("a", "P2", 3, False)
    a.call("reserve", dict(claim, quantity=1), 409)
    b.call("return", {"id": rid}, 404)
    check(a2=2)
    assert repeat(peer, "return", {"id": rid}) == rid
    reservations[rid] = ("a", "P2", 3, True)
    check()

    cases = [(clerk, "reserve", dict(claim, sku="P1", quantity=1, key=str(uuid4())))
             for clerk in (a, peer) * 4]
    results = parallel(cases)
    statuses = [s for s, _, _ in results]
    assert sorted(statuses) == [200] + [409] * 7, statuses
    winner = statuses.index(200)
    clerk, endpoint, payload = cases[winner]
    rid = results[winner][1]["id"]
    assert rid not in reservations and clerk.call(endpoint, payload)["id"] == rid
    reservations[rid] = ("a", "P1", 1, False)
    check(a1=0)
    clerk.call("return", {"id": rid})
    reservations[rid] = ("a", "P1", 1, True)
    check()

    tid = repeat(manager, "transfer", move)
    assert tid not in transfers
    transfers[tid] = ("b", "a", "P1", 3)
    manager.call("transfer", dict(move, quantity=1), 409)
    manager.call("transfer", dict(move, quantity=2, key=str(uuid4())), 409)
    check(a1=4, b1=1)
    reverse = {**move, "from": "a", "to": "b", "key": str(uuid4())}
    undo = manager.call("transfer", reverse)["id"]
    assert undo not in transfers
    transfers[undo] = ("a", "b", "P1", 3)
    check()
    print("PASS D049 independent stock")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Acceptance requires Python assertions")
    main()
