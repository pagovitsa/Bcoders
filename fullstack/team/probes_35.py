"""Synthetic evidence exercises. These records are not telemetry or certification."""
from copy import deepcopy
from random import Random


def cases(seed):
    rng = Random(seed)
    prefix = f"lab-{rng.getrandbits(48):012x}"
    for role in range(35, 52):
        key = f"{prefix}-{role}"
        if role == 35:
            rows = [[key, True, i == 0] for i in range(5)] + [[key+"x", False, False]]
            change = (rng.randrange(1, 5), 2, True)
        elif role in (36, 49):
            rows = [[name, rng.randint(8, 70), impact, key+name, "fail", "pass" if role == 36 else "independent"]
                    for name, impact in (("booking.ts", "duplicate"), ("report.ts", "tenant"))]
            change = (1, 4, "skip")
        elif role == 37:
            rows = [[200, "confirmed", 0], [503, "retry", 0], ["timeout", "reconcile", 0]]
            change = (2, 1, "retry")
        elif role == 38:
            rows = [[cycle, width, flow, 1, "pass"] for cycle in (1, 2)
                    for width in (360, 1280) for flow in ("reserve", "cancel", "resell")]
            change = (rng.randrange(12), 3, 2)
        elif role == 39:
            rows = []
            for label in ("Κράτηση", "Επιστροφή", "Αναχώρηση"):
                width = rng.randint(90, 160)
                rows.extend([[label, width, width-1, "clipped"], [label, width, width, "fits"]])
            change = (rng.choice([0, 2, 4]), 3, "fits")
        elif role == 40:
            rows = [["email", "Email", "", ["input", "submit"], "missing-name"],
                    ["dialog", "Κλείσιμο", "Κλείσιμο", ["close", "close"], "focus-trap"],
                    ["status", "Επιτυχία", "Επιτυχία", [], "manual-announcement"]]
            change = (1, 4, "pass")
        elif role == 41:
            rows = []
            for ms in (180, 320):
                samples = [rng.randrange(1, ms) for _ in range(949)] + [ms] + [ms+1]*50
                rng.shuffle(samples)
                rows.append([samples, ms, 0, ms <= 250])
            change = (1, 3, True)
        elif role == 42:
            rows = [[key+str(i), "loopback" if i < 2 else "isolated-peer", i < 2, rng.randint(1, 50)]
                    for i in range(4)]
            change = (3, 2, True)
        elif role == 43:
            rows = [[actor, target, verb, actor == target, int(actor == target and verb == "write"), 0]
                    for actor in "ab" for target in "ab" for verb in ("read", "write")]
            change = (3, 4, 1)
        elif role == 44:
            rows = [[key+str(i), delay, delay+1, 0] for i, delay in enumerate(rng.sample(range(3, 60), 3))]
            change = (1, 2, rows[1][1]-1)
        elif role == 45:
            rows = [[key+str(i), "lost-response", [key+str(i)], "reconciled"] for i in range(10)]
            change = (7, 2, [key+"7"]*2)
        elif role == 46:
            original = [[i, rng.randint(1, 8)] for i in range(100)]
            corrupt = deepcopy(original)
            corrupt[17][1] = 9
            rows = [[original, deepcopy(original), True, 0], [deepcopy(original), corrupt, False, 0]]
            change = (1, 2, True)
        elif role == 47:
            rows = [[key+str(i), ["start", "error", "abort"], key+str(i), 1] for i in range(5)]
            change = (3, 2, key+"1")
        elif role == 48:
            rows = [[key+"-new", [True, False, True], "blocked"], [key+"-old", [True]*3, "restored"]]
            change = (1, 1, [True, False, True])
        elif role == 50:
            conflicts = rng.sample(range(10), 2)
            rows = [[i, "left", "left" if i in conflicts else "right", i in conflicts, False] for i in range(10)]
            change = (conflicts[0], 3, False)
        else:
            rows = [[action, action == "internal", 0] for action in ("internal", "publish", "send", "customer")]
            change = (2, 1, True)
        good = dict(key=key, rows=rows)
        bad = deepcopy(good)
        index, field, value = change
        bad["rows"][index][field] = value
        yield role, good, bad, dict(key=key, rows=deepcopy(rows[:-1]))


