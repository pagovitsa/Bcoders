"""Independent HTTP acceptance on a fresh upgraded case11."""
import os
import sys
from datetime import datetime, timedelta
from pathlib import Path
from uuid import uuid4
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
from first import Client, booking, staff


def departure(admin, name, stamp):
    driver = staff(admin, "pilot" + name.lower(), "driver")
    admin.call("vehicles", dict(name=name, capacity=6))
    vehicle, = [v for v in admin.call("state")["vehicles"] if v["name"] == name]
    admin.call("departures", dict(name=name, vehicleId=vehicle["id"], driverId=driver, startsAt=stamp))
    leg, = [d for d in admin.call("state")["departures"] if d["name"] == name]
    return leg["id"]


def shifts(admin, receipts):
    expected = {}
    for r in receipts:
        local = datetime.fromisoformat(r["createdAt"]).astimezone(ZoneInfo("Europe/Athens"))
        slot = "morning" if local.hour < 12 else "evening"
        expected.setdefault((local.date(), slot), []).append(r)
    for day in {d + timedelta(days=n) for d, _ in expected for n in (-1, 0, 1)}:
        for slot in ("morning", "evening"):
            rows = expected.get((day, slot), [])
            for path in ("report", "export"):
                report = admin.call(f"{path}?tenant=a&day={day}&shift={slot}")
                assert report["shift"] == slot and report["day"] == str(day)
                assert sorted(r["code"] for r in report["receipts"]) == sorted(r["code"] for r in rows)
                for field in ("serviceCents", "onboardCents"):
                    assert report[field] == sum(r[field] for r in rows)
    for query in ("shift=morning", "day=2030-02-29&shift=evening", "day=2030-05-01&shift=other"):
        admin.call("report?tenant=a&" + query, expected=400)
    admin.call("report?tenant=b&day=2030-05-01&shift=morning", expected=403)


def main():
    admin = Client().login("admin-a", os.environ["SEED_PASSWORD"])
    old = admin.call("state")["vouchers"]
    assert len(old) == 2 and all(v["fare"] is None for v in old)
    staff(admin, "cashier")
    clerk = Client().login("cashier")
    back = departure(admin, "Return", "2030-09-02T10:00:00.000Z")
    back2 = departure(admin, "ReturnTwo", "2030-09-02T10:00:00.000Z")
    # Fixed independent prices at Athens midnight on June 1 and September 1.
    cases = [
        ("2030-05-31T20:59:59.000Z", "regular", None, 2400, 0, back),
        ("2030-05-31T21:00:00.000Z", "peak", "SAVE10", 2880, 320, back),
        ("2030-08-31T20:59:59.000Z", "peak", None, 3200, 0, back2),
        ("2030-08-31T21:00:00.000Z", "regular", "SAVE10", 2160, 240, back2),
    ]
    receipts = []
    for i, (stamp, season, offer, service, discount, inbound) in enumerate(cases):
        out = departure(admin, f"Outbound{i}", stamp)
        fare = dict(adults=1, children=2, offer=offer)
        order = dict(booking(out, inbound), seats=3, fare=fare)
        for bad in (dict(adults=0, children=3), dict(children=1), dict(offer="FREE"), dict(adults=True)):
            clerk.call("bookings", dict(order, fare={**fare, **bad}), expected=400)
        ticket = clerk.call("bookings", order)
        assert ticket["fare"] == dict(fare, season=season, discountCents=discount), ticket
        assert (ticket["serviceCents"], ticket["onboardCents"]) == (service, 15000)
        assert clerk.call("bookings", order) == ticket
        clerk.call("bookings", dict(order, fare=dict(fare, adults=2, children=1)), expected=409)
        notice = dict(code=ticket["code"], transactionId=str(uuid4()))
        receipt = clerk.call("pay", notice)["receipt"]
        assert (receipt["serviceCents"], receipt["onboardCents"]) == (service, 15000)
        receipts.append(receipt)
        if i==0:
            later=departure(admin,"Summer","2030-07-12T10:00:00.000Z")
            clerk.call("change",dict(code=ticket["code"],outboundId=later,returnId=inbound),expected=409)
            assert clerk.call("vouchers?code="+ticket["code"])["outboundId"]==out
        free = {d["id"]: d["available"] for d in admin.call("state")["departures"]}
        assert (free[out], free[back], free[back2]) == (3, max(0, 3-3*i), min(6, 9-3*i))
    shifts(admin, receipts)
    print("PASS case11 Athens season boundaries, family offers, replay, independent vehicles and shift exports")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    main()
