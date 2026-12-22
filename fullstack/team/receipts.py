"""Verify sanitized links. A digest is not a certificate or an execution grant."""
import json
import re
from pathlib import Path


def audit(plan, batches):
    tasks = {item["id"]: item for item in plan}
    sessions, hashes, events = set(), set(), {}
    for batch in batches:
        if batch["sessions"] != len(batch["records"]) or not re.fullmatch("[a-f0-9]{40}", batch["revision"]):
            raise ValueError("batch")
        for record in batch["records"]:
            for key in ("session", "body", "digest", "prompt"):
                if not re.fullmatch("[a-f0-9]{64}", record[key]):
                    raise ValueError("digest")
            if record["session"] in sessions or any(record[k] in hashes for k in ("body", "digest", "prompt")):
                raise ValueError("replay")
            sessions.add(record["session"])
            hashes.update(record[k] for k in ("body", "digest", "prompt"))
            match = re.fullmatch(r"([a-z]+)([12]?)", record["step"])
            if not match or match[1] not in tasks:
                raise ValueError("step")
            step, n = match[1], int(match[2] or 1)
            role = {"author": "role", "reviewer": "reviewer"}.get(record["mode"])
            if not role or record["actor"] != tasks[step][role] or n > tasks[step]["limit"]:
                raise ValueError("assignment")
            pair = events.setdefault((step, n), {})
            if role in pair:
                raise ValueError("duplicate")
            pair[role] = (record, batch["revision"])
    passed, held = set(), set()
    for (step, n), pair in sorted(events.items()):
        if set(pair) != {"role", "reviewer"} or (n > 1 and step not in held):
            raise ValueError("order")
        a, rev = pair["role"]
        r, other = pair["reviewer"]
        if (rev != other or a["actor"] == r["actor"] or a["verdict"] != "propose"
                or a["reviewed"] is not None or r["reviewed"] != a["body"]
                or r["verdict"] not in ("pass", "hold")):
            raise ValueError("binding")
        if r["verdict"] == "pass":
            passed.add(step)
            held.discard(step)
        else:
            held.add(step)
    if any(set(tasks[step]["deps"]) - passed for step, _ in events):
        raise ValueError("missing dependency")
    return dict(sessions=len(sessions), design_pass=sorted(passed), hold=sorted(held),
                pending=sorted(set(tasks) - passed - held), certified=[])


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    evidence = here.parents[1] / "memory" / "ci"
    print(json.dumps(audit(json.loads((here / "cancellation.json").read_text()),
                           [json.loads((evidence / (name + "-links.json")).read_text())
                            for name in ("c943f27", "0209555")])))