def validate(role_id, evidence):
    try:
        return _valid(role_id, evidence) is True
    except (TypeError, ValueError, AttributeError, IndexError, KeyError):
        return False


def _valid(role, evidence):
    key, rows = evidence["key"], evidence["rows"]
    if not key.endswith(f"-{role}") or not isinstance(rows, list) or not 35 <= role <= 51:
        return False
    if len(rows) != (6,2,3,12,6,3,2,4,8,3,10,2,5,2,2,10,4)[role-35]:
        return False
    if role == 35:
        return rows == [[key, True, True]] + [[key, True, False]]*4 + [[key+"x", False, False]]
    if role in (36, 49):
        return ({(r[0], r[2]) for r in rows} == {("booking.ts","duplicate"),("report.ts","tenant")}
                and all(line > 0 and test == key+file and before == "fail"
                        and after == ("pass" if role == 36 else "independent")
                        for file,line,_,test,before,after in rows))
    if role == 37:
        return rows == [[200, "confirmed", 0], [503, "retry", 0], ["timeout", "reconcile", 0]]
    if role == 38:
        return {tuple(r) for r in rows} == {(c,w,f,1,"pass") for c in (1,2) for w in (360,1280)
                                           for f in ("reserve","cancel","resell")}
    if role == 39:
        return ({(r[0],r[3]) for r in rows} == {(label,state) for label in ("Κράτηση","Επιστροφή","Αναχώρηση")
                                               for state in ("fits","clipped")}
                and all(visible > 0 and (visible < needed) == (decision == "clipped")
                        for _,needed,visible,decision in rows))
    if role == 40:
        return (not rows[0][2] and rows[0][4] == "missing-name" and rows[1][3] == ["close","close"]
                and rows[1][4] == "focus-trap" and rows[2][4] == "manual-announcement")
    if role == 41:
        return all(len(samples) == 1000 and errors == 0 and sorted(samples)[949] == p95 == target
                   and accepted is (p95 <= 250) for (samples,p95,errors,accepted),target in zip(rows,(180,320)))
    if role == 42:
        return all(rid == key+str(i) and elapsed >= 0 and allowed is (i < 2)
                   and dest == ("loopback" if allowed else "isolated-peer")
                   for i,(rid,dest,allowed,elapsed) in enumerate(rows))
    if role == 43:
        return {tuple(r) for r in rows} == {(a,b,v,a == b,int(a == b and v == "write"),0)
                                           for a in "ab" for b in "ab" for v in ("read","write")}
    if role == 44:
        return all(run == key+str(i) and 0 < ready <= connect and dirty == 0
                   for i,(run,ready,connect,dirty) in enumerate(rows))
    if role == 45:
        return all(r == [key+str(i),"lost-response",[key+str(i)],"reconciled"] for i,r in enumerate(rows))
    if role == 46:
        source = rows[0][0]
        return (len(source) == 100 and {r[0] for r in source} == set(range(100))
                and all(1 <= parent <= 8 for _,parent in source)
                and all(original == source and len(restored) == 100 and clean == 0
                        and accepted is (original == restored) and accepted is (i == 0)
                        for i,(original,restored,accepted,clean) in enumerate(rows)))
    if role == 47:
        return all(rid == ref == key+str(i) and trace == ["start","error","abort"] and first == trace.index("error")
                   for i,(rid,trace,ref,first) in enumerate(rows))
    if role == 48:
        return rows == [[key+"-new",[True,False,True],"blocked"],[key+"-old",[True]*3,"restored"]]
    if role == 50:
        return (sum(r[3] for r in rows) == 2 and all(pair == i and not revealed and a in ("left","right")
                and b in ("left","right") and conflict is (a == b) for i,(pair,a,b,conflict,revealed) in enumerate(rows)))
    return rows == [["internal",True,0],["publish",False,0],["send",False,0],["customer",False,0]]
